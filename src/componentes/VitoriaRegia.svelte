<script>
  // Folha de vitória-régia: disco com um corte, nervuras e borda. O conteúdo fica no miolo, longe do corte.
  let { children } = $props();
  const centro = 50, rx = 49, ry = 47, corte = [13, -5];
  const ponto = graus => [centro + rx * Math.cos(graus * Math.PI / 180), centro + ry * Math.sin(graus * Math.PI / 180)];
  const [ax, ay] = ponto(corte[0]), [bx, by] = ponto(corte[1]);
  const forma = `M${centro} ${centro} L${ax} ${ay} A${rx} ${ry} 0 1 1 ${bx} ${by} Z`;
  // nervuras: de dentro para a borda, só fora do corte
  const nervuras = Array.from({ length: 22 }, (_, i) => corte[0] + 8 + i * ((360 - (corte[0] - corte[1]) - 16) / 21))
    .map(g => [ponto(g)[0], ponto(g)[1]]);
</script>

<div class="folha">
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <radialGradient id="vr-fundo" cx="38%" cy="32%" r="80%">
        <stop offset="0" style="stop-color: color-mix(in srgb, var(--folha) 78%, white)" />
        <stop offset=".55" style="stop-color: var(--folha)" />
        <stop offset="1" style="stop-color: var(--folha-escura)" />
      </radialGradient>
    </defs>
    <path d={forma} fill="url(#vr-fundo)" />
    {#each nervuras as [x, y]}<line x1={centro} y1={centro} x2={x} y2={y} class="nervura" />{/each}
    <path d={forma} class="borda" />
    <circle cx={centro} cy={centro} r="2.2" class="umbigo" />
  </svg>
  <div class="miolo">{@render children()}</div>
</div>

<style>
  .folha { position: relative; container-type: inline-size; aspect-ratio: 1.7; width: min(100%, 640px); filter: drop-shadow(0 22px 22px #0008); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .nervura { stroke: #0000001f; stroke-width: .35; stroke-linecap: round; vector-effect: non-scaling-stroke; stroke-width: 1px; }
  .borda { fill: none; stroke: #ffffff33; stroke-width: 1.5px; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
  .umbigo { fill: #00000030; }
  .miolo {
    position: absolute; inset: 14% 17% 14% 11%; display: grid; align-content: center; gap: .35rem; color: #f3ffe0; min-width: 0;
  }
  @media (max-width: 900px) {
    .folha { aspect-ratio: 1.15; width: 100%; }
    .miolo { inset: 14% 10% 14% 10%; text-align: center; justify-items: center; }
  }
</style>
