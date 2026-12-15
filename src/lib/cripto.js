// AES-GCM com chave derivada da senha (PBKDF2). Só WebCrypto: nada sai do aparelho.
const ITERACOES = 600_000;
const enc = new TextEncoder();

export const aleatorio = n => crypto.getRandomValues(new Uint8Array(n));

export async function derivar(senha, sal, iteracoes = ITERACOES) {
  const base = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: iteracoes, hash: 'SHA-256' }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** iv (12 bytes) + texto cifrado. */
export async function cifrar(chave, bytes) {
  const iv = aleatorio(12);
  const dados = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, bytes));
  return juntar(iv, dados);
}

export async function decifrar(chave, bytes) {
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, chave, bytes.slice(12)));
  } catch { throw new Error('Senha incorreta.'); }
}

export const juntar = (...partes) => {
  const saida = new Uint8Array(partes.reduce((t, p) => t + p.length, 0));
  let i = 0;
  for (const p of partes) { saida.set(p, i); i += p.length; }
  return saida;
};
export const emBase64 = bytes => btoa(String.fromCharCode(...bytes));
export const deBase64 = txt => Uint8Array.from(atob(txt), c => c.charCodeAt(0));
export const ITERACOES_PADRAO = ITERACOES;
