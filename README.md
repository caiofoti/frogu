# Frogu

Finanças pessoais que ficam no seu aparelho. Responde três perguntas: **quanto dá para gastar hoje**, **o que vem pela frente** e **para onde o dinheiro está indo**. Sem conta, sem nuvem: os dados ficam num SQLite dentro do navegador.

![Tela Hoje](docs/hoje.png)

*Capturas feitas com os dados de exemplo, que são fictícios.*

| Mês | Gastos | Futuro | Celular |
|---|---|---|---|
| ![Mês](docs/mes.png) | ![Gastos](docs/gastos.png) | ![Futuro](docs/futuro.png) | ![Celular](docs/celular.png) |

## Usar

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```sh
git clone <endereço-do-repositório> frogu
cd frogu
npm install
npm start          # compila na primeira vez e abre numa janela própria (Windows com Edge)
```

Em outro sistema, `npm run servir` e abra http://localhost:4780. No Edge ou Chrome, menu `...` > Instalar o Frogu: vira um aplicativo com ícone próprio e funciona sem internet. No Windows, `abrir.cmd` faz o mesmo que `npm start`.

No primeiro uso, **Informar saldo** e **Adicionar salário** já mostram quanto dá para gastar por dia. Há também **Ver com dados de exemplo**.

## No celular

- **Instalar pelo navegador:** o celular exige HTTPS para instalar. `npm run build:publico` gera `dist/` sem dados pessoais para qualquer hospedagem estática; abra o endereço no telefone e escolha *Adicionar à tela inicial*.
- **APK (Android):** em **Actions > APK > Run workflow** do GitHub, a execução gera o `frogu-apk` para baixar e instalar direto (é um APK de depuração, sem Play Store). Para gerar na sua máquina, é preciso o Android SDK: `npm run build:publico && npx cap add android && npx cap sync android` e então `./gradlew assembleDebug` dentro de `android/`.

Os aparelhos **não sincronizam**. Para levar os dados de um para outro, use **Ajustes > Backup** e **Importar**.

## As telas

| Tela | Responde |
|---|---|
| **Hoje** | Quanto posso gastar por dia? O que vence, o que entra e com quanto fico a cada data? O que pede atenção? Quanto tenho guardado? |
| **Mês** | Do que entra, quanto vai para folha, parcelas, fixos e avulsos? O que falta pagar em cada conta, por conta ou numa tabela ordenável? |
| **Gastos** | Quanto gastei por dia? Onde mais pesou? Mudou em relação ao mês anterior? Passei de algum limite? |
| **Futuro** | Como ficam os próximos meses? Quando as parcelas acabam? Posso comprar isso em N vezes? |
| **Ajustes** | Contas e cartões, saldo e reservas, aparência, relatório, backup. |

Relatório do mês em **PDF** (celular ou A4), **por e-mail** (abre o seu programa de e-mail com o resumo pronto; nada passa por servidor) ou copiado. Por que cada informação está onde está: [docs/design.md](docs/design.md).

Atalhos: `1` a `5` trocam de tela, `N` novo gasto, `Shift+H` esconde os valores.

## Como as contas são feitas

- Dinheiro é guardado em centavos (inteiro).
- O mês de um lançamento é o mês em que ele é **pago**. Cartão vira uma fatura por conta; o resto é pago item a item.
- **Pode gastar por dia** é o maior valor que, gasto todo dia, não deixa o saldo negativo em nenhuma data conhecida.
- Descontos em folha saem junto com o salário, que aparece líquido.
- Conta sem dia de vencimento é considerada paga no dia do salário.

## Código

