// Lista dos arquivos públicos do app. Dados pessoais ficam sempre de fora.
const fs = require('node:fs');
const path = require('node:path');

module.exports = raiz => fs.readdirSync(raiz, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile())
  .map(e => path.relative(raiz, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
  .filter(p => p !== 'js/package.json' && !p.startsWith('dados/') && !/\.(sqlite|db)$/.test(p));
