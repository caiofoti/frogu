<script>
  let { cena = 'vazio', texto } = $props();
</script>

<div class="vazio"><img src="/icons/mascote/{cena}.webp" alt="" /><p>{texto}</p></div>

<style>
  .vazio { display: grid; justify-items: center; gap: .5rem; padding: 1.5rem 1rem; text-align: center; color: var(--tinta2); }
  img { width: 110px; animation: flutua 4s ease-in-out infinite; }
  @keyframes flutua { 50% { transform: translateY(-6px) rotate(1.5deg); } }
</style>
