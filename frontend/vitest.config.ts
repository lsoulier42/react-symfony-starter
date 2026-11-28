import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Configuration dédiée aux tests : le build applicatif reste dans vite.config.ts.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
});
