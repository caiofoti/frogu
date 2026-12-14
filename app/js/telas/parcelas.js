import { recado } from '../ui/mascote.js';
import * as repo from '../db/repositorio.js';
import { parcelamento } from '../dominio/calculos.js';
import { deIndice, nomeMes } from '../dominio/meses.js';
import { brl, esc } from '../ui/formato.js';
import { avatar } from '../ui/marcas.js';
import { painel, destaque, trilho, botaoIcone } from '../ui/componentes.js';

export default {
  id: 'parcelas', extra: true, rotulo: 'Parcelas', titulo: 'Parcelamentos', icone: 'parcelas',
  render({ db, mes }) {
    const abertas = repo.lancamentos(db).filter(l => l.parc_total)
      .map(l => ({ ...l, ...parcelamento(l, mes) }))
      .filter(l => l.restantes > 0)
      .sort((a, b) => a.fim - b.fim);
    const total = abertas.reduce((t, l) => t + l.saldo, 0);

    const terminam = abertas.filter(l => deIndice(l.fim) === mes);
    return (terminam.length ? recado('corrente', `Acaba neste mês: ${terminam.map(l => esc(l.descricao)).join(', ')}.`)
      : recado('pulando', 'Uma parcela por vez, até a outra margem.')) + painel('', destaque(`Ainda a pagar a partir de ${nomeMes(mes)}`, total))
      + (abertas.length ? painel('Em aberto', `<div class="lista">${abertas.map(l => `<div class="bloco">
          <div><span>${avatar(l.descricao)}${esc(l.descricao)}</span><span><b>${brl(l.saldo)}</b>${botaoIcone('editar', l.id, 'editar', 'Editar')}</span></div>
          ${trilho(l.pagas / l.parc_total)}
          <small class="valor">${l.pagas}/${l.parc_total} · ${brl(l.valor)}/mês · até ${nomeMes(deIndice(l.fim))}</small>
        </div>`).join('')}</div>`) : painel('', '<p class="nota">Nenhum parcelamento em aberto.</p>'));
  },
};
