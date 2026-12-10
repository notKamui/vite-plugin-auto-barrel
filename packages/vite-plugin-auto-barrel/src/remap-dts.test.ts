import { describe, expect, it } from 'vite-plus/test'
import { liftRelative, remapBarrelDts } from './remap-dts'

describe('liftRelative', () => {
  it('drops one .. when depth is 1', () => {
    expect(liftRelative('../src/client', 1)).toBe('./src/client')
    expect(liftRelative('../../.auto-barrel/index.ts', 1)).toBe('../.auto-barrel/index.ts')
  })

  it('drops nested emitDir depth', () => {
    expect(liftRelative('../../src/client', 2)).toBe('./src/client')
    expect(liftRelative('../../../.auto-barrel/x.ts', 2)).toBe('../.auto-barrel/x.ts')
  })

  it('leaves non-relative and shallow paths alone', () => {
    expect(liftRelative('vite', 1)).toBe('vite')
    expect(liftRelative('./local', 1)).toBe('./local')
    expect(liftRelative('../src', 2)).toBe('../src')
  })
})

describe('remapBarrelDts', () => {
  it('lifts emitDir dts and rewrites imports', () => {
    const remap = remapBarrelDts()
    expect(
      remap(
        '/pkg/dist/.auto-barrel/index.d.ts',
        `export { add } from '../src/math';\n//# sourceMappingURL=index.d.ts.map\n`,
      ),
    ).toEqual({
      filePath: '/pkg/dist/index.d.ts',
      content: `export { add } from './src/math';\n//# sourceMappingURL=index.d.ts.map\n`,
    })
  })

  it('rewrites declaration map sources', () => {
    const remap = remapBarrelDts()
    expect(
      remap(
        '/pkg/dist/.auto-barrel/index.d.ts.map',
        JSON.stringify({ sources: ['../../.auto-barrel/index.ts'] }),
      ),
    ).toEqual({
      filePath: '/pkg/dist/index.d.ts.map',
      content: JSON.stringify({ sources: ['../.auto-barrel/index.ts'] }),
    })
  })

  it('ignores non-emitDir files', () => {
    const remap = remapBarrelDts()
    expect(remap('/pkg/dist/src/math.d.ts', `export declare function add(): number;\n`)).toBe(
      undefined,
    )
  })

  it('supports custom emitDir', () => {
    const remap = remapBarrelDts('generated/barrels')
    expect(
      remap('/pkg/dist/generated/barrels/client.d.ts', `export { x } from '../../src/client';\n`),
    ).toEqual({
      filePath: '/pkg/dist/client.d.ts',
      content: `export { x } from './src/client';\n`,
    })
  })
})
