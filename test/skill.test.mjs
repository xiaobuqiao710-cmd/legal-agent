import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { review } from '../skills/legal-agent/scripts/review.mjs'

const sample = JSON.parse(readFileSync(new URL('../skills/legal-agent/references/example.json', import.meta.url)))
function baseline() {
  const x = structuredClone(sample)
  x.draft.sections[0].body = '【结论】' + x.analysis.issues[0].conclusion
  return x
}
const codes = x => review(x).findings.map(f => f.code)
test('一致的字段没有告警', () => assert.deepEqual(codes(baseline()), []))
test('示例漏掉前提', () => assert.deepEqual(codes(sample), ['CONCLUSION_CHANGED']))
for (const [name, mutate, expected] of [
  ['漏项', x => x.draft.sections.pop(), 'MISSING_SECTION'],
  ['新增争点', x => x.draft.sections.push({ issueId: 'I2' }), 'EXTRA_SECTION'],
  ['引注悬空', x => x.draft.sections[0].cites.push('M9'), 'UNKNOWN_SOURCE'],
  ['删引', x => x.draft.sections[0].cites.pop(), 'REMOVED_CITATION'],
  ['无依据', x => x.analysis.issues[0].cites.pop(), 'NO_CITATION'],
  ['新增引用', x => { x.retrieval.materials.push({...x.retrieval.materials[0], id:'M2'}); x.draft.sections[0].cites.push('M2') }, 'ADDED_CITATION'],
  ['结论反转', x => { x.draft.sections[0].body = '【结论】以下判断不成立：' + x.analysis.issues[0].conclusion }, 'CONCLUSION_CHANGED'],
  ['多行增添限制', x => { x.draft.sections[0].body += '\n但不得再次申请。' }, 'CONCLUSION_CHANGED'],
  ['同义改写待核', x => { x.draft.sections[0].body = '【结论】乙方收到甲方书面验收确认后可申请付款。' }, 'CONCLUSION_CHANGED'],
  ['结论不唯一', x => { x.draft.sections[0].body += '\n【结论】冲突' }, 'CHECK_MARKER']
]) {
  test(name, () => { const x = baseline(); mutate(x); assert.ok(codes(x).includes(expected)) })
}
test('拒绝空争点、重复编号及无定位材料', () => {
  const x = baseline()
  assert.throws(() => review({...x,analysis:{issues:[]}}))
  x.draft.sections.push(x.draft.sections[0])
  assert.throws(() => review(x), /重复/)
  x.draft.sections.pop()
  x.retrieval.materials[0].locator = ' '
  assert.throws(() => review(x), /locator/)
})
test('上下游同错不能靠字段比对发现', () => {
  const x = structuredClone(sample)
  x.analysis.issues[0].conclusion = '乙方可以随时申请付款。'
  assert.deepEqual(codes(x), [])
})
test('命令行状态码及输出脱敏', () => {
  const script = fileURLToPath(new URL('../skills/legal-agent/scripts/review.mjs',import.meta.url))
  for (const [input,status] of [[JSON.stringify(baseline()),0],[JSON.stringify(sample),1],['{',2]]) {
    const r = spawnSync(process.execPath, [script], {input,encoding:'utf8'})
    assert.equal(r.status,status)
    assert.doesNotMatch(r.stdout + r.stderr, /乙方/)
  }
})
