import { readVoiceSetting, writeVoiceSetting, writeVoiceSettings } from './voiceStorage'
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
const BUNDLED_DEFAULTS_VERSION_KEY = 'bio-voice-bundled-defaults-version'
const BUNDLED_DEFAULTS_VERSION = 'herbal-script-xiaoxiao-v1'

export const defaultTaskMappings: VoiceMapping[] = [
  {
    "id": "default-toxin-review",
    "keyword": "毒素检测与智能平台数据复核",
    "text": "药安智检团队，你们好！某中药饮片生产企业SZR-20261215批次酸枣仁，经药安智检AI平台初筛预警，黄曲霉毒素B1风险阳性，企业提交复检确证申请。AI智检平台已锁定该批次4份风险留样样品，请严格遵照《中国药典》2020年版开展菌毒双检、结果复核，2小时内出具质量检验报告及风险处置建议。",
    "enabled": true,
    "style": "bright",
    "voiceURI": "",
    "alertBeforeSpeech": false,
    "audioId": "bundled:3d4682386c4809b1747dad89926cb54dfbb974f2ad9b7af3ed23fe91dc31bc51.mp3",
    "audioName": "小安-晓晓-接收任务.mp3"
  },
  {
    "id": "default-sample-four",
    "keyword": "样品四的浓度",
    "text": "异常预警！4号样品ELISA检测吸光度超出标准曲线量程，经回溯前期实验数据，判定为样品稀释倍数不足导致数值超限。按《中国药典》通则2351第三法要求，供试品溶液百分吸光率超出标准曲线范围时须稀释后再测，系统建议立即复核复测。",
    "enabled": true,
    "style": "bright",
    "voiceURI": "",
    "alertBeforeSpeech": true,
    "audioId": "bundled:8a0c06d53fd5ffac1ef8e68ba469998342ae8880dc0120717de825f4a425fb01.mp3",
    "audioName": "小安-晓晓-样品四的浓度.mp3"
  },
  {
    "id": "default-alert-serious",
    "keyword": "异常预警",
    "text": "异常预警！4号样品ELISA检测吸光度超出标准曲线量程，经回溯前期实验数据，判定为样品稀释倍数不足导致数值超限。按《中国药典》通则2351第三法要求，供试品溶液百分吸光率超出标准曲线范围时须稀释后再测，系统建议立即复核复测。",
    "enabled": true,
    "style": "bright",
    "voiceURI": "",
    "alertBeforeSpeech": true,
    "audioId": "bundled:8a0c06d53fd5ffac1ef8e68ba469998342ae8880dc0120717de825f4a425fb01.mp3",
    "audioName": "小安-晓晓-样品四的浓度.mp3"
  },
  {
    "id": "default-quality-result",
    "keyword": "质量控制和判定结果一致",
    "text": "报告已生成。1号样品：未检出产毒菌株，黄曲霉毒素B₁未超出限量，四类总量待补测，完成复核后由质量负责人决定批次用途。2号、3号样品：检出黄曲霉菌株，黄曲霉毒素暂未超出限量，属于早期污染。建议立即隔离分区存放。讲稿参考工艺为⁶⁰Coγ射线辐照灭菌，辐照剂量5～7kGy，用于评估产毒菌株控制效果。4号样品：黄曲霉毒素B₁超出药典限量，立即启动不合格品处置流程，讲稿参考工艺为⁶⁰Coγ射线辐照降解，辐照剂量8～10kGy，具体适用性需工艺验证，处理后复检毒素残留和活性成分。处理时长由经确认的设备剂量率与装载条件确定。",
    "enabled": true,
    "style": "bright",
    "voiceURI": "",
    "alertBeforeSpeech": false,
    "audioId": "bundled:659ba2bfeff00e84dba01540a75a5f8433cb69330cad1c3b3f19fda25f5dfea9.mp3",
    "audioName": "小安-晓晓-出具质量检验报告与处置建议.mp3"
  }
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
    // Install the current script once, then honor subsequent saved edits.
    if (bundledDefaults.length) {
      const source = Array.isArray(saved) ? saved : bundledDefaults
      const valid = source.filter((r): r is VoiceMapping => typeof r?.id === 'string' && typeof r?.keyword === 'string' && typeof r?.text === 'string' && typeof r?.enabled === 'boolean')
      const installedVersion = JSON.parse(readVoiceSetting(BUNDLED_DEFAULTS_VERSION_KEY) ?? 'null')
      if (installedVersion === BUNDLED_DEFAULTS_VERSION) return valid.map(row => normalizeMapping(row))

      const defaults = (bundledDefaults as VoiceMapping[]).map(row => normalizeMapping(row))
      const presetIds = new Set([...defaults, ...defaultTaskMappings].map(row => row.id))
      const presetKeywords = new Set(defaults.map(row => normalizeKeyword(row.keyword)))
      const custom = valid.filter(row => !presetIds.has(row.id) && !presetKeywords.has(normalizeKeyword(row.keyword)))
      const upgraded = [...defaults, ...custom.map(row => normalizeMapping(row))]
      try {
        // Commit the mappings and revision together so a failed write can retry.
        writeVoiceSettings({ [VOICE_KEY]: upgraded, [BUNDLED_DEFAULTS_VERSION_KEY]: BUNDLED_DEFAULTS_VERSION })
      } catch {
        /* The latest defaults remain available for this session. */
      }
      return upgraded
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
