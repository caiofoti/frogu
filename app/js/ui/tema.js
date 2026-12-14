// Paleta e modo claro/escuro, lembrados no aparelho.
import { PALETA_PADRAO } from '../config/paletas.js';

export const paletaAtual = () => localStorage.paleta || PALETA_PADRAO;

export function aplicarPaleta(id = paletaAtual()) {
  localStorage.paleta = document.documentElement.dataset.paleta = id;
  // a barra do sistema acompanha o fundo
  const fundo = getComputedStyle(document.body).backgroundColor;
  for (const meta of document.querySelectorAll('meta[name=theme-color]')) meta.content = fundo;
}

export function restaurarTema() {
  if (localStorage.tema) document.documentElement.dataset.tema = localStorage.tema;
  aplicarPaleta();
}

export function alternarTema() {
  const escuro = document.documentElement.dataset.tema
    ? document.documentElement.dataset.tema === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  localStorage.tema = document.documentElement.dataset.tema = escuro ? 'light' : 'dark';
  aplicarPaleta();
}
