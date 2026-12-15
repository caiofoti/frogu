// Gera dist/ sem os logos de terceiros, pronto para hospedagem estática ou para o APK.
import { spawnSync } from 'node:child_process';

const r = spawnSync('npx', ['vite', 'build'], { stdio: 'inherit', shell: true, env: { ...process.env, FROGU_PUBLICO: '1' } });
process.exit(r.status ?? 1);
