import type { AnalysisRiskLevel, RiskAssessment, ToxinResult, ToxinResultInput } from '../types'

function scoreLevel(score: number): AnalysisRiskLevel {
  if (score >= 80) return '危险'
  if (score >= 55) return '预警'
  if (score >= 30) return '关注'
  return '安全'
}

function enrichToxin(input: ToxinResultInput): ToxinResult {
  if (input.value === null) {
    return { ...input, ratio: null, nearLimit: false, legallyCompliant: null, riskLabel: '待检测' }
  }
  const ratio = (input.value / input.limit) * 100
  return {
    ...input,
    ratio,
    nearLimit: ratio >= 80 && ratio <= 100,
    legallyCompliant: ratio <= 100,
    riskLabel: ratio > 100 ? '超标' : ratio >= 80 ? '预警' : ratio >= 50 ? '关注' : '低风险',
  }
}

export function assessToxinRisk(inputs: ToxinResultInput[]): RiskAssessment {
  const toxins = inputs.map(enrichToxin)
  const score = Math.min(100, Math.round(Math.max(0, ...toxins.map(toxin => toxin.ratio ?? 0)) * 0.55))
  const reasons = toxins.map(toxin => toxin.ratio === null
    ? `${toxin.name}待补充检测结果`
    : `${toxin.name}达到限值的 ${toxin.ratio.toFixed(1)}%`)
  const legallyCompliant = toxins.some(toxin => toxin.legallyCompliant === false)
    ? false
    : toxins.length === 0 || toxins.some(toxin => toxin.legallyCompliant === null) ? null : true
  const level = scoreLevel(score)
  const actions = legallyCompliant === false
    ? ['立即隔离当前药材批次，暂停投料与流转', '复核稀释倍数并完成菌毒双检', '由工艺人员评估处置方式，处理后复检毒素与活性成分']
    : ['核对黄曲霉毒素 B₁与四类总量', '结合产毒菌株 qPCR结果安排隔离与复检', '由授权人员复核后决定批次用途']
  return { score, level, reasons, actions, synergyRules: [], multiToxin: false, legallyCompliant, toxins }
}
