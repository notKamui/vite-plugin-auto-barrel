import path from 'node:path'
import type { Plugin } from 'vite'
import { groupEntries, writeEntries } from './entries'
import { remapBarrelDts } from './remap-dts'
import { resolveOptions, scanPublicExports, type ResolvedOptions } from './scan'
import { DEFAULT_EMIT_DIR, DEFAULT_MARKER, type AutoBarrelOptions, type BarrelEntry } from './types'

export type { AutoBarrelOptions } from './types'
export type { RemapBarrelDtsResult } from './remap-dts'
export { DEFAULT_EMIT_DIR, DEFAULT_MARKER, remapBarrelDts }

type Snapshot = {
  readonly opts: ResolvedOptions
  readonly entries: readonly BarrelEntry[]
  readonly watched: ReadonlySet<string>
  /** After `config()`, skip the redundant first `buildStart` scan. */
  readonly skipNextScan: boolean
}

export function autoBarrel(options: AutoBarrelOptions = {}): Plugin {
  let snap: Snapshot = {
    opts: resolveOptions(options),
    entries: [],
    watched: new Set(),
    skipNextScan: false,
  }

  return {
    name: 'vite-plugin-auto-barrel',
    enforce: 'pre',

    async config(cfg) {
      const opts = resolveOptions(options, typeof cfg.root === 'string' ? cfg.root : snap.opts.root)
      snap = { opts, ...(await discover(opts)), skipNextScan: true }

      if (snap.entries.length === 0) {
        console.warn(`[auto-barrel] no @${opts.marker} exports found`)
        return
      }

      const entry = Object.fromEntries(snap.entries.map((e) => [e.entryName, e.moduleId]))
      return {
        build: {
          lib: cfg.build?.lib != null ? { entry } : { entry, formats: ['es'] },
        },
      }
    },

    async buildStart() {
      if (snap.skipNextScan) {
        snap = { ...snap, skipNextScan: false }
      } else {
        snap = { ...snap, ...(await discover(snap.opts)), skipNextScan: false }
        if (snap.entries.length === 0) {
          this.warn(`[auto-barrel] no @${snap.opts.marker} exports found`)
        }
      }

      for (const id of snap.watched) this.addWatchFile(id)
    },
  }
}

async function discover(opts: ResolvedOptions): Promise<Pick<Snapshot, 'entries' | 'watched'>> {
  const found = await scanPublicExports(opts)
  const outDir = path.resolve(opts.root, opts.emitDir)
  const entries = groupEntries(found, outDir)
  writeEntries(entries, outDir)
  if (opts.verbose) logEntries(entries)
  return {
    entries,
    watched: new Set(found.map((item) => item.filePath)),
  }
}

function logEntries(entries: readonly BarrelEntry[]): void {
  for (const entry of entries) {
    const names = entry.exports.map((item) => item.name).join(', ')
    console.log(`[auto-barrel] ${entry.exportPath} -> ${entry.entryName}: ${names}`)
  }
}

export default autoBarrel
