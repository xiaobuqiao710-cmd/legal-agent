import { readFileSync, realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

function required(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw Error(label + ' 缺失或为空')
  return value.trim()
}

function index(rows, key, label) {
  if (!Array.isArray(rows)) throw Error(label + ' 必须是数组')
  const map = new Map()
  rows.forEach((row, i) => {
    const id = required(row?.[key], label + '[' + i + '].' + key)
    if (map.has(id)) throw Error(label + ' 第 ' + (i + 1) + ' 项编号重复')
    map.set(id, row)
  })
  return map
}

export function review(data) {
  const materials = index(data?.retrieval?.materials, 'id', 'retrieval.materials')
  const issues = index(data?.analysis?.issues, 'id', 'analysis.issues')
  const sections = index(data?.draft?.sections, 'issueId', 'draft.sections')
  if (!issues.size) throw Error('至少提供一个争点')
  const findings = []
  function flag(id, code, action) { findings.push({ id, code, action }) }

  for (const [id, material] of materials) {
    for (const key of ['source', 'locator', 'quote']) required(material[key], id + '.' + key)
  }
  function citations(row, id, stage) {
    if (!Array.isArray(row.cites)) throw Error(id + ' 缺少 cites 数组')
    const refs = new Set(row.cites.map(c => required(c, '引注编号')))
    if (!refs.size) flag(id, 'NO_CITATION', stage + '缺少引注，补证后再判断')
    for (const c of refs) {
      if (!materials.has(c)) flag(id, 'UNKNOWN_SOURCE', stage + '所引 ' + c + ' 不在所给材料中')
    }
    return refs
  }
  for (const [id, issue] of issues) {
    required(issue.question, id + '.question')
    const expected = required(issue.conclusion, id + '.conclusion')
    const refs = citations(issue, id, '分析')
    const section = sections.get(id)
    if (!section) {
      flag(id, 'MISSING_SECTION', '补写争点或注明无法判断的原因')
      continue
    }
    const actual = citations(section, id, '草稿')
    for (const c of refs) if (!actual.has(c)) flag(id, 'REMOVED_CITATION', '核对删去的材料 ' + c)
    for (const c of actual) if (!refs.has(c)) flag(id, 'ADDED_CITATION', '先复核新增材料 ' + c + ' 对分析的影响')
    const body = required(section.body, id + '.body')
    const parts = body.split('【结论】')
    const conclusion = parts.length === 2 && /(?:^|\n)[ \t]*$/.test(parts[0])
      ? parts[1].split(/\r?\n(?=【(?:保留意见|依据质检意见的补正)】)/u)[0].trim() : ''
    if (!conclusion) flag(id, 'CHECK_MARKER', '请标出唯一、非空的结论段并核对原文')
    else if (conclusion !== expected) flag(id, 'CONCLUSION_CHANGED', '逐句核对主体、否定、条件和例外，区分改义与改写')
  }
  for (const id of sections.keys()) {
    if (!issues.has(id)) flag(id, 'EXTRA_SECTION', '草稿新增争点，回到问题清单补查依据')
  }
  return { scope: '仅比对已录入的字段，法律依据与含义仍需核实', issues: issues.size, findings }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    const result = review(JSON.parse(readFileSync(0, 'utf8')))
    console.log(JSON.stringify(result, null, 2))
    process.exitCode = result.findings.length ? 1 : 0
  } catch (error) {
    console.error(error instanceof SyntaxError ? '无法解析 JSON，请检查输入' : error.message)
    process.exitCode = 2
  }
}
