import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, root, 'API_PROXY_TARGET');
  const proxy = { '/api': API_PROXY_TARGET || 'http://127.0.0.1:4000' };
  return { root, plugins: [react(), tailwind()], server: { proxy }, preview: { proxy } };
});
