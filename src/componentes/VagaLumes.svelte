<script>
  const pontos = Array.from({ length: 16 }, (_, i) => ({
    x: (i * 37 + 11) % 100, y: (i * 53 + 7) % 100, t: 6 + (i % 5) * 2.3, a: -(i * 1.7),
  }));
</script>

<div class="lumes" aria-hidden="true">
  {#each pontos as p}<i style="left:{p.x}%;top:{p.y}%;--t:{p.t}s;animation-delay:{p.a}s"></i>{/each}
</div>

<style>
  .lumes { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  i {
    position: absolute; width: 5px; height: 5px; border-radius: 50%;
    background: var(--lanterna); box-shadow: 0 0 10px 3px color-mix(in srgb, var(--lanterna) 70%, transparent);
    animation: voa var(--t) ease-in-out infinite, brilha 2.8s ease-in-out infinite; opacity: 0;
  }
  @keyframes voa { 0%, 100% { transform: translate(0, 0); } 33% { transform: translate(40px, -30px); } 66% { transform: translate(-30px, -55px); } }
  @keyframes brilha { 0%, 100% { opacity: 0; } 50% { opacity: .85; } }
  :global(:root[data-tema='claro']) i { opacity: 0 !important; animation: none; }
</style>
