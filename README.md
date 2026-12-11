# auto-barrel

Monorepo for [`vite-plugin-auto-barrel`](./packages/vite-plugin-auto-barrel): mark exports to publish, leave the rest private.

## Packages

| Package                                                         | Description                          |
| --------------------------------------------------------------- | ------------------------------------ |
| [`vite-plugin-auto-barrel`](./packages/vite-plugin-auto-barrel) | Vite plugin                          |
| [`@auto-barrel/demo-lib`](./packages/demo-lib)                  | Demo library                         |
| [`@auto-barrel/demo-app`](./packages/demo-app)                  | Consumer app (public vs private API) |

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

## Configure

```ts
import { autoBarrel } from 'vite-plugin-auto-barrel'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [autoBarrel()],
})
```

## Develop

```bash
vp install
vp check
vp test
vp run build
```

- Plugin: `vp pack`
- Demo lib: `vp build` / `vp run @auto-barrel/demo-lib#build`
- Demo app: `vp run @auto-barrel/demo-app#typecheck` / `vp run @auto-barrel/demo-app#start`

## Release plugin

Bump `packages/vite-plugin-auto-barrel` version, then either:

```bash
pnpm release:plugin
```

or push a `v*` tag (GitHub Actions publishes to npm with provenance; needs `NPM_TOKEN` secret).
