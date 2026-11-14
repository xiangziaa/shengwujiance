import type { KnowledgeArticle, Report, Sample, StandardPoint, ToxinResultInput } from '../types'
import dayjs from 'dayjs'

const names = ['酸枣仁', '远志', '薏苡仁', '柏子仁', '桃仁', '杏仁', '莲子', '陈皮']
const units = [
  '中药饮片生产企业',
  '中药材质量检测中心',
  '酸枣仁种植生产基地',
  '中药生产一线质控室',
  '道地药材生产基地',
  '中药制药企业质量管理部',
]

// Existing ELISA reference values are ordered to match the supplied presentation.
// No four-aflatoxin total was supplied, so it remains unmeasured.
export const detectionSamples = [
  { name: '样品1', od: ['2.2412', '1.7875'], averageOd: '2.014', logit: '2.169', concentration: 0.225, ct: ['40', '40', '40'], qpcr: '阴性' as const },
  { name: '样品2', od: ['1.7538', '1.9914'], averageOd: '1.873', logit: '1.081', concentration: 1.744, ct: ['31.735', '31.737', '31.745'], qpcr: '阳性' as const },
  { name: '样品3', od: ['1.9141', '1.7843'], averageOd: '1.849', logit: '1.015', concentration: 1.976, ct: ['39.863', '39.799', '39.826'], qpcr: '阳性' as const },
  { name: '样品4', od: ['0.137', '0.1219'], averageOd: '0.129', logit: '-1.166', concentration: 119.781, ct: ['15.238', '15.223', '15.223'], qpcr: '阳性' as const },
]

const statuses: Sample['status'][] = ['检测中', '待复核', '待筛查', '已完成', '待判读', '待登记']
const risks: Sample['riskLevel'][] = ['中风险', '高风险', '低风险', '安全', '中风险', '低风险']

export const createMockSamples = (now = dayjs()): Sample[] => Array.from({ length: 32 }, (_, index) => {
  const number = 45 - index
  const day = now.subtract(Math.ceil(index / 6), 'day')
  const date = day.format('YYYY-MM-DD')
  const dateCode = day.format('YYYYMMDD')
  const collectedAt = `${date} ${index % 2 === 0 ? '09:15' : '14:32'}`
  const createdAt = `${date} ${index % 2 === 0 ? '10:05' : '15:10'}`
  const riskLevel = index === 0 ? '高风险' : risks[index % risks.length]
  return {
    id: `S${dateCode}${String(number).padStart(4, '0')}`,
    name: `${names[index % names.length]}-${dateCode}-${String(number).padStart(2, '0')}`,
    type: names[index % names.length],
    source: index % 3 === 0 ? '基地采样' : index % 3 === 1 ? '企业送检' : '生产一线抽检',
    submitter: units[index % units.length],
    batchNo: `B${day.format('YYMMDD')}${String(index + 1).padStart(3, '0')}`,
    weight: Number((0.8 + (index % 5) * 0.25).toFixed(2)),
    collectedAt: dayjs(collectedAt).isAfter(now) ? now.format('YYYY-MM-DD HH:mm') : collectedAt,
    createdAt: dayjs(createdAt).isAfter(now) ? now.format('YYYY-MM-DD HH:mm') : createdAt,
    status: index === 0 ? '待判读' : statuses[index % statuses.length],
    riskLevel,
    testItems: ['AFB₁', 'AFB₁＋AFB₂＋AFG₁＋AFG₂', 'qPCR'],
    note: index === 0 ? '酸枣仁菌毒双检批次，重点复核4号样品的黄曲霉毒素 B₁结果。' : undefined,
  }
})

export const mockSamples = createMockSamples()

export const standardPoints: StandardPoint[] = [
  { concentration: 0, od: 0.08 },
  { concentration: 5, od: 0.34 },
  { concentration: 10, od: 0.57 },
  { concentration: 20, od: 1.03 },
  { concentration: 40, od: 1.72 },
  { concentration: 80, od: 2.41 },
]

export const sampleOdValues = [1.243, 1.251, 1.236, 1.238, 1.227, 1.241]

export const toxinResults: ToxinResultInput[] = [
  { key: 'AFB1', name: '黄曲霉毒素 B₁', value: Math.max(...detectionSamples.map(sample => sample.concentration)), limit: 5, unit: 'μg/kg' },
  { key: 'AFT', name: '黄曲霉毒素总量（B₁＋B₂＋G₁＋G₂）', value: null, limit: 10, unit: 'μg/kg' },
]

