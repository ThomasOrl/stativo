import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '@': fileURLToPath(new URL('./frontend/src', import.meta.url)),
    },
  },
  test: { include: ['**/src/**/*.test.ts'], exclude: ['**/node_modules/**'] },
});