[Svelte 5](https://svelte.dev) + [Vite](https://vite.dev), [sql.js](https://sql.js.org) (SQLite no navegador). Sem backend.

```
src/
  lib/            regras e dados, sem interface (testadas)
    db/             esquema (migrações), SQL, pacotes, planilha, persistência
    dominio/        cálculos puros: agenda, parcelas, objetivos, CSV, xlsx
    servicos/       consultas que juntam banco e regras
    config/         categorias, marcas e catálogo de cartões
  telas/          Hoje, Mês, Gastos, Futuro, Ajustes
  folhas/         formulários e detalhes (painel lateral no desktop, gaveta no celular)
  componentes/    sapo animado, gráficos, campos, avatar
  estilos/        tema (pântano), peças comuns, impressão do relatório
public/           ícones, ilustrações do mascote, manifesto e service worker
ferramentas/      plugins do Vite, launcher do desktop, recorte das ilustrações
testes/           regras de negócio (node:test)
```

A dependência vai num sentido só: `telas`/`folhas` → `componentes` → `lib`. Para mexer:

- **Tela nova:** um arquivo em `src/telas/` e uma linha na lista `TELAS` de `src/App.svelte`.
- **Formulário novo:** componente em `src/folhas/` e um atalho em `folhas/abrir.js`.
- **Mudança de tabela:** novo item no fim de `MIGRACOES` em `lib/db/schema.js`; nunca edite os anteriores. Tabela ou coluna nova entra também em `lib/db/planilha.js`.
- **Cor ou tema:** `estilos/tema.css`. **Categoria ou marca:** `lib/config/`.

```sh
npm run dev        # desenvolvimento com recarga
npm test
npm run build      # gera dist/
```

## Seus dados

Ficam no navegador (IndexedDB). Limpar os dados do navegador apaga o banco: faça backup em **Ajustes**.

O repositório não tem dados de ninguém. `dados/` e `dados-privados/` são ignorados pelo git e só o servidor local os entrega ao app (nunca vão para `dist/`).

- **Planilha:** **Ajustes > Planilha .xlsx** exporta tudo; **Importar** o mesmo arquivo substitui os dados do aparelho, o que serve para levar de um computador a outro ou corrigir muita coisa no Excel. Se uma linha estiver errada, nada é trocado e a mensagem diz a aba e a linha.
- **Carga inicial:** `dados/inicial.json`, lido só quando o banco ainda não existe.
- **Pacotes:** para lançar muita coisa de uma vez, importe um `.json` em **Ajustes**, ou salve em `dados-privados/` para ser aplicado na próxima abertura (só no servidor local; o resultado fica em `recibos.log`).

```json
{ "formato": "financas-pacote", "versao": 1, "id": "um-identificador",
  "contas": [{ "nome": "Cartão", "tipo": "cartao", "limite_total": 30000, "dia_fecha": 11, "dia_vence": 20 }],
  "lancamentos": [{ "conta": "Cartão", "categoria": "Mercado", "descricao": "Compra", "valor": 1990, "inicio": "2031-01" }],
  "faturas": [{ "conta": "Cartão", "mes": "2031-01", "valor_informado": 1990, "limite_disponivel": 28010 }],
  "reservas": [{ "nome": "Poupança", "valor": 30149, "data": "2031-01-03" }],
  "saldo": { "valor": 10000, "data": "2031-01-03" } }
```

- **CSV:** em **Mês > Importar CSV**, fatura do Nubank (`date,title,amount`) ou qualquer arquivo com colunas de descrição e valor. Repetidos vêm desmarcados.

Os logos de bancos e lojas são marcas de terceiros e não vão no git: para tê-los, copie os `.jpg` para `public/icons/marcas/` (veja o `LEIA-ME.md` da pasta). Sem eles aparece a inicial na cor da marca.

## Licença e créditos

[MIT](LICENSE). Usa [sql.js](https://sql.js.org) (MIT), [Svelte](https://svelte.dev) (MIT), [Montserrat](https://github.com/JulietaUla/Montserrat) (SIL OFL) e ícones [Lucide](https://lucide.dev) (ISC). Marcas e logos de bancos e lojas pertencem aos seus donos e não fazem parte do repositório.

## Segurança

Nada sai do aparelho: o app não tem backend, não faz requisições externas (a política de conteúdo do build só permite o próprio endereço) e o servidor local escuta só em `127.0.0.1`. Pacotes `.json` e planilhas importados só podem preencher colunas conhecidas do banco. Se achar uma falha, abra uma *issue* sem colocar dados pessoais.
