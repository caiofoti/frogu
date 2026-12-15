import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { privado, offline } from './ferramentas/plugins.js';

export default defineConfig({
  plugins: [
    // as folhas são recriadas a cada abertura (`{#key}`): ler os props só no início é intencional
    svelte({ onwarn: (aviso, padrao) => { if (aviso.code !== 'state_referenced_locally') padrao(aviso); } }),
    privado(), offline(),
  ],
  // dados pessoais só saem pelo plugin `privado`, nunca como arquivo estático
  server: { host: '127.0.0.1', port: 4780, strictPort: true, cors: false, fs: { deny: ['**/dados/**', '**/dados-privados/**', '.env*', '*.{crt,pem}', '**/.git/**'] } },
  preview: { host: '127.0.0.1', port: 4780, strictPort: true, cors: false },
});
