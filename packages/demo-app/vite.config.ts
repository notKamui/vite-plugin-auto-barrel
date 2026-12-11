import { defineConfig } from 'vite-plus'

export default defineConfig({
  run: {
    tasks: {
      typecheck: {
        command: 'tsc --noEmit',
        // Need demo-lib barrels on disk before resolving package exports.
        dependsOn: [{ task: 'build', from: ['dependencies'] }],
      },
    },
  },
})
