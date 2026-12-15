// Leitura do mês: o que os números dizem, em poucas frases, com uma referência para comparar.
import * as repo from '../db/repositorio.js';
import { balanco, soma, semFolha, agrupar } from '../dominio/calculos.js';
import { somarMeses } from '../dominio/meses.js';
import { REFERENCIA, NECESSIDADES } from '../config/modelos.js';
import { MESES_RESERVA } from '../config/app.js';
import { brl } from '../formato.js';

const pct = (v, base) => (base > 0 ? Math.round(v / base * 100) : 0);

/** `null` quando não há entrada no mês: sem renda não há proporção a comparar. */
export function analise(db, mes) {
  const itens = repo.mensal(db, mes), b = balanco(itens, repo.receitas(db, mes));
  if (b.liquido <= 0) return null;
  const gastos = semFolha(itens);
  const necessidades = soma(gastos.filter(i => NECESSIDADES.includes(i.categoria)));
  const desejos = b.gastos - necessidades;
  const guardado = Math.max(0, b.sobra);
  const partes = [
    { id: 'necessidades', nome: 'Necessidades', valor: necessidades, ref: REFERENCIA.necessidades },
    { id: 'desejos', nome: 'Desejos', valor: desejos, ref: REFERENCIA.desejos },
    { id: 'guardar', nome: 'Guardado', valor: guardado, ref: REFERENCIA.guardar },
  ].map(p => ({ ...p, pct: pct(p.valor, b.liquido), refPct: Math.round(p.ref * 100) }));

  const frases = [];
  const taxa = pct(b.sobra, b.liquido);
  if (b.sobra < 0) frases.push({ tom: 'alerta', texto: `As contas passam da renda em ${brl(-b.sobra)}. Veja o que dá para adiar ou cortar.` });
  else if (taxa >= 20) frases.push({ tom: 'bom', texto: `Sobram ${taxa}% da renda, acima dos 20% que costumam ser recomendados.` });
  else frases.push({ tom: 'atencao', texto: `Sobram ${taxa}% da renda. A referência é guardar cerca de 20%.` });

  const fixos = soma(gastos.filter(i => i.tipo === 'Fixo')), parcelas = soma(gastos.filter(i => i.tipo === 'Parcelado'));
  if (pct(fixos + parcelas, b.liquido) > 60) frases.push({ tom: 'atencao', texto: `Contas fixas e parcelas levam ${pct(fixos + parcelas, b.liquido)}% da renda: sobra pouca margem para imprevistos.` });

  const antes = agrupar(semFolha(repo.mensal(db, somarMeses(mes, -1))), 'categoria'), agora = agrupar(gastos, 'categoria');
  const alta = Object.entries(agora).map(([c, v]) => ({ c, v, d: v - (antes[c] ?? 0), antes: antes[c] ?? 0 }))
    .filter(x => x.antes > 0 && x.d > 5000 && x.d / x.antes > .2).sort((a, z) => z.d - a.d)[0];
  if (alta) frases.push({ tom: 'atencao', texto: `${alta.c} subiu ${brl(alta.d)} em relação ao mês anterior (${brl(alta.antes)} → ${brl(alta.v)}).` });

  const guardadoTotal = soma(repo.reservas(db));
  if (guardadoTotal > 0 && b.gastos > 0) {
    const meses = guardadoTotal / b.gastos;
    frases.push({ tom: meses >= MESES_RESERVA ? 'bom' : 'atencao', texto: `O que você guardou cobre ${meses.toFixed(1).replace('.', ',')} mês de gastos (meta: ${MESES_RESERVA}).` });
  }
  return { partes, frases: frases.slice(0, 4) };
}

const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/** Padrões nos gastos do dia a dia: ritmo, dia da semana mais caro, categoria dominante e projeção do mês. */
export function leituraGastos(atual, anterior, diasDoMes) {
  if (!atual.total) return [];
  const frases = [];
  const semana = Array(7).fill(0), contagem = Array(7).fill(0);
  for (const { data, valor } of atual.serie) { const d = new Date(`${data}T12:00:00Z`).getUTCDay(); semana[d] += valor; contagem[d]++; }
  const medias = semana.map((v, i) => (contagem[i] ? v / contagem[i] : 0));
  const topo = medias.indexOf(Math.max(...medias));
  if (medias[topo] > 0 && medias[topo] > atual.porDia * 1.3)
    frases.push({ tom: 'atencao', texto: `${DIAS_SEMANA[topo][0].toUpperCase() + DIAS_SEMANA[topo].slice(1)} é o dia mais caro: média de ${brl(Math.round(medias[topo]))}, contra ${brl(atual.porDia)} nos outros.` });

  const [nome, valor] = atual.categorias[0] ?? [];
  if (nome && pct(valor, atual.total) >= 35) frases.push({ tom: 'neutro', texto: `${nome} concentra ${pct(valor, atual.total)}% do que você gastou no mês.` });

  if (atual.dias < diasDoMes) frases.push({ tom: 'neutro', texto: `No ritmo atual, o mês fecha em ${brl(atual.porDia * diasDoMes)} de gastos do dia a dia.` });

  if (anterior.total > 0) {
    const d = atual.porDia - anterior.porDia, p = pct(Math.abs(d), anterior.porDia);
    if (p >= 10) frases.push({ tom: d > 0 ? 'atencao' : 'bom', texto: `Você gasta ${p}% ${d > 0 ? 'mais' : 'menos'} por dia que no mês anterior.` });
  }
  if (atual.miudezas > atual.total * .25) frases.push({ tom: 'atencao', texto: `Compras de até R$ 20 somam ${brl(atual.miudezas)}, ${pct(atual.miudezas, atual.total)}% do total. Pequenas, mas pesam.` });
  return frases.slice(0, 4);
}
