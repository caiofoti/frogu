// Cofre: com senha ativa, o banco guardado no aparelho fica cifrado. A chave só existe na memória.
import { aleatorio, derivar, cifrar, decifrar, juntar, emBase64, deBase64, ITERACOES_PADRAO } from './cripto.js';

const MAGIA = new TextEncoder().encode('FRGC');
const PROVA = new TextEncoder().encode('frogu');
let chave = null;

const config = () => JSON.parse(localStorage.cofre ?? 'null');
export const ativo = () => !!config();
export const bloqueado = () => ativo() && !chave;
const cifrado = bytes => bytes?.length > 4 && MAGIA.every((b, i) => bytes[i] === b);

async function preparar(senha) {
  const sal = aleatorio(16);
  chave = await derivar(senha, sal);
  localStorage.cofre = JSON.stringify({ sal: emBase64(sal), it: ITERACOES_PADRAO, prova: emBase64(await cifrar(chave, PROVA)) });
}

export async function ativar(senha) { await preparar(senha); }

export async function destravar(senha) {
  const { sal, it, prova } = config();
  const tentativa = await derivar(senha, deBase64(sal), it);
  await decifrar(tentativa, deBase64(prova)); // falha com "Senha incorreta."
  chave = tentativa;
}

/** Confere a senha sem mexer no estado (para desativar ou trocar). */
export async function conferir(senha) {
  const { sal, it, prova } = config();
  await decifrar(await derivar(senha, deBase64(sal), it), deBase64(prova));
}

export function desativar() { chave = null; delete localStorage.cofre; }

export async function proteger(bytes) {
  return chave ? juntar(MAGIA, await cifrar(chave, bytes)) : bytes;
}

export async function revelar(bytes) {
  if (!cifrado(bytes)) return bytes;
  if (!chave) throw new Error('BLOQUEADO');
  return decifrar(chave, bytes.slice(MAGIA.length));
}
