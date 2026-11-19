import { readVoiceSetting, writeVoiceSetting } from './voiceStorage'
import { pinyin } from 'pinyin-pro'
import bundledDefaults from '../data/defaultVoiceMappings.json'
import { loadGlobalVoice, defaultVoicePreferences, defaultVoiceStyle, isVoiceStyleId, type VoicePreferences, type VoiceStyleId } from './voicePreferences'

export interface VoiceMapping {
  audioId?: string
  audioName?: string
  id: string
  keyword: string
  text: string
  enabled: boolean
  /** Broadcast style for this field; defaults to 活力轻快. */
  style: VoiceStyleId
   /** Local model ID; empty selects the local service default. */
  voiceURI: string
  alertBeforeSpeech?: boolean
}

export const VOICE_KEY = 'bio-voice-mappings'
const DEFAULTS_VERSION_KEY = 'bio-voice-mappings-defaults-v4'

export const defaultTaskMappings: VoiceMapping[] = [
  { id: 'default-toxin-review', keyword: '毒素检测与智能平台数据复核', text: '粮安智检团队您好，AI质检平台检测到某粮站某批次玉米送检样品数据存在异常，已自动标记4份玉米样品进入复检队列。请前往现场完成霉菌与黄曲霉毒素B1双指标检测、结果复核，并出具检测报告。', enabled: true, style: 'bright', voiceURI: '' },
  { id: 'default-sample-four', keyword: '样品四的浓度', text: '异常预警：当前ELISA检测4号样品吸光度超出标准曲线最大范围，建议复核。', enabled: true, style: 'bright', voiceURI: '' },
  { id: 'default-alert-serious', keyword: '异常预警', text: '请注意，当前存在超标风险样品，请立即复核检测数据并跟进处置流程。', enabled: true, style: 'bright', voiceURI: '', alertBeforeSpeech: true },
  { id: 'default-quality-result', keyword: '质量控制和判定结果一致', text: '报告已生成，检测结果和处置建议已经反馈至粮站，2号超标批次已启动UDI追溯隔离流程。', enabled: true, style: 'bright', voiceURI: '' },
]

function normalizeMapping(row: Partial<VoiceMapping> & { id: string; keyword: string; text: string; enabled: boolean }): VoiceMapping {
  return {
    ...row,
    style: defaultVoiceStyle,
    voiceURI: typeof row.voiceURI === 'string' && ['qwen:vivian', 'qwen:serena', 'qwen:ono_anna', 'qwen:sohee'].includes(row.voiceURI) ? row.voiceURI : '',
    alertBeforeSpeech: typeof row.alertBeforeSpeech === 'boolean' ? row.alertBeforeSpeech : row.id === 'default-alert-serious' || row.keyword === '异常预警',
  }
}

export function loadVoiceMappings(): VoiceMapping[] {
  let rows: VoiceMapping[]
  try {
    const saved = JSON.parse(readVoiceSetting(VOICE_KEY) ?? 'null')
    // Project defaults include portable audio assets. Existing user settings,
    // including an intentionally empty list, always take precedence.
    if (bundledDefaults.length) {
      const source = Array.isArray(saved) ? saved : bundledDefaults
      return source.filter((r): r is VoiceMapping => typeof r?.id === 'string' && typeof r?.keyword === 'string' && typeof r?.text === 'string' && typeof r?.enabled === 'boolean').map(r => normalizeMapping(r))
    }
    if (Array.isArray(saved)) {
      rows = saved
        .filter((r): r is VoiceMapping => typeof r?.id === 'string' && typeof r?.keyword === 'string' && typeof r?.text === 'string' && typeof r?.enabled === 'boolean')
        .map((r) => normalizeMapping(r))
    } else {
      const old = JSON.parse(localStorage.getItem('bio-digital-human-wake-settings') ?? '{}')
      rows = [normalizeMapping({ id: 'welcome', keyword: typeof old?.wakeWord === 'string' ? old.wakeWord : '小安', text: typeof old?.wakeReply === 'string' ? old.wakeReply : '我在，请问有什么可以帮您？', enabled: true })]
    }
  } catch {
    if (bundledDefaults.length) return (bundledDefaults as VoiceMapping[]).map(r => normalizeMapping(r))
    rows = [normalizeMapping({ id: 'welcome', keyword: '小安', text: '我在，请问有什么可以帮您？', enabled: true })]
  }
  // Upgrade numeric keywords without replacing custom replies or enabled switches.
  rows = rows.map(savedRow => {
    const row = { ...savedRow, keyword: convertKeywordNumbers(savedRow.keyword) }
    const preset = defaultTaskMappings.find(p => normalizeKeyword(p.keyword) === normalizeKeyword(row.keyword))
    return preset ? { ...row, keyword: preset.keyword } : row
  })
  // Add the new presets once, preserving existing text, switches and later deletions.
  try {
    if (localStorage.getItem(DEFAULTS_VERSION_KEY) === '1') return rows
  } catch { /* Defaults also work when storage is unavailable. */ }
  const merged = [...rows, ...defaultTaskMappings.filter(preset => !rows.some(row => row.id === preset.id || normalizeKeyword(row.keyword) === normalizeKeyword(preset.keyword))).map(row => ({ ...row }))]
  try {
    writeVoiceSetting(VOICE_KEY, merged)
    localStorage.setItem(DEFAULTS_VERSION_KEY, '1')
  } catch { /* Return usable presets even if they cannot be persisted. */ }
  return merged
}

