# Frogu

Finanças pessoais que ficam no seu computador. Responde três perguntas: **quanto dá para gastar hoje**, **o que vem pela frente** e **para onde o dinheiro está indo**.

PWA sem framework e sem dependências para rodar: JavaScript puro (módulos ES), SQLite no navegador ([sql.js](https://sql.js.org)) e um servidor estático em Node.

![Tela Hoje](docs/hoje.png)

*Capturas feitas com os dados de exemplo, que são fictícios.*

## Começar

Precisa do [Node.js](https://nodejs.org) 21 ou mais novo. Não há `npm install`.

```sh
npm start          # http://localhost:4780
npm run app        # abre em janela própria (Windows com Edge); também por abrir.cmd
```

No primeiro uso, **Começar** pede o saldo e o salário e já mostra quanto dá para gastar por dia. Há também **Ver com dados de exemplo**.
Depois de aberto uma vez, funciona sem o servidor. No Edge, menu `...` > Aplicativos > Instalar este site.

## Instalar em outro computador

Precisa de [Git](https://git-scm.com), do Node.js 21 ou mais novo e, se o repositório for privado, de acesso à conta (`gh auth login`).

```sh
git clone <endereço-do-repositório> frogu
cd frogu
npm test
npm start          # http://localhost:4780
```

Está tudo no repositório: não há `npm install`, build nem arquivo de ambiente. Para trazer os dados, use **Ajustes > Importar** com a planilha ou o backup (veja [Seus dados](#seus-dados)). Os logos de terceiros não vão no git; para tê-los, copie os `.jpg` para `app/icons/marcas/`.

## As telas

| Tela | Responde |
|---|---|
| **Hoje** | Quanto posso gastar por dia? O que vence, o que entra e com quanto fico a cada data? O que pede atenção? |
| **Mês** | Do que entra, quanto vai para folha, parcelas, fixos e avulsos? O que falta pagar em cada conta? |
| **Gastos** | Quanto gastei por dia neste mês? Onde mais pesou? Mudou em relação ao mês anterior? Passei de algum limite? |
| **Futuro** | Como ficam os próximos meses? Quando as parcelas acabam? Quanto o que se repete custa em um ano? Posso comprar isso em N vezes? |
| **Ajustes** | Contas e cartões, aparência, lembretes, backup, apagar tudo. |

| | |
|---|---|
| ![Mês](docs/mes.png) | ![Gastos](docs/gastos.png) |
| ![Futuro](docs/futuro.png) | |

O **relatório em PDF** (ícone no topo ou `R`) sai no formato do celular ou em A4: conclusões em frases, agenda, contas, gastos, próximos meses e parcelas.

Por que cada informação está onde está: [docs/design.md](docs/design.md).

Atalhos: `1` a `5` trocam de tela, `N` novo gasto, `R` relatório, `←` `→` mudam o mês, `Shift+H` esconde os valores.

## Como as contas são feitas

- Dinheiro é guardado em centavos (inteiro).
- O mês de um lançamento é o mês em que ele é **pago**. Cartão vira uma fatura por conta; o resto é pago item a item.
- **Pode gastar por dia** é o maior valor que, gasto todo dia, não deixa o saldo negativo em nenhuma data conhecida.
- Descontos em folha saem junto com o salário, que aparece líquido.
- Conta sem dia de vencimento é considerada paga no dia do salário.

## Código

```
app/
  js/
    config/     constantes, paletas, categorias, marcas e catálogo de cartões
    core/       estado, desenho da tela, eventos e ações comuns
    db/         esquema (migrações), SQL, persistência, pacotes, planilha e exemplo
    dominio/    regras puras, sem DOM nem banco (testadas)
    servicos/   consultas que juntam banco e regras
    ui/         componentes, gráficos em HTML/SVG, janela, ícones
    features/   uma pasta por tela ou recurso
  css/          tokens, base, componentes, gráficos, telas, layout, animações, impressão
testes/         regras de negócio (node:test)
ferramentas/    recorte das ilustrações (opcional, Python)
docs/           decisões de tela e capturas
server.js       servidor local; publicar.js gera dist/; arquivos.js lista o que é público
```

A dependência vai num sentido só: `features` → `servicos`/`ui` → `db`/`dominio` → `config`.

- **Tela nova:** crie `features/<nome>/index.js` com `{ id, rotulo, titulo, icone, render(ctx) }` e registre em `features/index.js`. Ações são funções em `acoes`, ligadas por `data-acao`.
- **Mudança de tabela:** novo item no fim de `MIGRACOES` em `db/schema.js`. Nunca edite os anteriores.
- **Cor ou paleta:** `css/tokens.css` e `config/paletas.js`.
- **Categoria ou marca:** `config/categorias.js` e `config/marcas.js`.

```sh
npm test
```

## Seus dados

Ficam no navegador (IndexedDB). Limpar os dados do navegador apaga o banco: faça backup em **Ajustes**.

O repositório não tem dados de ninguém. `app/dados/` e `dados-privados/` são ignorados pelo git.

**Planilha:** **Ajustes > Planilha .xlsx** exporta tudo (contas, lançamentos, entradas, movimentações, pagamentos e saldo). **Importar** o mesmo arquivo substitui os dados do aparelho, o que serve para levar de um computador a outro ou corrigir muita coisa no Excel. Se uma linha estiver errada, nada é trocado e a mensagem diz a aba e a linha. A planilha tem dados pessoais e está no `.gitignore`.

**Carga inicial:** `app/dados/inicial.json`, lido só quando o banco ainda não existe.

**Pacotes:** para lançar muita coisa de uma vez, importe um `.json` em **Ajustes**, ou salve em `dados-privados/` para ser aplicado na próxima abertura (só no servidor local; o resultado fica em `recibos.log`).

```json
{ "formato": "financas-pacote", "versao": 1, "id": "um-identificador",
  "contas": [{ "nome": "Cartão", "tipo": "cartao" }],
  "lancamentos": [{ "conta": "Cartão", "categoria": "Mercado", "descricao": "Compra", "valor": 1990, "inicio": "2031-01" }],
  "movimentos": [{ "data": "2031-01-02", "origem": "Cartão", "descricao": "Compra", "categoria": "Mercado", "tipo": "gasto", "valor": -1990 }],
  "saldo": { "valor": 10000, "data": "2031-01-03" } }
```

**CSV:** em **Mês > Importar CSV**, fatura do Nubank (`date,title,amount`) ou qualquer arquivo com colunas de descrição e valor. Repetidos vêm desmarcados.

## Celular

O celular exige HTTPS para instalar. `npm run publicar` gera `dist/`, sem dados pessoais, para qualquer hospedagem estática.
Abra o endereço no telefone, adicione à tela inicial e importe o backup. Os aparelhos **não sincronizam**.

## Créditos

- Ícones de interface: [Lucide](https://lucide.dev) (ISC). Fonte: Montserrat (OFL). SQLite no navegador: sql.js (MIT).
- Logos de bancos e lojas são marcas de terceiros: ficam fora do repositório e do `dist/`. Sem o arquivo em `app/icons/marcas/`, aparece a inicial.
- Ilustrações do sapo e dos objetos: recortadas com `ferramentas/recortar.py` (usa Pillow).
