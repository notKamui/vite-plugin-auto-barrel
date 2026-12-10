import fs from 'node:fs'
import path from 'node:path'
import { entryName } from './scan'
import type { BarrelEntry, ExportKind, PublicExport } from './types'

export function groupEntries(
  exports: readonly PublicExport[],
  outDir: string,
): readonly BarrelEntry[] {
  return sortedGroups(exports, (item) => item.exportPath).map(([exportPath, items]) => {
    const name = entryName(exportPath)
    return {
      exportPath,
      entryName: name,
      moduleId: path.join(outDir, `${name}.ts`),
      exports: items.toSorted((a, b) => a.name.localeCompare(b.name)),
    }
  })
}

export function renderEntry(entry: BarrelEntry): string {
  const body = sortedGroups(entry.exports, (item) => item.filePath).flatMap(([file, items]) => [
    ...reexportLines(importPath(entry.moduleId, file), items),
    '',
  ])

  return `${[`/** auto-barrel entry: ${entry.exportPath} */`, '', ...body].join('\n').trimEnd()}\n`
}

export function writeEntries(entries: readonly BarrelEntry[], outDir: string): void {
  fs.mkdirSync(outDir, { recursive: true })

  const wantedFiles = new Set(entries.map((entry) => entry.moduleId))
  for (const entry of entries) writeIfChanged(entry.moduleId, renderEntry(entry))
  removeStaleBarrelFiles(outDir, wantedFiles)
}

/** Skip the write when content is unchanged (avoids pointless mtime / HMR churn). */
function writeIfChanged(filePath: string, content: string): void {
  const current = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null
  if (current === content) return
  fs.writeFileSync(filePath, content)
}

/** Drop old entry `.ts` files that no longer match a public export path. */
function removeStaleBarrelFiles(outDir: string, wantedFiles: ReadonlySet<string>): void {
  for (const name of fs.readdirSync(outDir)) {
    if (!name.endsWith('.ts')) continue
    const filePath = path.join(outDir, name)
    if (!wantedFiles.has(filePath)) fs.unlinkSync(filePath)
  }
}

function sortedGroups<T>(
  items: readonly T[],
  keyOf: (item: T) => string,
): readonly (readonly [string, readonly T[]])[] {
  const groups = items.reduce((map, item) => {
    const key = keyOf(item)
    return map.set(key, [...(map.get(key) ?? []), item])
  }, new Map<string, readonly T[]>())

  return [...groups.entries()].toSorted(([a], [b]) => a.localeCompare(b))
}

type ReexportKind = ExportKind | 'both'

function reexportLines(from: string, items: readonly PublicExport[]): readonly string[] {
  const kinds = items.reduce((map, item) => {
    const prev = map.get(item.name)
    return map.set(item.name, prev == null ? item.kind : mergeKind(prev, item.kind))
  }, new Map<string, ReexportKind>())

  const names = [...kinds.entries()].toSorted(([a], [b]) => a.localeCompare(b))
  const both = names.filter(([, kind]) => kind === 'both').map(([name]) => name)
  const values = names.filter(([, kind]) => kind === 'value').map(([name]) => name)
  const types = names.filter(([, kind]) => kind === 'type').map(([name]) => name)

  return [
    both.length > 0
      ? `export { type ${both.join(', ')}, ${both.join(', ')} } from '${from}'`
      : null,
    values.length > 0 ? `export { ${values.join(', ')} } from '${from}'` : null,
    types.length > 0 ? `export type { ${types.join(', ')} } from '${from}'` : null,
  ].filter((line): line is string => line != null)
}

function mergeKind(left: ReexportKind, right: ExportKind): ReexportKind {
  return left === right ? left : 'both'
}

function importPath(fromFile: string, toFile: string): string {
  const rel = path.relative(path.dirname(fromFile), toFile).split(path.sep).join('/')
  const withDot = rel.startsWith('.') ? rel : `./${rel}`
  return withDot.replace(/\.(tsx?|mts|cts|jsx?|mjs|cjs)$/i, '')
}
