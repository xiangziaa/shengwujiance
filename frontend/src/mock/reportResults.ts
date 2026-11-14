import { detectionSamples } from './data'

export const reportElisaRows = detectionSamples.flatMap(sample => [
  [sample.name, 'B₁', sample.concentration.toFixed(3), '≤5', sample.concentration > 5 ? '超标，稀释复测' : '未超限'],
  [sample.name, 'B₁＋B₂＋G₁＋G₂', '待检测', '≤10', '需补测四类总量'],
])
export const reportQpcrRows = detectionSamples.map(sample => [
  sample.name, ...sample.ct, sample.qpcr,
  sample.qpcr === '阴性' ? '未检出目标菌株' : '检出目标菌株，结合毒素结果复核',
])
export const reportRiskConclusion = '酸枣仁样品1未检出目标产毒菌株，B₁未超限；样品2、3检出目标产毒菌株，B₁暂未超限，需隔离分区存放；样品4检出目标产毒菌株，B₁超出5 μg/kg限量，须暂停投料并启动不合格品处置。四类总量待补测。'
export const reportReviewConclusion = '建议对4号样品核对稀释倍数并重新检测，补齐 B₁、B₂、G₁、G₂四类总量，由授权人员复核后给出最终处置结论。'
export const reportBasis = '检测依据：《中国药典》2020年版一部酸枣仁项下及通则2351；B₁≤5 μg/kg，B₁＋B₂＋G₁＋G₂总量≤10 μg/kg。'
export const productionGuidance = [
  '样品1应补齐四类总量检测，结合菌毒双检结果由质量负责人决定批次用途。',
  '样品2、3隔离分区存放，防止交叉污染。讲稿参考工艺为⁶⁰Co γ射线辐照5～7 kGy，用于评估菌株控制效果。',
  '样品4暂停投料并启动不合格品处置。讲稿参考工艺为⁶⁰Co γ射线辐照8～10 kGy，具体适用性、毒素降解效果及降解产物安全性需工艺验证。',
  '处理时长由经确认的设备剂量率与装载条件确定。处理后应复检黄曲霉毒素 B₁、四类总量及酸枣仁活性成分，由授权人员审核处置。',
]

/** Shared by the on-screen preview, printing, and HTML export. */
export function reportResultsHtml() {
  const rows = (data: string[][]) => data.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')
  return `<h3>ELISA黄曲霉毒素检测结果</h3><table class="report-result-table"><colgroup><col style="width:13%"><col style="width:25%"><col style="width:18%"><col style="width:16%"><col style="width:28%"></colgroup><thead><tr><th scope="col">样品</th><th scope="col">检测项目</th><th scope="col">结果（μg/kg）</th><th scope="col">限量（μg/kg）</th><th scope="col">结果提示</th></tr></thead><tbody>${rows(reportElisaRows)}</tbody></table>
  <h3>qPCR产毒菌株检测结果</h3><table class="report-result-table"><thead><tr><th scope="col">样品编号</th><th colspan="3" scope="colgroup">Ct值</th><th scope="col">检测结果</th><th scope="col">结果提示</th></tr></thead><tbody>${rows(reportQpcrRows)}</tbody></table>`
}
