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
        'src/App.tsx': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/layouts/**': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/api/auth.ts': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/api/users.ts': { statements: 95, branches: 95, functions: 95, lines: 95 },
        'src/pages/admin/**': { statements: 90, branches: 90, functions: 90, lines: 90 },
        // Plancher global calé sur le niveau atteint (2026-11). Seul lib/navigate.ts
        // reste à 0 % (il déclencherait une vraie navigation jsdom) : il est mocké.
        global: { statements: 98, branches: 96, functions: 96, lines: 98 },
      },
    },
  },
});
