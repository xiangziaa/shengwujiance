import { Button, Input, Spin } from 'antd'
import { Bot, Send, Sparkles, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { productionGuidance } from '../../mock/reportResults'
import type { QpcrResult, Report, RiskAssessment } from '../../types'

interface ChatMessage {
  id: number
  role: 'assistant' | 'user'
  content: string
}

interface AiReportAssistantProps {
  report: Report
  assessment: RiskAssessment
  qpcr: QpcrResult
}

const presetQuestions = ['为什么建议复检？', '这批药材能否投料？', '为什么判断为高风险？', 'B₁与四类总量如何判定？', '超标酸枣仁如何处理？', '请解释 qPCR 检测结果']

function buildAnswer(question: string, report: Report, assessment: RiskAssessment, qpcr: QpcrResult): string {
  const b1 = assessment.toxins.find(toxin => toxin.key === 'AFB1')
  if (/处理|辐照|剂量|时长/.test(question)) return productionGuidance.join('\n')
  if (question.includes('复检')) return `4号样品黄曲霉毒素 B₁为${b1?.value} μg/kg，超过5 μg/kg限量。请核对稀释倍数，确认吸光度进入标准曲线范围后重新检测，同时补测四类总量。`
  if (/投料|入库/.test(question)) return '当前批次4号样品 B₁超标，须暂停投料并隔离。1号样品 B₁未超限，2、3号样品检出目标产毒菌株，均应结合四类总量检测和人工复核决定批次用途。'
  if (/判断|高风险|风险说明/.test(question)) return `报告${report.reportNo}中4号样品 B₁超标，内部风险等级为“${assessment.level}”。建议隔离批次并复检，最终处置由质量负责人审核。`
  if (/总量|B₁|B1/.test(question)) return 'B₁限量为5 μg/kg，B₁、B₂、G₁、G₂总量限量为10 μg/kg。两项均需核对，任一项超限均需处置，缺失项目须补测。'
  if (/qPCR|曲线|菌株/.test(question)) return `本批次1号样品 qPCR阴性，2、3、4号样品阳性。目标基因为${qpcr.targetGene}，菌株结果需与毒素含量共同复核。`
  return `报告${report.reportNo}的内部风险等级为“${assessment.level}”。可以询问黄曲霉毒素限量、菌株检测与酸枣仁处置建议。`
}

export function AiReportAssistant({ report, assessment, qpcr }: AiReportAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 1, role: 'assistant', content: '您好，我是 AI 检测助手。我会结合当前报告的毒素值、限值比例和 qPCR 指标解释结果。' }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMessages([{ id: Date.now(), role: 'assistant', content: `已切换至报告 ${report.reportNo}。当前风险等级为“${assessment.level}”，您想先了解哪项结果？` }])
  }, [assessment.level, report.reportNo])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [loading, messages])

  const ask = (question: string) => {
    if (!question.trim() || loading) return
    setMessages((current) => [...current, { id: Date.now(), role: 'user', content: question }])
    setInput('')
    setLoading(true)
    window.setTimeout(() => {
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', content: buildAnswer(question, report, assessment, qpcr) }])
      setLoading(false)
    }, 650 + Math.round(question.length * 8))
  }

  return (
    <aside className="ai-assistant">
      <div className="ai-assistant-head"><span><Bot size={21} /></span><div><strong>AI 检测助手</strong><small><i />当前报告上下文已就绪</small></div><Sparkles size={17} /></div>
      <div className="ai-messages">
        {messages.map((message) => (
          <div key={message.id} className={`ai-message ${message.role}`}>
            <span>{message.role === 'assistant' ? <Bot size={15} /> : <UserRound size={15} />}</span><p>{message.content}</p>
          </div>
        ))}
        {loading && <div className="ai-message assistant"><span><Bot size={15} /></span><p><Spin size="small" /> 正在结合当前报告分析…</p></div>}
        <div ref={endRef} />
      </div>
      <div className="preset-questions">
        <small>你可以问：</small>
        {presetQuestions.map((question) => <button key={question} onClick={() => ask(question)}>{question}<span>›</span></button>)}
      </div>
      <div className="ai-input-wrap">
        <Input.TextArea value={input} onChange={(event) => setInput(event.target.value)} onPressEnter={(event) => { if (!event.shiftKey) { event.preventDefault(); ask(input) } }} autoSize={{ minRows: 2, maxRows: 4 }} placeholder="输入关于当前报告的问题…" />
        <Button type="primary" shape="circle" icon={<Send size={16} />} onClick={() => ask(input)} loading={loading} />
      </div>
      <footer>AI 内容仅用于辅助解释，不构成最终检测结论。</footer>
    </aside>
  )
}
