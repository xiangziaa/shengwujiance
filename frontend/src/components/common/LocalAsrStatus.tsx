import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Tag } from 'antd'
import { Mic, Square, Trash2 } from 'lucide-react'
import { useLocalAsr } from '../../utils/useLocalAsr'
import { ASR_LOCAL, LocalRecognition, localAsrSupported } from '../../utils/localAsr'
import { matchVoiceMapping } from '../../utils/voiceMappings'

export function LocalAsrStatus() {
  const asr = useLocalAsr()
  const recognition = useRef<LocalRecognition | null>(null)
  const [listenState, setListenState] = useState<'idle' | 'starting' | 'listening'>('idle')
  const [listenError, setListenError] = useState('')
  const [results, setResults] = useState<{ id: number; text: string; keyword?: string; time: string }[]>([])
  const sequence = useRef(0)
  const stop = () => {
    const current = recognition.current
    recognition.current = null
    current?.abort()
    setListenState('idle')
  }
  useEffect(() => () => {
    const current = recognition.current
    recognition.current = null
    current?.abort()
  }, [])
  useEffect(() => {
    if (asr.status === 'disconnected' && recognition.current) {
      stop()
      setListenError('识别服务已断开，监听已停止。连接恢复后请重新开始监听。')
    }
  }, [asr.status])
  const start = () => {
    if (recognition.current) return
    setListenError('')
    setListenState('starting')
    const current = new LocalRecognition()
    current.continuous = true
    recognition.current = current
    current.onstart = () => { if (recognition.current === current) setListenState('listening') }
    current.onresult = event => {
      if (recognition.current !== current) return
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index]
        const text = result[0]?.transcript?.trim()
        if (!result.isFinal || !text) continue
        const entry = { id: ++sequence.current, text, keyword: matchVoiceMapping(text)?.keyword, time: new Date().toLocaleTimeString('zh-CN', { hour12: false }) }
        setResults(previous => [entry, ...previous].slice(0, 10))
      }
    }
    current.onerror = event => {
      if (recognition.current !== current) return
      setListenError(event.error === 'not-allowed' ? '麦克风权限被拒绝，请允许此页面使用麦克风后重试。' : '无法使用麦克风或识别服务，请检查设备与服务后重试。')
      stop()
    }
    current.onend = () => { if (recognition.current === current) { recognition.current = null; setListenState('idle') } }
    try { current.start() } catch { stop(); setListenError('监听启动失败，请检查麦克风与识别服务后重试。') }
  }
  const serviceName = ASR_LOCAL ? '本地识别' : '服务器识别'
  const label = { checking: `正在检测${serviceName}`, connected: `${serviceName}已连接`, disconnected: `${serviceName}未连接` }[asr.status]
  return <section className="local-tts-status details local-asr-status" aria-label="语音识别服务">
    <strong>语音识别 · ASR</strong>
    <span role="status" aria-live="polite"><Tag color={asr.status === 'connected' ? 'success' : asr.status === 'disconnected' ? 'error' : 'processing'}>{label}</Tag></span>
    <Button loading={asr.checking} onClick={() => void asr.refresh()}>重新检测识别服务</Button>
    <div>
      {asr.health ? <>
        <p>当前模型：{asr.health.model} · 中文离线识别 · {asr.health.sampleRate / 1000} kHz</p>
        <p>{ASR_LOCAL ? '关键词唤醒和麦克风提问均使用本机模型，断网也可使用。' : '关键词唤醒和麦克风提问使用服务器模型，麦克风音频经 HTTPS 发送至当前服务器识别。'}说完停顿约 0.6 秒后识别，播报时暂停监听，结束后自动恢复。</p>
      </> : <p>{asr.error || '正在检查识别服务和模型是否就绪…'}</p>}
      {!localAsrSupported() && <p role="alert">当前页面无法使用麦克风，请使用 Chrome 或 Edge，通过 HTTPS 或 localhost 打开。</p>}
      {asr.status === 'disconnected' && <p>{ASR_LOCAL ? <>在使用网页的这台电脑上运行 <code>start-dev.bat</code>，然后重新检测。首次安装运行 <code>local-asr/setup.bat</code>。</> : '请检查服务器的 ASR 服务状态，恢复后点击重新检测。'}</p>}
      <p>每 15 秒自动检测连接。点击下方“开始监听”并允许麦克风，即可在此测试；连接检测本身不会开启录音。</p>
    </div>
    <div className="asr-listen-panel">
      <div className="asr-listen-toolbar">
        <strong>实时语音输入</strong>
        <span role="status">{listenState === 'starting' ? '正在开启麦克风…' : listenState === 'listening' ? '正在监听，请说话' : '未监听'}</span>
        <div className="asr-listen-actions">
          <Button type={listenState === 'idle' ? 'primary' : 'default'} icon={listenState === 'idle' ? <Mic size={16} /> : <Square size={16} />} disabled={listenState === 'idle' && (asr.status !== 'connected' || !localAsrSupported())} onClick={listenState === 'idle' ? start : stop}>{listenState === 'idle' ? '开始监听' : '停止监听'}</Button>
          <Button icon={<Trash2 size={16} />} disabled={!results.length} onClick={() => setResults([])}>清空记录</Button>
        </div>
      </div>
      <p>说完停顿约 0.6 秒后显示识别原文，最新结果在上方，保留最近 10 条。按已保存的关键词测试匹配，此处仅显示结果，不播放音频；离开页面自动停止监听。</p>
      {listenError && <Alert type="error" showIcon title={listenError} />}
      <div className="asr-listen-results" role="log" aria-label="语音识别记录" aria-live="polite" aria-relevant="additions">
        {results.length ? results.map(result => <div className="asr-listen-result" key={result.id}>
          <div className="asr-result-meta"><time>{result.time}</time><Tag color={result.keyword ? 'success' : 'default'}>{result.keyword ? `匹配关键词：${result.keyword}` : '未匹配关键词'}</Tag></div>
          <p>{result.text}</p>
        </div>) : <p className="asr-listen-empty">{listenState === 'idle' ? '点击“开始监听”，查看你说的话被识别成了什么。' : '等待语音输入，说完一句话后将在这里显示…'}</p>}
      </div>
    </div>
  </section>
}
