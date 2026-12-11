import { defineConfig } from 'vite-plus'
import fmt from './oxfmt.config.ts'
import lint from './oxlint.config.ts'

export default defineConfig({
  defaultPackage: {
    pack: './packages/vite-plugin-auto-barrel',
    build: './packages/demo-lib',
  },
  staged: {
    '*': 'vp check --fix',
  },
  fmt,
  lint,
})
