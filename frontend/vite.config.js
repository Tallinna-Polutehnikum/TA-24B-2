import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

if (!process.env.VITE_API_PORT) {
  try {
    const apiPort = readFileSync('../.bc-runtime/api-port', 'utf8').trim();
    if (!/^\d+$/.test(apiPort)) throw new Error('Invalid API port in .bc-runtime/api-port.');
    process.env.VITE_API_PORT = apiPort;
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error;
  }
}

export default defineConfig({ plugins: [vue()], server: { port: 5173 } });
