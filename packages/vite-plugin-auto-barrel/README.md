# vite-plugin-auto-barrel

Publish only the exports you mark. Unmarked exports stay private to the package.

The plugin scans sources, writes entry files under `.auto-barrel/` (configurable), and sets `build.lib.entry` for you.

## Install

```bash
vp add -D vite-plugin-auto-barrel
# or: pnpm add -D vite-plugin-auto-barrel
```

## Publish (maintainers)

From the monorepo root, after bumping `packages/vite-plugin-auto-barrel/package.json` version:

```bash
vp run vite-plugin-auto-barrel#build
# local:
pnpm --filter vite-plugin-auto-barrel publish --access public
# or tag release (CI):
git tag v0.1.0 && git push origin v0.1.0
```

## Annotate

```ts
/** @public */
export function add(a: number, b: number) {}

/** @public(client) */
export function createClient() {}

// @public(server)
export function createServer(port: number) {}

export function secretSauce() {}
```

- `@public` -> default entry (`index`)
- `@public(client)` -> `client` entry
- A symbol can appear on several entries (`@public` + `@public(client)`)

## Configure

```ts
import { autoBarrel } from 'vite-plugin-auto-barrel'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [autoBarrel()],
})
```

Custom tag (default is `public` -> `@public`):

```ts
autoBarrel({ marker: 'api' }) // matches @api / @api(client)
```

## Types with unplugin-dts

Use `remapBarrelDts()` so entry `.d.ts` land next to the JS (not under `dist/.auto-barrel/`):

```ts
import dts from 'unplugin-dts/vite'
import { autoBarrel, remapBarrelDts } from 'vite-plugin-auto-barrel'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [
    autoBarrel(),
    dts({
      include: ['src/**/*.ts', '.auto-barrel/**/*.ts'],
      beforeWriteFile: remapBarrelDts(),
    }),
  ],
})
```

```json
{
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./client": {
      "types": "./dist/client.d.ts",
      "default": "./dist/client.js"
    }
  }
}
```

Pass the same `emitDir` if you customized it: `remapBarrelDts('generated/barrels')`.

## Options

| Option    | Default                 | Description                                      |
| --------- | ----------------------- | ------------------------------------------------ |
| `include` | `src/**/*.{ts,tsx,...}` | Files to scan                                    |
| `exclude` | dts + tests             | Files to skip                                    |
| `emitDir` | `DEFAULT_EMIT_DIR`      | Where entry files are written (`'.auto-barrel'`) |
| `marker`  | `DEFAULT_MARKER`        | Tag without `@` (`'public'` -> `@public`)        |
| `verbose` | `false`                 | Log public exports                               |
