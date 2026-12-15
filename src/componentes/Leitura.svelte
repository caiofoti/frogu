<script>
  // Para onde vai a renda comparada com a regra 50/30/20, mais as frases que explicam o mês.
  import { brl } from '../lib/formato.js';
  let { dados } = $props();
</script>

<section class="pedra bloco leitura">
  <h2><span>Leitura do mês</span><small>referência 50 · 30 · 20</small></h2>
  <div class="barras">
    {#each dados.partes as p}
      <div class="barra">
        <div class="topo"><span>{p.nome}</span><b class="valor">{brl(p.valor)}</b><small>{p.pct}% · ref. {p.refPct}%</small></div>
        <div class="trilho-ref" role="img" aria-label="{p.nome}: {p.pct}% da renda, referência {p.refPct}%">
          <i class="c-{p.id}" style="width:{Math.min(100, p.pct)}%"></i>
          <u style="left:{p.refPct}%"></u>
        </div>
      </div>
    {/each}
  </div>
  <ul class="frases">
    {#each dados.frases as f}<li class={f.tom}>{f.texto}</li>{/each}
  </ul>
</section>

<style>
  h2 small { font-weight: 600; color: var(--tinta2); font-size: .75rem; }
  .barras { display: grid; gap: .8rem; }
  .topo { display: flex; align-items: baseline; gap: .6rem; font-size: .9rem; }
  .topo span { font-weight: 700; flex: 1; }
  .topo small { color: var(--tinta2); font-size: .75rem; }
  .trilho-ref { position: relative; height: 12px; border-radius: 12px; background: var(--fundo); margin-top: .3rem; overflow: visible; }
  .trilho-ref i { display: block; height: 100%; border-radius: inherit; transition: width .8s var(--curva); }
  .trilho-ref u { position: absolute; top: -4px; bottom: -4px; width: 2px; background: var(--tinta); opacity: .55; border-radius: 2px; }
  .c-necessidades { background: #3f93ad; }
  .c-desejos { background: var(--lanterna); }
  .c-guardar { background: var(--acento); }
  .frases { list-style: none; margin: 0; padding: 0; display: grid; gap: .5rem; }
  .frases li { padding: .6rem .8rem; background: var(--fundo); border-radius: 4px 12px 12px 4px; border-left: 3px solid var(--borda); font-size: .9rem; }
  .frases .bom { border-left-color: var(--entra); }
  .frases .atencao { border-left-color: var(--lanterna); }
  .frases .alerta { border-left-color: var(--perigo); }
</style>
