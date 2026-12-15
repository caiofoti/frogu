// Lê e grava o mínimo do formato .xlsx (um ZIP de XMLs), sem dependências.
// Uma aba é { nome, linhas }, em que a primeira linha é o cabeçalho e cada célula é texto, número ou null.

const enc = new TextEncoder(), dec = new TextDecoder();

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc32 = b => (b.reduce((c, x) => CRC[(c ^ x) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

/** ZIP sem compressão: os arquivos são pequenos e o formato aceita. */
function zipar(arquivos) {
  const partes = [], indice = [];
  let posicao = 0;
  const bloco = (tamanho, campos) => {
    const v = new DataView(new ArrayBuffer(tamanho));
    for (const [onde, bytes, valor] of campos) bytes === 4 ? v.setUint32(onde, valor, true) : v.setUint16(onde, valor, true);
    return new Uint8Array(v.buffer);
  };
  for (const [nome, texto] of arquivos) {
    const n = enc.encode(nome), dados = enc.encode(texto), crc = crc32(dados);
    const comum = base => [[base, 2, 20], [base + 2, 2, 0x800], [base + 8, 2, 33], [base + 10, 4, crc],
      [base + 14, 4, dados.length], [base + 18, 4, dados.length], [base + 22, 2, n.length]];
    partes.push(bloco(30, [[0, 4, 0x04034b50], ...comum(4)]), n, dados);
    indice.push(bloco(46, [[0, 4, 0x02014b50], [4, 2, 20], ...comum(6), [42, 4, posicao]]), n);
    posicao += 30 + n.length + dados.length;
  }
  const tamanhoIndice = indice.reduce((t, p) => t + p.length, 0);
  const fim = bloco(22, [[0, 4, 0x06054b50], [8, 2, arquivos.length], [10, 2, arquivos.length], [12, 4, tamanhoIndice], [16, 4, posicao]]);
  const tudo = [...partes, ...indice, fim];
  const saida = new Uint8Array(tudo.reduce((t, p) => t + p.length, 0));
  tudo.reduce((onde, p) => (saida.set(p, onde), onde + p.length), 0);
  return saida;
}

async function deszipar(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let fim = bytes.length - 22;
  while (fim >= 0 && v.getUint32(fim, true) !== 0x06054b50) fim--;
  if (fim < 0) throw new Error('Arquivo não é uma planilha .xlsx.');
  const arquivos = {};
  let p = v.getUint32(fim + 16, true);
  for (let i = v.getUint16(fim + 10, true); i > 0; i--) {
    const metodo = v.getUint16(p + 10, true), tamanho = v.getUint32(p + 20, true), nomeTam = v.getUint16(p + 28, true);
    const local = v.getUint32(p + 42, true);
    const nome = dec.decode(bytes.subarray(p + 46, p + 46 + nomeTam));
    const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    let dados = bytes.subarray(inicio, inicio + tamanho);
    if (metodo === 8) dados = new Uint8Array(await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    arquivos[nome] = dec.decode(dados);
    p += 46 + nomeTam + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return arquivos;
}

const escapar = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const desescapar = t => t.replace(/&(#x?[0-9a-f]+|\w+);/gi, (tudo, e) => e[0] === '#'
  ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
  : ENTIDADES[e] ?? tudo);

const coluna = i => (i >= 26 ? coluna(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
const indiceColuna = ref => [...ref.match(/^[A-Z]+/)[0]].reduce((t, c) => t * 26 + c.charCodeAt(0) - 64, 0) - 1;

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = 'http://schemas.openxmlformats.org';

// estilo 1: cabeçalho em negrito; estilo 2: número com duas casas
const ESTILOS = `${XML}<styleSheet xmlns="${NS}/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="3"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="4" applyNumberFormat="1"/></cellXfs>
</styleSheet>`;

/** abas: [{ nome, linhas, decimais?: [índices de coluna], larguras?: [] }] → bytes do .xlsx */
export function escreverXlsx(abas) {
  const celula = (v, l, c, decimal) => {
    if (v === null || v === undefined || v === '') return '';
    const ref = `r="${coluna(c)}${l + 1}"`;
    if (typeof v === 'number') return `<c ${ref}${decimal ? ' s="2"' : ''}><v>${v}</v></c>`;
    return `<c ${ref} t="inlineStr"${l === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${escapar(v)}</t></is></c>`;
  };
  const folha = ({ linhas, decimais = [], larguras = [] }) => {
    const cols = (linhas[0] ?? []).map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${larguras[i] ?? 18}" customWidth="1"/>`).join('');
    const dados = linhas.map((linha, l) => `<row r="${l + 1}">${linha.map((v, c) => celula(v, l, c, decimais.includes(c))).join('')}</row>`).join('');
    return `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews>
<cols>${cols}</cols><sheetData>${dados}</sheetData></worksheet>`;
  };
  const tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zipar([
    ['[Content_Types].xml', `${XML}<Types xmlns="${NS}/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="${tipo}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipo}.styles+xml"/>
${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${tipo}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${XML}<Relationships xmlns="${NS}/package/2006/relationships">
<Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${XML}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>
${abas.map((a, i) => `<sheet name="${escapar(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${NS}/package/2006/relationships">
${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}
<Relationship Id="rId${abas.length + 1}" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', ESTILOS],
    ...abas.map((a, i) => [`xl/worksheets/sheet${i + 1}.xml`, folha(a)]),
  ]);
}

const textos = xml => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => desescapar(m[1])).join('');

/** bytes do .xlsx (também salvo pelo Excel ou pelo Google Planilhas) → [{ nome, linhas }] */
export async function lerXlsx(bytes) {
  const arq = await deszipar(bytes);
  if (!arq['xl/workbook.xml']) throw new Error('Arquivo não é uma planilha .xlsx.');
  const atributo = (tag, nome) => tag.match(new RegExp(`\\s${nome}="([^"]*)"`))?.[1];
  const alvos = Object.fromEntries([...(arq['xl/_rels/workbook.xml.rels'] ?? '').matchAll(/<Relationship\s[^>]*>/g)]
    .map(([t]) => [atributo(t, 'Id'), atributo(t, 'Target').replace(/^\/?(xl\/)?/, 'xl/')]));
  const comuns = [...(arq['xl/sharedStrings.xml'] ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textos(m[1]));

  return [...arq['xl/workbook.xml'].matchAll(/<sheet\s[^>]*>/g)].map(([tag]) => {
    const linhas = [];
    for (const [, atributos, corpo = ''] of (arq[alvos[atributo(tag, 'r:id')]] ?? '').matchAll(/<c(\s[^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = atributo(atributos, 'r'), tipo = atributo(atributos, 't');
      const cru = corpo.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const valor = tipo === 'inlineStr' ? textos(corpo)
        : cru === undefined ? null
        : tipo === 's' ? comuns[Number(cru)]
        : tipo === 'str' || tipo === 'e' ? desescapar(cru)
        : Number(cru);
      (linhas[Number(ref.match(/\d+$/)[0]) - 1] ??= [])[indiceColuna(ref)] = valor;
    }
    return { nome: desescapar(atributo(tag, 'name')), linhas: Array.from(linhas, l => Array.from(l ?? [], v => v ?? null)) };
  });
}
