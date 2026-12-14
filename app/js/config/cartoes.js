// Catálogo de cartões. `id` é também o nome do logo em icons/marcas/<id>.jpg (opcional).
// Cores escuras o bastante para texto branco por cima.
const grupo = (nome, lista) => lista.map(([id, rotulo, cor, ...apelidos]) => ({ id, nome: rotulo, cor, grupo: nome, apelidos }));

// ainda sem logo: aparecem com a inicial na cor
export const SEM_LOGO = new Set(['will', 'ame']);

export const CARTOES = [
  ...grupo('Bancos', [
    ['nubank', 'Nubank', '#6f12b5'], ['banrisul', 'Banrisul', '#04367a'], ['itau-banco', 'Itaú', '#b85300'],
    ['bradesco', 'Bradesco', '#a80c34'], ['santander', 'Santander', '#b30000'], ['bb', 'Banco do Brasil', '#163a7d', 'bb', 'ourocard'],
    ['caixa', 'Caixa', '#00508f'], ['sicredi', 'Sicredi', '#2c6b17'], ['sicoob', 'Sicoob', '#00463f'],
    ['safra', 'Safra', '#1b2a4a'], ['btg', 'BTG Pactual', '#06284a'], ['bmg', 'BMG', '#b34700'], ['pan', 'Banco PAN', '#0b4a8f', 'pan'],
  ]),
  ...grupo('Digitais', [
    ['inter', 'Inter', '#b35400', 'banco inter'], ['c6', 'C6 Bank', '#1c1c1e', 'c6'], ['mercado-pago', 'Mercado Pago', '#0a6fc2'],
    ['picpay', 'PicPay', '#0b7a43'], ['neon', 'Neon', '#006a80'], ['will', 'Will Bank', '#5c5200', 'will'],
    ['pagbank', 'PagBank', '#1f6b2c', 'pagseguro'], ['next', 'Next', '#00663a'], ['ame', 'Ame', '#a1005a'],
    ['recarga', 'RecargaPay', '#0a5a52'], ['xp', 'XP', '#111111'],
  ]),
  ...grupo('Lojas', [
    ['renner', 'Renner', '#a50d12', 'cartao renner', 'meu cartao renner', 'realize'], ['riachuelo', 'Riachuelo', '#1a1a1a', 'midway'],
    ['cea', 'C&A', '#14306b', 'c&a pay'], ['marisa', 'Marisa', '#a3005c'], ['pernambucanas', 'Pernambucanas', '#00428c'],
    ['havan', 'Havan', '#0b2a6b'], ['lebes', 'Lebes', '#a3121a'], ['colombo', 'Colombo', '#8c1020'],
    ['quero-quero', 'Quero-Quero', '#0d5c2e', 'verdecard'], ['magalu', 'Magalu', '#005fb8', 'magazine luiza'],
    ['casas-bahia', 'Casas Bahia', '#0a3d8f'], ['americanas', 'Americanas', '#b00018'], ['amazon', 'Amazon', '#1f2a37'],
    ['shein', 'Shein', '#202020'], ['mercado-livre', 'Mercado Livre', '#2d3277'], ['dafiti', 'Dafiti', '#2b2b2b'],
    ['netshoes', 'Netshoes', '#4b1f78'], ['centauro', 'Centauro', '#a11116'], ['leroy', 'Leroy Merlin', '#3d6b00'],
    ['panvel', 'Panvel', '#003f87'],
  ]),
  ...grupo('Mercado e combustível', [
    ['carrefour', 'Carrefour', '#004e9f'], ['atacadao', 'Atacadão', '#a8500a'], ['assai', 'Assaí', '#a3141b', 'passai'],
    ['zaffari', 'Zaffari', '#006b3f', 'bourbon'], ['pao-de-acucar', 'Pão de Açúcar', '#00663d'], ['extra', 'Extra', '#a3000f'],
    ['ipiranga', 'Ipiranga', '#00479b'], ['shell', 'Shell Box', '#a11d17', 'shell'], ['petrobras', 'Petrobras', '#006b45'],
  ]),
];

export const semAcento = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Cartão cujo nome ou apelido é exatamente o texto (evita casar "Inter" dentro de "compra inter"). */
export const doCatalogo = texto => {
  const t = semAcento(texto);
  return CARTOES.find(c => semAcento(c.nome) === t || c.apelidos.includes(t));
};
