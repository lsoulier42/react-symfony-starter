import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// React Testing Library ne nettoie automatiquement le DOM qu'avec `globals: true` :
// on le fait explicitement pour garder les imports explicites dans les tests.
afterEach(() => {
  cleanup();
});
