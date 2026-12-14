// Ponto de entrada: monta a casca, registra as telas e abre o banco.
import { abrir } from './db/banco.js';
import { aplicarPendentes } from './db/entrada.js';
import { registrar, render } from './core/app.js';
import { montarCasca } from './core/casca.js';
import { ligarEventos } from './core/eventos.js';
import { comuns } from './core/acoes.js';
import { TELAS } from './features/index.js';
import { restaurarTema } from './ui/tema.js';
import { ligarDicas } from './ui/graficos.js';
import { substituirLogosAusentes } from './ui/avatar.js';
import { avisar } from './ui/aviso.js';
import { festejar } from './ui/mascote.js';
import { JANELA } from './config/app.js';

restaurarTema();
registrar(TELAS, comuns);
montarCasca(TELAS);
ligarEventos();
ligarDicas();
substituirLogosAusentes();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);

// janela compacta só na primeira vez: depois vale o tamanho que o usuário escolher
if (!localStorage.janela && matchMedia('(display-mode: standalone)').matches) {
  localStorage.janela = 'ajustada';
  resizeTo(JANELA.largura, JANELA.altura);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();

Promise.all([abrir(), document.fonts.load('14px Montserrat')]).then(async () => {
  render();
  try {
    const [r] = await aplicarPendentes();
    if (!r) return;
    render();
    avisar(`Dados atualizados: ${r.novos} novos, ${r.removidos} removidos, ${r.movimentos} movimentações`);
  } catch (e) { festejar('cabo'); avisar('Pacote de dados não aplicado: ' + e.message); }
}).catch(err => { document.querySelector('#main').textContent = 'Erro ao abrir o banco: ' + err.message; });
