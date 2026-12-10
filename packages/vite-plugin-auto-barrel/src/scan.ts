import fs from 'node:fs'
import path from 'node:path'
import { parseSync, Visitor } from 'oxc-parser'
import { glob } from 'tinyglobby'
import {
  DEFAULT_EMIT_DIR,
  DEFAULT_MARKER,
  type AutoBarrelOptions,
  type ExportKind,
  type PublicExport,
} from './types'

const INCLUDE = ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'] as const
const EXCLUDE = [
  '**/*.d.ts',
  '**/*.{test,spec}.{ts,tsx,js,jsx,mts,cts,mjs,cjs}',
  '**/__tests__/**',
] as const

interface Comment {
  readonly type: string
  readonly value: string
  readonly start: number
  readonly end: number
}

interface ExportedName {
  readonly name: string
  readonly kind: ExportKind
}

interface NamedExport {
  readonly start: number
  readonly end: number
  readonly names: readonly ExportedName[]
}

export interface ResolvedOptions {
  readonly include: string | string[]
  readonly exclude: string | string[]
  readonly root: string
  readonly emitDir: string
  readonly marker: string
  readonly verbose: boolean
}

export function resolveOptions(
  options: AutoBarrelOptions = {},
  root = process.cwd(),
): ResolvedOptions {
  return {
    include: options.include ?? [...INCLUDE],
    exclude: options.exclude ?? [...EXCLUDE],
    root: path.resolve(root),
    emitDir: options.emitDir ?? DEFAULT_EMIT_DIR,
    marker: normalizeMarker(options.marker),
    verbose: options.verbose ?? false,
  }
}

export async function scanPublicExports(opts: ResolvedOptions): Promise<readonly PublicExport[]> {
  const files = await glob([opts.include].flat(), {
    cwd: opts.root,
    ignore: [opts.exclude].flat(),
    absolute: true,
    onlyFiles: true,
    expandDirectories: false,
  })

  return files
    .toSorted()
    .flatMap((file) => extractPublicExports(file, fs.readFileSync(file, 'utf8'), opts.marker))
}

export function extractPublicExports(
  filePath: string,
  code: string,
  marker = DEFAULT_MARKER,
): readonly PublicExport[] {
  const markerName = normalizeMarker(marker)
  const tag = markerTag(markerName)
  const parsed = parseSync(filePath, code) as {
    program: unknown
    comments?: readonly Comment[]
    errors?: readonly { message: string }[]
  }

  if ((parsed.errors ?? []).length > 0) {
    const detail = (parsed.errors ?? []).map((e) => e.message).join('; ')
    console.warn(`[auto-barrel] ${filePath}: parse warnings - ${detail}`)
  }

  const found = listNamedExports(parsed.program).flatMap((item) => {
    const paths = markerPaths(code, parsed.comments ?? [], item.start, tag, markerName)
    return paths.flatMap((exportPath) =>
      item.names.map(({ name, kind }) => ({ name, exportPath, filePath, kind })),
    )
  })

  return uniqueBy(found, (item) => `${item.exportPath}:${item.filePath}:${item.name}:${item.kind}`)
}

function listNamedExports(program: unknown): readonly NamedExport[] {
  const collected: NamedExport[] = []

  new Visitor({
    ExportNamedDeclaration(node) {
      const declaration = node as {
        start: number
        end: number
        specifiers?: readonly unknown[]
        declaration?: unknown
        exportKind?: string
      }
      const names = exportedNames(declaration)
      if (names.length === 0) return
      collected.push({ start: declaration.start, end: declaration.end, names })
    },
  }).visit(program as never)

  return collected.toSorted((a, b) => a.start - b.start)
}

function exportedNames(node: {
  specifiers?: readonly any[]
  declaration?: any
  exportKind?: string
}): readonly ExportedName[] {
  if (node.specifiers?.length) {
    return node.specifiers.flatMap((specifier) => {
      const name = specifier.exported?.name ?? specifier.exported?.value
      if (typeof name !== 'string') return []
      const kind: ExportKind =
        specifier.exportKind === 'type' || node.exportKind === 'type' ? 'type' : 'value'
      return [{ name, kind }]
    })
  }

  const decl = node.declaration
  if (!decl) return []

  const kind: ExportKind =
    node.exportKind === 'type' ||
    decl.type === 'TSInterfaceDeclaration' ||
    decl.type === 'TSTypeAliasDeclaration'
      ? 'type'
      : 'value'

  if (typeof decl.id?.name === 'string') return [{ name: decl.id.name as string, kind }]
  if (!Array.isArray(decl.declarations)) return []

  return (decl.declarations as readonly { id?: { name?: unknown } }[]).flatMap((item) =>
    typeof item.id?.name === 'string' ? [{ name: item.id.name, kind }] : [],
  )
}

/** Comments immediately above an export, with only whitespace between them. */
function markerPaths(
  code: string,
  comments: readonly Comment[],
  exportStart: number,
  tag: RegExp,
  markerName: string,
): readonly string[] {
  const leading = leadingComments(code, comments, exportStart)
  const paths = leading.flatMap((comment) => pathsInComment(comment.value, tag))

  return unique(
    paths.flatMap((exportPath) => {
      if (exportPath.includes('..')) {
        console.warn(`[auto-barrel] ignoring unsafe @${markerName} path '${exportPath}'`)
        return []
      }
      return [exportPath]
    }),
  )
}

function leadingComments(
  code: string,
  comments: readonly Comment[],
  exportStart: number,
): readonly Comment[] {
  const before = comments
    .filter((comment) => comment.end <= exportStart)
    .toSorted((a, b) => a.start - b.start)

  // Walk upward while only whitespace separates comments from the export.
  const leading: Comment[] = []
  let boundary = exportStart
  for (const comment of before.toReversed()) {
    if (code.slice(comment.end, boundary).trim().length > 0) break
    leading.push(comment)
    boundary = comment.start
  }
  return leading
}

function pathsInComment(value: string, tag: RegExp): readonly string[] {
  return [...value.matchAll(new RegExp(tag.source, 'g'))].map((match) =>
    normalizePath((match[1] ?? match[2] ?? '').trim()),
  )
}

/** Strip `@` and fall back to the default when empty. */
export function normalizeMarker(raw?: string): string {
  const value = (raw ?? DEFAULT_MARKER).trim().replace(/^@+/, '')
  return value || DEFAULT_MARKER
}

/** `@marker` or `@marker(client)` as a tag line inside a comment. */
export function markerTag(marker: string): RegExp {
  const name = escapeRegExp(normalizeMarker(marker))
  return new RegExp(
    `(?:^|\\n)\\s*\\*?\\s*@${name}(?:\\s*\\(\\s*(?:['"]([^'"]*)['"]|([\\w./-]+))?\\s*\\))?(?=\\s*(?:\\n|$))`,
    'g',
  )
}

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}

export function normalizePath(raw = ''): string {
  const value = raw.trim()
  if (!value || value === '.' || value === './' || value === 'index') return '.'
  return value.replace(/^\.\//, '').replace(/^\//, '').replace(/\/+$/, '') || '.'
}

export function entryName(exportPath: string): string {
  return exportPath === '.' ? 'index' : exportPath
}

function unique<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)]
}

function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string): readonly T[] {
  return [...new Map(items.map((item) => [keyOf(item), item] as const)).values()]
}
