import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const srcDirectory = fileURLToPath(new URL('./src', import.meta.url));
const serverOnlyMock = fileURLToPath(
  new URL('./tests/mocks/server-only.ts', import.meta.url)
);

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
  resolve: {
    alias: {
      '@': srcDirectory,
      'server-only': serverOnlyMock,
    },
  },
});
