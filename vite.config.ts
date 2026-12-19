import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };

// IMPORTANT: base must match your GitHub repository name for GitHub Pages
// e.g. if your repo is https://github.com/USERNAME/office-escape
// then base should be '/office-escape/'
export default defineConfig({
  base: '/office-escape/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  server: {
    host: true,
    port: 5173
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