const initialReportDate = dayjs().format('YYYYMMDD')
export const mockReports: Report[] = mockSamples.slice(0, 9).map((sample, index) => ({
  id: `RPT-${initialReportDate}-${String(15 - index).padStart(3, '0')}`,
  sampleId: sample.id,
  reportNo: `LAZJ-${initialReportDate}-${String(15 - index).padStart(3, '0')}`,
  sampleName: sample.name,
  riskLevel: sample.riskLevel,
  status: index === 1 ? '待签字' : index % 3 === 0 ? '已签字' : '已生成',
  generatedAt: sample.createdAt,
  reviewer: index % 2 === 0 ? '检验员2' : '李审核',
}))

export const trend7 = [
  { total: 72, positive: 8 },
  { total: 88, positive: 10 },
  { total: 96, positive: 12 },
  { total: 110, positive: 15 },
  { total: 101, positive: 13 },
  { total: 108, positive: 14 },
  { total: 128, positive: 17 },
]

export const trend30 = Array.from({ length: 30 }, (_, index) => ({
  total: 68 + ((index * 17) % 58),
  positive: 5 + ((index * 7) % 15),
}))

export function getRecentTrend(days: 7 | 30, now = dayjs()) {
  const values = days === 7 ? trend7 : trend30
  return values.map((item, index) => ({ ...item, date: now.subtract(days - 1 - index, 'day').format('MM-DD') }))
}

export const getKnowledgeArticles = (now = dayjs()): KnowledgeArticle[] => [
  {
    id: 'K001', title: '《中国药典》2020年版 酸枣仁黄曲霉毒素限量', category: '国家标准',
    summary: '酸枣仁黄曲霉毒素 B₁及 B₁、B₂、G₁、G₂四类总量的限量要求。', updatedAt: now.subtract(0, 'day').format('YYYY-MM-DD'), readMinutes: 8,
    content: ['黄曲霉毒素 B₁不得超过5 μg/kg，B₁、B₂、G₁、G₂四类总量不得超过10 μg/kg。', '法定合规判定必须以现行有效标准、样本类别和检测方法为准。', '平台内部预警阈值用于抽检与复检决策，不替代法定结论。'],
  },
  {
    id: 'K002', title: '竞争性 ELISA 标准曲线与质量控制', category: '检测方法',
    summary: '从 OD 原始值、标准曲线拟合到 R² 质量门槛的完整操作说明。', updatedAt: now.subtract(1, 'day').format('YYYY-MM-DD'), readMinutes: 6,
    content: ['检查空白孔、标准品梯度和重复孔一致性。', '标准曲线不合格时，应优先排查移液、孵育时间和洗板步骤。', '图像识别仅作为辅助录入入口，精确定量以酶标仪输出为准。'],
  },
  {
    id: 'K003', title: '酸枣仁菌毒双检结果解读', category: '毒素知识',
    summary: '结合黄曲霉毒素定量和产毒菌株 qPCR结果安排复检与隔离。', updatedAt: now.subtract(3, 'day').format('YYYY-MM-DD'), readMinutes: 5,
    content: ['qPCR结果反映目标菌株核酸检出情况，ELISA结果反映黄曲霉毒素含量。', '检出菌株且毒素暂未超限的批次应隔离分区存放，防止交叉污染并安排复检。', '任一毒素指标超限即进入不合格品处置流程，四类总量缺失时需补测。'],
  },
  {
    id: 'K004', title: 'qPCR 扩增曲线异常排查手册', category: '异常案例',
    summary: '按基线噪声、阈值跨越、平台期和对照表现定位异常来源。', updatedAt: now.subtract(4, 'day').format('YYYY-MM-DD'), readMinutes: 7,
    content: ['先确认阳性对照正常扩增、阴性对照未越过阈值。', '基线噪声偏高可能与气泡、封膜或仪器光路有关。', '无明显平台期时建议结合扩增效率与熔解曲线复核。'],
  },
  {
    id: 'K005', title: '微孔板洗板机日常维护清单', category: '仪器操作',
    summary: '开机、管路冲洗、针位检查和关机维护的标准步骤。', updatedAt: now.subtract(6, 'day').format('YYYY-MM-DD'), readMinutes: 4,
    content: ['每日首次使用前执行纯水冲洗。', '检查吸液针高度，避免刮擦孔底。', '结束后按试剂说明完成管路清洁并记录维护日志。'],
  },
  {
    id: 'K006', title: '高风险批次的隔离与复检建议', category: '处置建议',
    summary: '从批次暂存、加密取样到复检报告归档的处置闭环。', updatedAt: now.subtract(7, 'day').format('YYYY-MM-DD'), readMinutes: 6,
    content: ['将内部预警批次与普通批次分区暂存并保留追溯信息。', '按抽样规范增加复检样本量。', '可由工艺人员评估辐照处理，结合设备剂量率确定时长，处理后复检毒素残留与活性成分，再由授权人员给出最终处置结论。'],
  },
]
