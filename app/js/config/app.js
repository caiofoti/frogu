// Constantes do aplicativo. Dados do usuário ficam no banco, nunca aqui.

// nomes mantidos do início do projeto: trocar apagaria os bancos já criados
export const ARMAZENAMENTO = { nome: 'financas', loja: 'arquivo', chave: 'db-v2' };
export const DADOS_INICIAIS = 'dados/inicial.json';
export const HORIZONTE_PADRAO = 12;          // meses criados num banco novo
export const MESES_DA_AGENDA = 2;            // quantos meses à frente a tela Hoje olha
export const DIAS_VISIVEIS_AGENDA = 45;
export const MESES_RESERVA = 3;               // tamanho sugerido da reserva
export const DIAS_ENTRE_BACKUPS = 30;
export const MINIMO_PARA_BACKUP = 5;          // lançamentos antes de começar a cobrar backup
export const DIAS_SALDO_VALIDO = 3;          // depois disso o app pede para conferir o saldo      // o restante aparece em "mostrar tudo"
export const JANELA = { largura: 520, altura: 780 };
export const CORES_SERIE = 4;                // cores validadas em css/tokens.css; além disso usa cinza
export const TIPOS_CONTA = { cartao: 'Cartão', outro: 'Outra', folha: 'Folha de pagamento' };
