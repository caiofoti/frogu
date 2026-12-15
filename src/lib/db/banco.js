// Persistência no IndexedDB, carga inicial e backup.
import { criarBanco } from './nucleo.js';
import { semear } from './semente.js';
import { aplicarPacote } from './pacote.js';
import { paraAbas, deAbas } from './planilha.js';
import { lerXlsx, escreverXlsx } from '../dominio/xlsx.js';
import { MIGRACOES } from './schema.js';
import { cobrirPeriodo, inserir } from './repositorio.js';
import { mesDeHoje, somarMeses } from '../dominio/meses.js';
import * as cofre from '../cofre.js';
import { desempacotar } from '../transferir.js';
import { ARMAZENAMENTO, DADOS_INICIAIS, HORIZONTE_PADRAO } from '../config/app.js';

let SQL, atual;

function idb(modo, fn) {
  const { nome, loja } = ARMAZENAMENTO;
  return new Promise((ok, falha) => {
    const open = indexedDB.open(nome, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(loja);
    open.onerror = () => falha(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction(loja, modo);
      const req = fn(tx.objectStore(loja));
      tx.oncomplete = () => { open.result.close(); ok(req.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); falha(tx.error); };
    };
  });
}

/** Grava bytes do banco (cifrados se houver senha) e lê de volta. */
const guardar = async (chave, bytes) => { const dado = await cofre.proteger(bytes); await idb('readwrite', s => s.put(dado, chave)); };
const ler = async chave => cofre.revelar(await idb('readonly', s => s.get(chave)));

export const banco = () => atual;
// quando uma janela grava, as outras recarregam para não sobrescrever com dados antigos
const janelas = globalThis.BroadcastChannel && new BroadcastChannel(ARMAZENAMENTO.nome);
if (janelas) janelas.onmessage = () => location.reload();

export async function salvar() {
  await guardar(ARMAZENAMENTO.chave, atual.exportar());
  janelas?.postMessage('gravou');
}

/** Executa uma escrita em transação e persiste. */
export async function gravar(fn) {
  atual.transacao(() => fn(atual));
  await salvar();
}

export async function abrir() {
  SQL ??= await initSqlJs({ locateFile: f => `vendor/${f}` });
  const salvo = await ler(ARMAZENAMENTO.chave);
  atual = criarBanco(SQL, salvo);
  // cópia de segurança antes de mudar o esquema
  const versao = atual.um('PRAGMA user_version').user_version;
  if (salvo && versao < MIGRACOES.length)
    await guardar(`${ARMAZENAMENTO.chave}-antes-v${versao}`, salvo);
  const mudou = atual.migrar();
  if (!salvo) {
    // sem carga inicial (clone novo, hospedagem) o servidor devolve a página: então começa vazio
    const inicial = await fetch(DADOS_INICIAIS).then(r => r.json()).catch(() => ({}));
    semear(atual, inicial);
  }
  const mes = mesDeHoje();
  let estendeu;
  atual.transacao(() => { estendeu = cobrirPeriodo(atual, mes, somarMeses(mes, HORIZONTE_PADRAO)); });
  if (mudou || estendeu || !salvo) await salvar();
}

/** Volta a um banco vazio, guardando antes uma cópia do atual. */
export async function apagarTudo() {
  await guardar(`${ARMAZENAMENTO.chave}-antes-de-apagar`, atual.exportar());
  // pacotes já aplicados continuam marcados, senão voltariam a preencher o banco vazio
  const aplicados = atual.query("SELECT chave, valor FROM config WHERE chave LIKE 'pacote:%'");
  atual = criarBanco(SQL);
  atual.migrar();
  semear(atual, {});
  atual.transacao(() => aplicados.forEach(c => inserir(atual, 'config', c)));
  await salvar();
}

export const exportar = () => atual.exportar();

/** Aceita .frogu (com ou sem senha) e .sqlite. O esquema é atualizado sozinho; uma cópia do banco atual fica guardada. */
export async function importar(bytes, senha = '') {
  const novo = criarBanco(SQL, await desempacotar(bytes, senha));
  novo.migrar();
  novo.query('SELECT * FROM v_mensal LIMIT 1'); // falha se não for um banco deste app
  await guardar(`${ARMAZENAMENTO.chave}-antes-de-importar`, atual.exportar());
  atual = novo;
  await salvar();
}

export const exportarPlanilha = () => escreverXlsx(paraAbas(atual));

/** Substitui os dados pelos da planilha. Só troca o banco se ela entrar inteira. */
export async function importarPlanilha(bytes) {
  const abas = await lerXlsx(bytes);
  const novo = criarBanco(SQL);
  novo.migrar();
  deAbas(novo, abas);
  await guardar(`${ARMAZENAMENTO.chave}-antes-da-planilha`, atual.exportar());
  atual = novo;
  const mes = mesDeHoje();
  atual.transacao(() => cobrirPeriodo(atual, mes, somarMeses(mes, HORIZONTE_PADRAO)));
  await salvar();
}

/** Aplica um pacote de dados, guardando antes uma cópia do banco. */
export async function importarPacote(pacote) {
  await guardar(`${ARMAZENAMENTO.chave}-antes-do-pacote`, atual.exportar());
  const resumo = aplicarPacote(atual, pacote);
  await salvar();
  return resumo;
}

/** Liga a senha: o banco e as cópias guardadas passam a ficar cifrados. */
export async function ativarSenha(senha) {
  await cofre.ativar(senha);
  await limparCopias();
  await salvar();
}

/** Desliga a senha: volta a guardar sem cifra. */
export async function desativarSenha(senha) {
  await cofre.conferir(senha);
  cofre.desativar();
  await limparCopias();
  await salvar();
}

const limparCopias = () => idb('readwrite', s => s.getAllKeys().onsuccess = e =>
  e.target.result.filter(k => k !== ARMAZENAMENTO.chave).forEach(k => s.delete(k)));
