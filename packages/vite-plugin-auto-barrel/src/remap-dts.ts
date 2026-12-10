import { DEFAULT_EMIT_DIR } from './types'

export type RemapBarrelDtsResult = void | { filePath: string; content: string }

/**
 * `unplugin-dts` `beforeWriteFile` helper.
 * Lifts declaration files out of `emitDir` into `dist/` and rewrites relative
 * paths so `package.json` can point at `./dist/index.d.ts` instead of
 * `./dist/.auto-barrel/index.d.ts`.
 */
export function remapBarrelDts(
  emitDir = DEFAULT_EMIT_DIR,
): (filePath: string, content: string) => RemapBarrelDtsResult {
  const segments = emitDirSegments(emitDir)
  if (segments.length === 0) return () => undefined

  const needle = `/${segments.join('/')}/`
  const depth = segments.length

  return (filePath, content) => {
    const posix = toPosix(filePath)
    const at = posix.indexOf(needle)
    if (at === -1) return

    return {
      filePath: posix.slice(0, at + 1) + posix.slice(at + needle.length),
      content: content.replaceAll(/(?<=['"])(\.[^'"]+)/g, (spec) => liftRelative(spec, depth)),
    }
  }
}

/** Drop `depth` leading `..` segments from a relative path (file moved up). */
export function liftRelative(spec: string, depth: number): string {
  if (!spec.startsWith('.') || depth <= 0) return spec

  const parts = spec.split('/')
  const upCount = parts.findIndex((part) => part !== '..')
  const ups = upCount === -1 ? parts.length : upCount
  if (ups < depth) return spec

  const rest = parts.slice(ups)
  const remaining = ups - depth

  if (remaining > 0) {
    return [...Array.from({ length: remaining }, () => '..'), ...rest].join('/')
  }
  if (rest.length === 0) return '.'
  if (rest[0] === '.' || rest[0] === '..') return rest.join('/')
  return `./${rest.join('/')}`
}

function emitDirSegments(emitDir: string): readonly string[] {
  return toPosix(emitDir)
    .replace(/^\.?\//, '')
    .replace(/\/$/, '')
    .split('/')
    .filter(Boolean)
}

function toPosix(value: string): string {
  return value.replaceAll('\\', '/')
}
