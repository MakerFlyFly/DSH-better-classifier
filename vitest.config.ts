import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Client-only packages publish a Host no-op at their package root in DSH 0.3;
// their browser exports live at <package>/client. Point that subpath at the
// package's TypeScript source so tests exercise the same code the build bundles.
const clientSource = (name: string) =>
  fileURLToPath(new URL(`./node_modules/${name}/src/client/index.ts`, import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: '@deepseek-ai/dsh-client-ui-primitives/client', replacement: clientSource('@deepseek-ai/dsh-client-ui-primitives') },
      { find: '@deepseek-ai/dsh-client-ui-slots/client', replacement: clientSource('@deepseek-ai/dsh-client-ui-slots') },
      { find: '@deepseek-ai/dsh-client-ui-context-menu/client', replacement: clientSource('@deepseek-ai/dsh-client-ui-context-menu') },
    ],
  },
  test: { include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'], maxWorkers: 2 },
})