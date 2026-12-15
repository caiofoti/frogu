// O arquivo .frogu: o banco inteiro, pronto para ir de um aparelho a outro. Pode ter senha.
// Formato: "FROGU" + versão (1) + cifrado (0 ou 1) + [sal 16 + iv 12 + dados cifrados] ou o SQLite puro.
import { aleatorio, derivar, cifrar, decifrar, juntar } from './cripto.js';

const MAGIA = new TextEncoder().encode('FROGU');
const VERSAO = 1;

export const eArquivoFrogu = bytes => bytes.length > 7 && MAGIA.every((b, i) => bytes[i] === b);
export const pedeSenha = bytes => eArquivoFrogu(bytes) && bytes[6] === 1;

export async function empacotar(sqlite, senha = '') {
  if (!senha) return juntar(MAGIA, Uint8Array.of(VERSAO, 0), sqlite);
  const sal = aleatorio(16);
  return juntar(MAGIA, Uint8Array.of(VERSAO, 1), sal, await cifrar(await derivar(senha, sal), sqlite));
}

/** Devolve o SQLite de dentro do arquivo. Aceita também um .sqlite puro (backups antigos). */
export async function desempacotar(bytes, senha = '') {
  if (!eArquivoFrogu(bytes)) return bytes;
  if (bytes[5] > VERSAO) throw new Error('Arquivo criado por uma versão mais nova do Frogu.');
  if (bytes[6] === 0) return bytes.slice(7);
  if (!senha) throw new Error('Informe a senha do arquivo.');
  return decifrar(await derivar(senha, bytes.slice(7, 23)), bytes.slice(23));
}
