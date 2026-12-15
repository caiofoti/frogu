// A folha: painel lateral no desktop e gaveta no celular, onde ficam formulários e detalhes.
export const folha = $state({ aberta: null });

/** Abre `componente` na folha; ele recebe `props` e fecha com `fecharFolha()`. */
export const abrirFolha = (titulo, componente, props = {}) => { folha.aberta = { titulo, componente, props }; };
export const fecharFolha = () => { folha.aberta = null; };
