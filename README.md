# Frogu

PWA desktop: SQLite (sql.js) + JavaScript puro. Dados ficam no navegador (IndexedDB).

## Abrir
Duplo clique no atalho **Frogu** da área de trabalho (ou em `abrir.cmd`). No Edge: menu `...` > Aplicativos > Instalar este site como um aplicativo.
Depois de instalado, funciona offline, sem o servidor.

## Estrutura
| Pasta | Conteúdo |
|---|---|
| `app/js/db/` | esquema, núcleo SQLite, persistência, SQL (`repositorio.js`) |
| `app/js/dominio/` | regras puras: meses, balanço, limite, parcelas |
| `app/js/ui/` | componentes, editor, gráficos (Chart.js), ícones (Lucide) |
| `app/js/telas/` | uma tela por arquivo, registradas em `index.js` |
| `app/css/` | tokens, layout, componentes |
| `app/icons/mascote/` | ilustrações do sapo (recorte: `ferramentas/recortar.py`, usa Pillow) |
| `app/icons/marcas/` | logos de bancos e lojas (catálogo em `js/ui/marcas.js`) |
| `app/dados/` | seus dados iniciais (privado, ignorado pelo git) |

Tela nova: crie o arquivo em `telas/` e adicione em `telas/index.js`.
Mudança de tabela: novo item no fim de `MIGRACOES` em `db/schema.js`.

## Uso
- Mês = mês do **pagamento**.
- `N` novo lançamento, `←` `→` mudam o mês, `Shift+H` esconde os valores.
- Backup: aba **Dados** > Exportar. Limpar dados do navegador apaga o banco.

## Testes
`npm test`

## Recursos
- **Planejar:** orçamento por categoria, objetivos, fixos e lembretes (`.ics`).
- **Extrato > Importar CSV:** fatura do Nubank (`date,title,amount`) ou CSV com colunas de descrição e valor. Repetidos vêm desmarcados.
- Campos de valor aceitam soma: `12+8,50`.

## Dados
O repositório não traz dados de ninguém. O app começa vazio; cadastre as contas em **Ajustes**.

Para carregar muita coisa de uma vez (extratos, correções), use **Ajustes > Importar** com um pacote `.json`:

```json
{ "formato": "financas-pacote", "versao": 1, "id": "um-identificador",
  "contas": [{ "nome": "Cartão", "tipo": "cartao" }],
  "lancamentos": [{ "conta": "Cartão", "categoria": "Mercado", "descricao": "Compra", "valor": 1990, "inicio": "2031-01" }],
  "movimentos": [{ "data": "2031-01-02", "origem": "Cartão", "descricao": "Compra", "categoria": "Mercado", "tipo": "gasto", "valor": -1990 }],
  "saldo": { "valor": 10000, "data": "2031-01-03" } }
```

Um pacote salvo em `dados-privados/` é aplicado sozinho na próxima abertura (só no servidor local); o resultado fica em `recibos.log`.

Valores em centavos. Campos aceitos em `app/js/db/pacote.js`.

## Celular
O celular exige HTTPS para instalar. `npm run publicar` gera `dist/`, sem dados pessoais, para qualquer hospedagem estática.
No telefone: abra o endereço, "Adicionar à tela inicial", depois **Ajustes** > Importar o backup do computador.
Os dois aparelhos **não sincronizam**: cada um tem seu banco.
