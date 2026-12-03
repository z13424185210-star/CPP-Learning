import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: 'src/assets/public',
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: { assetsInlineLimit: 0 },
});
