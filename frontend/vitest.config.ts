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
        // Modules verrouillés : testés de bout en bout, ils doivent le rester.
        'src/auth/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/api/client.ts': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'src/lib/utils.ts': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/pages/LoginPage.tsx': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'src/pages/ProfilePage.tsx': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'src/pages/RegisterPage.tsx': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/components/ui.tsx': { statements: 95, branches: 90, functions: 95, lines: 95 },
        'src/pages/admin/**': { statements: 90, branches: 90, functions: 90, lines: 90 },
        // Plancher global calé sur le niveau atteint (2026-11) : il monte à chaque
        // tranche de tests (layout, routes, services api) jusqu'à tout couvrir.
        global: { statements: 88, branches: 90, functions: 80, lines: 88 },
      },
    },
  },
});
