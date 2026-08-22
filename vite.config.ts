import { cloudflare } from '@cloudflare/vite-plugin';
import { sites } from '@openai/sites-vite-plugin';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    sites(),
    cloudflare({ viteEnvironment: { name: 'server' } }),
  ],
  server: {
    host: '0.0.0.0',
  },
  build: {
    target: 'es2022',
  },
});
