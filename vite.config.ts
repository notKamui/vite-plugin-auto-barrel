import { defineConfig } from 'vite-plus'
import fmt from './oxfmt.config.ts'
import lint from './oxlint.config.ts'

export default defineConfig({
  // Root has no app - point built-ins at the packages they should run.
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
