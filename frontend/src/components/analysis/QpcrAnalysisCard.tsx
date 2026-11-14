import { Alert, Descriptions, Segmented, Space, Tag } from 'antd'
import { useMemo, useState } from 'react'
import { detectionSamples } from '../../mock/data'
import { EChart } from '../common/EChart'
import { SectionPanel } from '../common/SectionPanel'
import { getSampleQpcrResult, QPCR_THRESHOLD } from '../../utils/qpcr'

const groups = detectionSamples.map(sample => sample.name)

export function QpcrAnalysisCard() {
  const [group, setGroup] = useState(groups[0])
  const sampleIndex = groups.indexOf(group)
  const result = useMemo(() => getSampleQpcrResult(sampleIndex), [sampleIndex])
  const ctValues = detectionSamples[sampleIndex].ct

  const qualityColor = result.curveQuality === '正常' ? 'green' : result.curveQuality === '可疑' ? 'orange' : 'red'

  return (
    <SectionPanel className="analysis-module qpcr-module" title="qPCR 分析" subtitle="扩增曲线 · Ct 值 · 曲线质量" extra={<Space><Tag color={qualityColor}>曲线{result.curveQuality}</Tag></Space>}>
      <div className="well-switch"><span>分组</span><Segmented block value={group} options={groups} onChange={(value) => setGroup(String(value))} /></div>
      <EChart height={260} option={{
        animation: false,
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'value', name: '循环数', min: 1, max: 40 },
        yAxis: { type: 'value', name: '荧光值', min: 0, max: 1400 },
        series: [{ name: group, type: 'line', showSymbol: false, data: result.curve.map(point => [point.cycle, point.fluorescence]), markLine: { data: [{ yAxis: QPCR_THRESHOLD, name: '阈值' }] } }],
      }} />
      <Descriptions className="qpcr-metrics" size="small" column={4} bordered items={[
        { key: 'gene', label: '目标基因', children: result.targetGene },
        { key: 'ct', label: 'Ct 值', children: <div className="qpcr-ct-values">{ctValues.map((value, index) => <span key={index}>{value}</span>)}</div> },
        { key: 'result', label: '判读', children: <Tag color={result.result === '阳性' ? 'red' : result.result === '可疑' ? 'orange' : 'green'}>{result.result}</Tag> },
        { key: 'efficiency', label: '扩增效率', children: `${result.efficiency}%` },
        { key: 'noise', label: '基线噪声', children: result.baselineNoise },
        { key: 'slope', label: '最大斜率', children: result.maxSlope },
        { key: 'plateau', label: '平台期', children: result.hasPlateau ? '明显' : '不明显' },
        { key: 'quality', label: '曲线质量', children: result.curveQuality },
      ]} />
      <Alert
        type={result.curveQuality === '正常' ? 'success' : result.curveQuality === '可疑' ? 'warning' : 'error'} showIcon
        message={result.curveQuality === '正常' ? '当前组扩增曲线质量合格。' : '当前组存在晚 Ct、基线噪声或平台期异常，建议结合 ELISA 结果复核。'}
      />
    </SectionPanel>
  )
}
