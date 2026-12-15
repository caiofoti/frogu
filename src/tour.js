// Visita guiada da primeira vez; pode ser refeita em Ajustes.
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './estilos/tour.css';

const PASSOS = [
  ['[data-tour=hoje]', 'Hoje', 'Quanto você pode gastar por dia, o que vence e o que vai entrar.'],
  ['[data-tour=novo]', 'Cadastrar', 'Gasto, entrada, cartão, poupança, dívida ou meta. No computador, a tecla N abre um novo gasto.'],
  ['[data-tour=mes]', 'Mês', 'Entradas, contas e quanto sobra em cada mês.'],
  ['[data-tour=gastos]', 'Gastos', 'Suas compras por categoria, com limites.'],
  ['[data-tour=futuro]', 'Futuro', 'Os próximos meses, parcelas, metas e reserva.'],
  ['[data-tour=ajustes]', 'Ajustes', 'Cartões, poupança, senha, imposto de renda e levar os dados para outro aparelho.'],
];

export function iniciarTour() {
  const passos = PASSOS.filter(([alvo]) => document.querySelector(alvo)?.offsetParent)
    .map(([element, title, description]) => ({ element, popover: { title, description } }));
  driver({
    showProgress: true, allowClose: true, overlayOpacity: .7, stagePadding: 6, stageRadius: 14,
    nextBtnText: 'Próximo', prevBtnText: 'Voltar', doneBtnText: 'Pronto', progressText: '{{current}} de {{total}}',
    steps: passos, onDestroyed: () => { localStorage.tourVisto = '1'; },
  }).drive();
}