function chineseInteger(raw: string): string {
  const digits = '零一二三四五六七八九'
  if (raw.length > 8 || (raw.length > 1 && raw[0] === '0')) return [...raw].map(n => digits[Number(n)]).join('')
  const convert = (n: number, leading = true): string => {
    if (n < 10) return digits[n]
    if (n >= 10000) return convert(Math.floor(n / 10000)) + '万' + (n % 10000 ? (n % 10000 < 1000 ? '零' : '') + convert(n % 10000, false) : '')
    const units = [[1000, '千'], [100, '百'], [10, '十']] as const
    for (const [unit, label] of units) {
      if (n >= unit) return (leading && unit === 10 && n < 20 ? '' : digits[Math.floor(n / unit)]) + label + (n % unit ? (n % unit < unit / 10 ? '零' : '') + convert(n % unit, false) : '')
    }
    return ''
  }
  return convert(Number(raw))
}

export const convertKeywordNumbers = (text: string) => text.replace(/[０-９]/g, c => String(c.charCodeAt(0) - 0xff10)).replace(/\d+(?:\.\d+)?/g, raw => {
  const [integer, decimal] = raw.split('.')
  return chineseInteger(integer) + (decimal ? '点' + [...decimal].map(digit => '零一二三四五六七八九'[Number(digit)]).join('') : '')
})

export const normalizeKeyword = (text: string) => convertKeywordNumbers(text).replace(/[\s，。！？、,.!?；;：:]/g, '').toLowerCase()

export function matchVoiceMapping(text: string, rules = loadVoiceMappings()): VoiceMapping | undefined {
  const normalized = normalizeKeyword(text)
  const candidates = rules.filter(rule => rule.enabled).map(rule => ({ rule, keyword: normalizeKeyword(rule.keyword) }))
    .filter(candidate => candidate.keyword).sort((a, b) => b.keyword.length - a.keyword.length)
  const exact = candidates.find(candidate => normalized.includes(candidate.keyword))
  if (exact) return exact.rule

  // Only substitute a small number of same-sounding Chinese characters.
  // Numbers, Latin letters, missing syllables and extra syllables stay strict.
  const heard = [...normalized]
  const sounds = pinyin(normalized, { toneType: 'none', type: 'array', nonZh: 'spaced' })
  if (heard.length !== sounds.length) return undefined
  const matches: { rule: VoiceMapping; length: number; changes: number }[] = []
  const canSubstitute = (char: string) => /^\p{Script=Han}$/u.test(char) && !'零〇一二两三四五六七八九十百千万亿'.includes(char)
  for (const { rule, keyword } of candidates) {
    const chars = [...keyword]
    if (chars.length < 3 || chars.length > heard.length) continue
    const expected = pinyin(keyword, { toneType: 'none', type: 'array', nonZh: 'spaced' })
    if (expected.length !== chars.length) continue
    // Longer technical terms can contain several homophone substitutions while
    // retaining most literal characters, e.g. 梅脸免疫吸复检测 -> 酶联免疫吸附检测.
    const limit = Math.min(4, Math.max(1, Math.floor(chars.length * 0.4)))
    let best = Infinity
    for (let start = 0; start <= heard.length - chars.length; start++) {
      let changes = 0
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] === heard[start + i]) continue
        if (!canSubstitute(chars[i]) || !canSubstitute(heard[start + i]) || expected[i] !== sounds[start + i]) {
          changes = Infinity
          break
        }
        if (++changes > limit) break
      }
      if (changes <= limit) best = Math.min(best, changes)
    }
    if (best !== Infinity) matches.push({ rule, length: chars.length, changes: best })
  }
  matches.sort((a, b) => b.length - a.length || a.changes - b.changes)
  const [best, next] = matches
  // Equally plausible mappings must not select an arbitrary audio file.
  if (best && next && best.length === next.length && best.changes === next.changes) return undefined
  return best?.rule
}

/**
 * Speech settings for one broadcast. The saved global voice applies to every mapping; the built-in
 * default (活力轻快 + device Chinese voice) applies when a field is unset.
 */
export function resolveMappingVoice(rule?: Pick<VoiceMapping, 'style' | 'voiceURI' | 'alertBeforeSpeech' | 'audioId'> | null): VoicePreferences {
  if (!rule) return { ...defaultVoicePreferences, voiceURI: loadGlobalVoice() }
  return {
    style: isVoiceStyleId(rule.style) ? rule.style : defaultVoiceStyle,
    voiceURI: loadGlobalVoice(),
    alertBeforeSpeech: rule.alertBeforeSpeech === true,
    audioId: rule.audioId,
  }
}
