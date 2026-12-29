import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, renameSync, copyFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { build } from './build.mjs'

const dir = resolve(process.argv[2] || '.')
const base = 'docker-compose.yaml'
const override = join(dir, 'docker-compose.override.yaml')
const marker = '# managed by distr-zh-cn v1\n'
const installed = existsSync(override)
const assets = join(dir, '.distr-zh-cn')
const nginx = 'nginx:alpine'
function docker(...args) {
  return execFileSync('docker', args, { cwd: dir, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 })
}
const compose = (...args) => docker('compose', ...args)
if (
  !existsSync(join(dir, base)) ||
  process.env.COMPOSE_FILE ||
  [
    'compose.yml',
    'compose.yaml',
    'docker-compose.yml',
    'compose.override.yaml',
    'compose.override.yml',
    'docker-compose.override.yml',
  ].some((f) => existsSync(join(dir, f))) ||
  (installed && !readFileSync(override, 'utf8').startsWith(marker))
)
  throw Error('需要独立的 Quickstart docker-compose.yaml，不能与其他覆盖配置混用')
function restore() {
  if (compose('ps', '-aq', 'distr-zh').trim()) compose('rm', '-s', '-f', 'distr-zh')
  renameSync(override, override + '.disabled-' + Date.now())
  compose('up', '-d', '--no-deps', 'distr')
}
const config = JSON.parse(compose('-f', base, 'config', '--format', 'json'))
const service = config.services.distr
if (process.argv[3] === 'remove') {
  if (installed) restore()
  process.exit(0)
}
if (process.argv[3]) throw Error('未知选项')
const web = service?.ports?.filter((p) => p.target === 8080)
if (
  service?.image !== 'ghcr.io/distr-sh/distr-ce:4.14.0' ||
  web?.length !== 1 ||
  !web[0].published ||
  config.services['distr-zh'] ||
  !Object.hasOwn(service.networks ?? {}, 'default')
)
  throw Error('只支持 CE 4.14.0 Quickstart 和一个 8080 端口映射')
const host = web[0].host_ip
if (host && !['127.0.0.1', '0.0.0.0'].includes(host)) throw Error('不支持该绑定地址')
const port = Number(web[0].published)
const url = 'http://127.0.0.1:' + port
const mapping = (p) => ({
  target: p.target,
  published: p.published,
  protocol: p.protocol,
  host_ip: p.host_ip,
})
const body =
  marker +
  'services:\n  distr:\n    ports: !override ' +
  JSON.stringify(service.ports.filter((p) => p.target !== 8080).map(mapping)) +
  '\n  distr-zh:\n    image: ' +
  nginx +
  '\n    restart: always\n    depends_on: [distr]\n    ports: ' +
  JSON.stringify(web.map(mapping)) +
  '\n    volumes:\n      - ./.distr-zh-cn/ui:/opt/ui:ro\n      - ./.distr-zh-cn/default.conf:/etc/nginx/conf.d/default.conf:ro\n'
if (installed && readFileSync(override, 'utf8') !== body) throw Error('覆盖文件有变化，停止安装')
await build(url, join(assets, 'ui'))
copyFileSync(new URL('./default.conf', import.meta.url), join(assets, 'default.conf'))
docker(
  'run',
  '--rm',
  '-v',
  join(assets, 'default.conf') + ':/etc/nginx/conf.d/default.conf:ro',
  nginx,
  'nginx',
  '-t',
)
const candidate = join(assets, 'candidate.yaml')
writeFileSync(candidate, body)
compose('-f', base, '-f', candidate, 'config', '-q')
if (!installed) writeFileSync(override, body, { flag: 'wx' })
try {
  compose('config', '-q')
  compose('up', '-d', '--no-deps', 'distr', 'distr-zh')
  if (installed) compose('restart', 'distr-zh')
  for (let i = 0; i < 40; i++) {
    const page = await fetch(url, { signal: AbortSignal.timeout(2000) })
      .then((r) => r.text())
      .catch(() => '')
    if (page.includes('/_distr_zh/main-BGLMEGFK.js') && page.includes('/_distr_zh/language.js')) {
      console.log('已启用简体中文 ' + url)
      process.exit(0)
    }
    await new Promise((done) => setTimeout(done, 1000))
  }
  throw Error('入口未就绪')
} catch (err) {
  if (!installed) restore()
  throw err
}
