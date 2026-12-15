const test = require('node:test');
const assert = require('node:assert');

test('arquivo .frogu: round-trip sem senha, com senha e senha errada', async () => {
  const { empacotar, desempacotar, pedeSenha, eArquivoFrogu } = await import('../src/lib/transferir.js');
  const sqlite = Uint8Array.from([83, 81, 76, 105, 116, 101, 1, 2, 3, 4]);

  const aberto = await empacotar(sqlite);
  assert.ok(eArquivoFrogu(aberto));
  assert.strictEqual(pedeSenha(aberto), false);
  assert.deepStrictEqual(await desempacotar(aberto), sqlite);

  const fechado = await empacotar(sqlite, 'segredo');
  assert.strictEqual(pedeSenha(fechado), true);
  assert.deepStrictEqual(await desempacotar(fechado, 'segredo'), sqlite);
  await assert.rejects(desempacotar(fechado, 'errada'), /Senha incorreta/);
  await assert.rejects(desempacotar(fechado), /senha/i);

  assert.deepStrictEqual(await desempacotar(sqlite), sqlite, 'sqlite puro passa direto');
});

test('cofre: protege o banco guardado, destrava com a senha certa e recusa a errada', async () => {
  const mem = {};
  globalThis.localStorage = new Proxy(mem, { deleteProperty: (o, k) => delete o[k] });
  const cofre = await import('../src/lib/cofre.js');
  const bytes = Uint8Array.from([1, 2, 3, 4, 5]);

  assert.strictEqual(cofre.ativo(), false);
  assert.deepStrictEqual(await cofre.proteger(bytes), bytes, 'sem senha passa direto');

  await cofre.ativar('senha-forte-1');
  const guardado = await cofre.proteger(bytes);
  assert.notDeepStrictEqual(guardado, bytes);
  assert.deepStrictEqual(await cofre.revelar(guardado), bytes);

  // outra sessão: a chave só existia na memória
  await cofre.conferir('senha-forte-1');
  await assert.rejects(cofre.conferir('outra'), /Senha incorreta/);

  cofre.desativar();
  assert.strictEqual(cofre.ativo(), false);
  await assert.rejects(cofre.revelar(guardado), /BLOQUEADO/);
});
