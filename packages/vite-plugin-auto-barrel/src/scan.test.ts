import { describe, expect, it } from 'vite-plus/test'
import { extractPublicExports, normalizeMarker, normalizePath } from './scan'

describe('normalizePath', () => {
  it('keeps bare paths and strips ./', () => {
    expect(normalizePath()).toBe('.')
    expect(normalizePath('index')).toBe('.')
    expect(normalizePath('client')).toBe('client')
    expect(normalizePath('./client')).toBe('client')
  })
})

describe('normalizeMarker', () => {
  it('strips @ and falls back to public', () => {
    expect(normalizeMarker()).toBe('public')
    expect(normalizeMarker('@api')).toBe('api')
    expect(normalizeMarker('  ')).toBe('public')
  })
})

describe('extractPublicExports', () => {
  it('finds @public tags and ignores unmarked exports', () => {
    const source = `
/** @public */
export function add() {}

/** @public(client) */
export function createClient() {}

export function secretSauce() {}
`
    expect(extractPublicExports('/x.ts', source).map((e) => [e.name, e.exportPath])).toEqual([
      ['add', '.'],
      ['createClient', 'client'],
    ])
  })

  it('ignores @public in prose', () => {
    const source = `
/** nothing marked @public. */
export function logDebug() {}
`
    expect(extractPublicExports('/x.ts', source)).toEqual([])
  })

  it('supports line comments', () => {
    const source = `
// @public(server)
export function createServer() {}

/** @public */
export function root() {}
`
    const got = extractPublicExports('/x.ts', source)
      .map((e) => `${e.name}:${e.exportPath}`)
      .toSorted((a, b) => a.localeCompare(b))
    expect(got).toEqual(['createServer:server', 'root:.'])
  })

  it('does not leak markers from non-exported statements', () => {
    const source = `
/** @public */
function hidden() {}

export function leaked() {}
`
    expect(extractPublicExports('/x.ts', source)).toEqual([])
  })

  it('ignores @publicApi', () => {
    const source = `
/** @publicApi */
export function tool() {}
`
    expect(extractPublicExports('/x.ts', source)).toEqual([])
  })

  it('keeps type-only export specifiers', () => {
    const source = `
/** @public */
export { type Foo, bar } from './y'
`
    expect(
      extractPublicExports('/x.ts', source)
        .map((e) => `${e.name}:${e.kind}`)
        .toSorted((a, b) => a.localeCompare(b)),
    ).toEqual(['bar:value', 'Foo:type'])
  })

  it('supports a custom marker', () => {
    const source = `
/** @api */
export function root() {}

/** @api(client) */
export function createClient() {}

/** @public */
export function ignored() {}
`
    expect(extractPublicExports('/x.ts', source, 'api').map((e) => [e.name, e.exportPath])).toEqual(
      [
        ['root', '.'],
        ['createClient', 'client'],
      ],
    )
  })
})
