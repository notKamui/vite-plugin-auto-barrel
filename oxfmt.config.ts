import type { OxfmtConfig } from 'vite-plus/fmt'

export default {
  printWidth: 100,
  tabWidth: 2,
  useTabs: false,
  semi: false,
  singleQuote: true,
  arrowParens: 'always',
  bracketSpacing: true,
  endOfLine: 'lf',
  sortImports: { newlinesBetween: false },
  ignorePatterns: ['**/node_modules/**', '**/pnpm-lock.yaml', '**/dist/**', '**/.auto-barrel/**'],
} satisfies OxfmtConfig
