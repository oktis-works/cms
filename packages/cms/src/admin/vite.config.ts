import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import { resolve } from 'path';

export default defineConfig({
  plugins: [solidPlugin()],
  root: '.',
  // The single-process server mounts the SPA at /admin/ (see
  // server/http/static-files.ts). Keeping the base here makes the generated
  // index.html reference /admin/assets/* instead of /assets/*.
  base: '/admin/',
  build: {
    outDir: '../../dist/admin',
    emptyOutDir: true,
    minify: 'esbuild',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@/plugins': resolve(__dirname, '../../../../plugins/*/admin'),
      '@': resolve(__dirname, 'src'),
      '@oktis-works/ui': resolve(__dirname, 'ui'),
    },
  },
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});