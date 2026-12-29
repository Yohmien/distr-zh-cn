import { parse } from 'acorn'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const dictionary = JSON.parse(readFileSync(new URL('./zh-CN.json', import.meta.url)))
// Distr CE 4.14.0 production build: local aliases of the text instruction.
const assets = {
  'main-BGLMEGFK.js': ['s', '1f90f8cdc5a2c7593dbef646d3e4332fb7b1dd876bb9d04651e8909fff79b590'],
  'chunk-VRENYQQF.js': ['nn', '5e18bdc65ccf86bc504ba73c127387c52ff5b286b1d0ef708d4cd287bc3c069e'],
  'chunk-YOI4FZ6K.js': ['c', 'b6d7d617c7648bcfa4dc4afe05578e32d18bb4651ff80b0492bfd9e701abdac0'],
}
const syntax = { ecmaVersion: 'latest', sourceType: 'module' }
const labels = new Set(['label', 'heading', 'title', 'description', 'placeholder', 'aria-label', 'tooltip'])
const normalize = (s) => s.trim().replace(/\s+/g, ' ')

export function translate(source, alias, used = new Set()) {
  const edits = new Map()
  function replace(node) {
    if (node?.type !== 'Literal' || typeof node.value !== 'string') return
    const key = normalize(node.value)
    if (!Object.hasOwn(dictionary, key)) return
    used.add(key)
    const value = node.value.replace(/\S[\s\S]*\S|\S/, () => dictionary[key])
    edits.set(node.start, { end: node.end, value: JSON.stringify(value) })
  }
  function visit(node) {
    if (!node?.type) return
    if (node.type === 'CallExpression') {
      const [first, second] = node.arguments
      if (node.callee.name === alias && Number.isInteger(first?.value) && node.arguments.length === 2)
        replace(second)
      if (alias === 'c') {
        // Only the literal portions of text interpolations, never the bound values.
        if (['A', 'vt'].includes(node.callee.name) && [3, 5].includes(node.arguments.length))
          node.arguments.forEach((arg, i) => {
            if (i % 2 === 0) replace(arg)
          })
        if (node.callee.name === 'Ac') replace(first)
      }
      if (node.callee.object?.property?.name === 'toast') replace(first)
    }
    if (node.type === 'Property' && labels.has(node.key.name)) replace(node.value)
    if (alias === 'c' && node.type === 'ObjectExpression') {
      const fields = node.properties.map((p) => p.key?.name).join(',')
      if (fields === 'read_only,read_write,admin') node.properties.forEach((p) => replace(p.value))
      if (fields.startsWith('name,id,icon,description,completedRoute')) replace(node.properties[0].value)
    }
    // Angular consts contain name/value pairs before the numeric marker for classes/bindings.
    if (node.type === 'ArrayExpression') {
      for (let i = 0; i + 1 < node.elements.length; i += 2) {
        const key = node.elements[i]?.value
        if (typeof key !== 'string') break
        if (labels.has(key)) replace(node.elements[i + 1])
      }
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(visit)
      else if (child && typeof child === 'object') visit(child)
    }
  }
  visit(parse(source, syntax))
  let offset = 0,
    result = ''
  for (const [start, { end, value }] of [...edits].sort(([a], [b]) => a - b)) {
    result += source.slice(offset, start) + value
    offset = end
  }
  result += source.slice(offset)
  parse(result, syntax)
  return result
}

export async function build(base, dir) {
  const files = new Map(),
    used = new Set()
  for (const [name, [alias, digest]] of Object.entries(assets)) {
    const response = await fetch(new URL('/' + name, base), {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    const data = Buffer.from(await response.arrayBuffer())
    if (!response.ok || createHash('sha256').update(data).digest('hex') !== digest)
      throw Error('不是受支持的 Distr CE 4.14.0 前端，停止安装 ' + name)
    files.set(
      name,
      '/* Distr CE 4.14.0 - UI strings modified by distr-zh-cn. */\n' +
        translate(data.toString(), alias, used),
    )
  }
  for (const key of ['Sign in', 'Applications', 'Settings', 'General', 'Save'])
    if (!used.has(key)) throw Error('缺少核心翻译 ' + key)
  mkdirSync(dir, { recursive: true })
  for (const [name, content] of files) writeFileSync(resolve(dir, name), content)
  copyFileSync(new URL('./language.js', import.meta.url), resolve(dir, 'language.js'))
  console.log('已载入 ' + used.size + ' 条不同的中文译文')
  return used
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build(process.argv[2], process.argv[3])
