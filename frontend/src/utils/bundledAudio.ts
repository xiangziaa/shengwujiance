const files = import.meta.glob('../assets/default-voice/*', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

export function bundledAudioUrl(id: string): string | undefined {
  if (!id.startsWith('bundled:')) return undefined
  const name = id.slice('bundled:'.length)
  return files[`../assets/default-voice/${name}`]
}
