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
        // Seuil unique : statements, lignes et fonctions sont à 100 % sur tout le code
        // applicatif. Seules quelques branches JSX (fallbacks d'affichage : initiale de
        // l'avatar, nom absent, drapeau d'hydratation) restent non couvertes.
        // Toute ligne ajoutée sans test fait donc échouer la CI.
        global: { statements: 100, branches: 96, functions: 100, lines: 100 },
      },
    },
  },
});
