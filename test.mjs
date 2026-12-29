import test from 'node:test'
import assert from 'node:assert/strict'
import { translate, build } from './build.mjs'

test('translates UI text but keeps data, routes, form keys, and confirmation words intact', () => {
  const input =
    'c(1," Save ");const user={name:"Save",label:"Settings",path:"/settings",value:"Save"};c(2,"DELETE");c(3,user.name);'
  assert.equal(
    translate(input, 'c'),
    'c(1," 保存 ");const user={name:"Save",label:"设置",path:"/settings",value:"Save"};c(2,"DELETE");c(3,user.name);',
  )
})
test('preserves interpolation expressions and class metadata', () => {
  const input =
    'A("",t.customers," customers");const attrs=[["placeholder","Name",1,"title","Save"],[3,"label","Save"]]'
  assert.equal(
    translate(input, 'c'),
    'A("",t.customers," 个客户");const attrs=[["placeholder","名称",1,"title","Save"],[3,"label","Save"]]',
  )
})
test('rejects unfamiliar builds before writing', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('unrecognized'))
  await assert.rejects(build('http://localhost', 'dist'), /停止安装/)
})
