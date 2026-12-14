/** Salva um arquivo; no celular abre o "compartilhar". */
export function baixar(conteudo, nome, tipo) {
  const arquivo = new File([conteudo], nome, { type: tipo });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] }))
    return navigator.share({ files: [arquivo] }).catch(() => {});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(arquivo);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
