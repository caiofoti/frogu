<script>
  // Campo de texto com rótulo. `valor` é ligado com bind:valor.
  let { rotulo, valor = $bindable(''), ...resto } = $props();
</script>

<label class="campo">
  <span class="rotulo">{rotulo}</span>
  <input bind:value={valor} {...resto} />
</label>

<style>
  .campo { display: grid; gap: .3rem; }
  input {
    font: inherit; font-weight: 600; color: var(--tinta); background: var(--fundo); border: 1.5px solid var(--borda);
    border-radius: 12px; padding: .65rem .8rem; width: 100%; transition: border-color .15s, box-shadow .15s;
  }
  input:focus { outline: none; border-color: var(--acento); box-shadow: 0 0 0 3px color-mix(in srgb, var(--acento) 25%, transparent); }
</style>
