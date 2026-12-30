import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  base: './', // works on any GitHub Pages sub-path
  plugins: [preact()],
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts?(x)'] },
});
