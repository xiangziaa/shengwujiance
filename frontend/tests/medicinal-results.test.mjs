import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import dayjs from 'dayjs'

function load(file, imports = {}) {
  const exports = {}
  const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  vm.runInNewContext(code, { exports, require: key => imports[key] })
  return exports
}

const data = load('mock/data.ts', { dayjs })
const { assessToxinRisk } = load('utils/riskEngine.ts')
const { getSampleQpcrResult } = load('utils/qpcr.ts', { '../mock/data': data })
const reports = load('mock/reportResults.ts', { './data': data })
const elisa = load('mock/elisaFixed.ts', { './data': data })
const inputs = (b1, total) => [
  { key: 'AFB1', name: 'B₁', value: b1, limit: 5, unit: 'μg/kg' },
  { key: 'AFT', name: '四类总量', value: total, limit: 10, unit: 'μg/kg' },
]

assert.equal(assessToxinRisk(inputs(5, 10)).legallyCompliant, true)
assert.equal(assessToxinRisk(inputs(5.001, 10)).legallyCompliant, false)
assert.equal(assessToxinRisk(inputs(5, 10.001)).legallyCompliant, false)
assert.equal(assessToxinRisk(inputs(0, null)).legallyCompliant, null)
assert.equal(assessToxinRisk(inputs(null, 0)).legallyCompliant, null)
assert.equal(assessToxinRisk(inputs(6, null)).legallyCompliant, false)
assert.equal(assessToxinRisk([]).legallyCompliant, null)
assert.equal(assessToxinRisk(data.toxinResults).legallyCompliant, false)
assert.equal(assessToxinRisk(inputs(0, null)).toxins[1].riskLabel, '待检测')

for (let index = 0; index < data.detectionSamples.length; index++) {
  const sample = data.detectionSamples[index]
  assert.equal(sample.qpcr, index === 0 ? '阴性' : '阳性')
  assert.equal(sample.concentration > 5, index === 3)
  assert.equal(elisa.elisaSampleRows[index].at(-1), sample.concentration.toFixed(3))
  assert.equal(reports.reportQpcrRows[index][4], sample.qpcr)
  assert.equal(getSampleQpcrResult(index).result, sample.qpcr)
}
assert.equal(getSampleQpcrResult(3).curveQuality, '正常')
const html = reports.reportResultsHtml()
assert.ok(html.includes('≤5') && html.includes('≤10') && html.includes('待检测'))
console.log('PASS: medicinal limits, missing results, fourth-sample exceedance, shared report data and qPCR groups')
