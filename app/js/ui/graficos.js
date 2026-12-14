// Invólucro do Chart.js: cores do tema, moeda nos rótulos e descarte entre telas.
import { brl } from './formato.js';

const ativos = [];
export function descartar() { ativos.splice(0).forEach(g => g.destroy()); }

/** Converte "var(--s1)" ou "--s1" na cor efetiva do tema atual. */
export function corCss(nome) {
  const sonda = document.body.appendChild(document.createElement('span'));
  sonda.style.color = nome.startsWith('var(') ? nome : `var(${nome})`;
  const cor = getComputedStyle(sonda).color;
  sonda.remove();
  return cor;
}

function montar(canvas, config) {
  Chart.defaults.font.family = 'Montserrat, "Segoe UI", sans-serif';
  Chart.defaults.color = corCss('--tinta2');
  ativos.push(new Chart(canvas, config));
}

const base = { responsive: true, maintainAspectRatio: false, animation: false };

export function colunasComLinha(canvas, { rotulos, series, linha, aoClicar }) {
  const tinta = corCss('--tinta'), grade = corCss('--linha'), painel = corCss('--painel');
  montar(canvas, {
    data: {
      labels: rotulos,
      datasets: [
        { type: 'line', label: linha.nome, data: linha.valores, borderColor: tinta, backgroundColor: tinta,
          borderWidth: 2, borderDash: [5, 3], pointRadius: 0, stepped: 'middle', stack: 'linha' },
        ...series.map(s => ({ type: 'bar', label: s.nome, data: s.valores, backgroundColor: corCss(s.cor),
          borderColor: painel, borderWidth: { top: 2 }, borderRadius: 3, maxBarThickness: 22, stack: 'contas' })),
      ],
    },
    options: { ...base,
      interaction: { mode: 'index', intersect: false },
      onClick: (_, pontos) => pontos[0] && aoClicar(pontos[0].index),
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: { stacked: true, beginAtZero: true, border: { display: false }, grid: { color: grade },
          ticks: { maxTicksLimit: 5, callback: v => (v / 100).toLocaleString('pt-BR') } },
      },
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true } },
        tooltip: { filter: i => i.raw > 0, callbacks: { label: i => ` ${i.dataset.label}: ${brl(i.raw)}` } },
      },
    },
  });
}

export function rosca(canvas, { rotulos, valores, cores }) {
  montar(canvas, {
    type: 'doughnut',
    data: { labels: rotulos, datasets: [{ data: valores, backgroundColor: cores.map(corCss), borderColor: corCss('--painel'), borderWidth: 2 }] },
    options: { ...base, cutout: '68%',
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: i => ` ${brl(i.raw)}` } } } },
  });
}
