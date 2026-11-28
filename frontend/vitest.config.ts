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
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/vite-env.d.ts'],
      thresholds: {
        // Socle verrouillé : auth et client HTTP sont censés rester quasi complets.
        'src/auth/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/api/client.ts': { statements: 95, branches: 90, functions: 95, lines: 95 },
        // Plancher global : les pages et composants ne sont pas encore testés, il
        // empêche seulement de descendre sous le niveau atteint (couverture 2026-11).
        global: { statements: 15, branches: 15, functions: 14, lines: 15 },
      },
    },
  },
});
