import dts from 'unplugin-dts/vite'
import { autoBarrel, DEFAULT_EMIT_DIR, remapBarrelDts } from 'vite-plugin-auto-barrel'
import { defineConfig, lazyPlugins } from 'vite-plus'

const emitDir = DEFAULT_EMIT_DIR

export default defineConfig({
  plugins: lazyPlugins(() => [
    autoBarrel({ emitDir, verbose: true }),
    dts({
      include: ['src/**/*.ts', `${emitDir}/**/*.ts`],
      exclude: ['src/internal/**'],
      beforeWriteFile: remapBarrelDts(emitDir),
    }),
  ]),
  run: {
    tasks: {
      build: {
        command: 'vp build',
        dependsOn: [{ task: 'build', from: ['devDependencies'] }],
      },
    },
  },
})
