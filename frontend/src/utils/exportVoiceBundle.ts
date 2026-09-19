import { readAudioFile } from './audioFiles'
import { loadVoiceMappings } from './voiceMappings'

/** Export the saved mappings and their actual bytes, not browser-specific IDs. */
export async function exportVoiceBundle() {
  const mappings = loadVoiceMappings()
  if (!mappings.length) throw new Error('没有可导出的已保存关键词。')
  const audio: Record<string, { name: string; type: string; base64: string }> = {}
  for (const rule of mappings) {
    if (!rule.audioId || audio[rule.audioId]) continue
    const blob = await readAudioFile(rule.audioId)
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).split(',')[1])
      reader.onerror = () => reject(new Error(`无法导出音频：${rule.audioName || rule.keyword}`))
      reader.readAsDataURL(blob)
    })
    audio[rule.audioId] = { name: rule.audioName || 'audio', type: blob.type, base64 }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, mappings, audio })], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'xiaoan-voice-defaults.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
}
