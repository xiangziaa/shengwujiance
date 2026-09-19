import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const source = process.argv[2]
if (!source) throw new Error('Usage: node scripts/import-voice-defaults.mjs <xiaoan-voice-defaults.json>')
const bundle = JSON.parse(readFileSync(source, 'utf8').replace(/^\uFEFF/, ''))
if (bundle.version !== 1 || !Array.isArray(bundle.mappings) || !bundle.mappings.length || !bundle.audio) throw new Error('Invalid voice export')
const project = fileURLToPath(new URL('../', import.meta.url))
const files = new Map()
const ids = new Set()
const mappings = bundle.mappings.map(rule => {
  if (typeof rule.id !== 'string' || ids.has(rule.id) || typeof rule.keyword !== 'string' || !rule.keyword.trim() || typeof rule.text !== 'string' || typeof rule.enabled !== 'boolean') throw new Error('Invalid or duplicate mapping')
  ids.add(rule.id)
  const audio = bundle.audio[rule.audioId]
  if (!audio || typeof audio.base64 !== 'string') throw new Error(`Missing audio: ${rule.keyword}`)
  const bytes = Buffer.from(audio.base64, 'base64')
  if (!bytes.length || bytes.length > 50 * 1024 * 1024) throw new Error(`Invalid audio size: ${rule.keyword}`)
  const extension = path.extname(audio.name || rule.audioName || '').toLowerCase()
  if (!['.mp3', '.wav', '.m4a', '.ogg', '.aac', '.flac', '.webm'].includes(extension)) throw new Error(`Unsupported audio filename: ${audio.name}`)
  const name = createHash('sha256').update(bytes).digest('hex') + extension
  files.set(name, bytes)
  return { id: rule.id, keyword: rule.keyword, text: rule.text, enabled: rule.enabled, style: 'bright', voiceURI: '', alertBeforeSpeech: rule.alertBeforeSpeech === true, audioId: `bundled:${name}`, audioName: rule.audioName || audio.name }
})
const assetDir = path.join(project, 'frontend/src/assets/default-voice')
mkdirSync(assetDir, { recursive: true })
for (const [name, bytes] of files) writeFileSync(path.join(assetDir, name), bytes)
writeFileSync(path.join(project, 'frontend/src/data/defaultVoiceMappings.json'), JSON.stringify(mappings, null, 2) + '\n')
console.log(`Imported ${mappings.length} keywords and ${files.size} audio files.`)
console.log(mappings.map(rule => `${rule.keyword}: ${rule.audioName}`).join('\n'))
