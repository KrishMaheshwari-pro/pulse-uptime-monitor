import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Separate from vite.config.js so a production `vite build` never depends on
// the test tooling. Vitest picks this file up automatically.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom', // gives component tests a DOM to render into
    globals: true,
    setupFiles: './src/test/setup.js',
  },
});
