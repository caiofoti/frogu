// Gera dist/ com o app pronto para uma hospedagem estática com HTTPS.
const fs = require('node:fs');
const path = require('node:path');
const listar = require('./arquivos.js');

const origem = path.join(__dirname, 'app'), destino = path.join(__dirname, 'dist');
fs.rmSync(destino, { recursive: true, force: true });
// logos de terceiros são de uso local e não vão para a hospedagem
const arquivos = listar(origem).filter(p => !/^icons\/marcas\/.*\.(jpg|png)$/.test(p));
for (const p of arquivos) fs.cpSync(path.join(origem, p), path.join(destino, p));
fs.writeFileSync(path.join(destino, 'arquivos.json'), JSON.stringify(['./', ...arquivos.filter(p => p !== 'sw.js')]));
console.log(`dist/ pronto: ${arquivos.length} arquivos, sem dados pessoais.`);
