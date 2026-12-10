/** Default directory for generated entry files. */
export const DEFAULT_EMIT_DIR = '.auto-barrel'

/** Default annotation tag (without `@`). Matches `@public` / `@public(client)`. */
export const DEFAULT_MARKER = 'public'

export interface AutoBarrelOptions {
  /** Globs to scan. Default: sources under `src/`. */
  include?: string | string[]
  /** Globs to skip. Default: declarations and tests. */
  exclude?: string | string[]
  /** Directory for generated entry files. Default: `DEFAULT_EMIT_DIR` */
  emitDir?: string
  /**
   * Annotation tag without `@` (a leading `@` is stripped).
   * Default: `DEFAULT_MARKER` -> `@public` / `@public(client)`.
   */
  marker?: string
  /** Log public exports. Default: `false` */
  verbose?: boolean
}

export type ExportKind = 'value' | 'type'

export interface PublicExport {
  readonly name: string
  readonly exportPath: string
  readonly filePath: string
  readonly kind: ExportKind
}

export interface BarrelEntry {
  readonly exportPath: string
  readonly entryName: string
  readonly moduleId: string
  readonly exports: readonly PublicExport[]
}
