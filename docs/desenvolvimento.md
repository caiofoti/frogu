# Desenvolvimento

[Svelte 5](https://svelte.dev) + [Vite](https://vite.dev), [sql.js](https://sql.js.org) (SQLite no navegador). Sem backend.

```sh
npm run dev          # navegador, com recarga
npm start            # compila e abre o app desktop (Electron)
npm run instalador   # gera release/Frogu-Instalador-<versão>.exe
npm test
npm run build        # gera dist/
```

O app desktop é o Electron servindo `dist/` pelo protocolo `frogu://app` (`electron/main.js`): janela isolada (sandbox, sem Node na página), sem servidor de rede, links externos bloqueados e permissões negadas. Instalado, os dados pessoais (`dados/`, `dados-privados/`) ficam em `%APPDATA%\Frogu`.

## Estrutura

```
src/
  lib/            regras e dados, sem interface (testadas)
    db/             esquema (migrações), SQL, pacotes, planilha, persistência
    dominio/        cálculos puros: agenda, parcelas, objetivos, CSV, xlsx
    servicos/       consultas que juntam banco e regras
    config/         categorias, marcas e catálogo de cartões
    cripto.js       AES-GCM e PBKDF2 (WebCrypto)
    cofre.js        senha do aparelho: cifra o banco guardado
    transferir.js   formato do arquivo .frogu
  telas/          Hoje, Mês, Gastos, Futuro, Ajustes
  folhas/         formulários e detalhes (painel lateral no desktop, gaveta no celular)
  componentes/    sapo animado, gráficos, campos, avatar
  estilos/        tema base, paletas, peças comuns, impressão do relatório
public/           ícones, animações do sapo (faixas de quadros), ilustrações, manifesto e service worker
electron/         janela do app desktop
ferramentas/      plugins do Vite, leitura dos dados locais
testes/           regras de negócio (node:test)
```

A dependência vai num sentido só: `telas`/`folhas` → `componentes` → `lib`.

- **Tela nova:** um arquivo em `src/telas/` e uma linha na lista `TELAS` de `src/App.svelte`.
- **Formulário novo:** componente em `src/folhas/` e um atalho em `folhas/abrir.js`.
- **Tabela ou coluna nova:** item no fim de `MIGRACOES` em `lib/db/schema.js` (nunca edite os anteriores), e a mesma coluna em `lib/db/planilha.js` e, se for importável, em `lib/db/pacote.js`.
- **Tema:** variáveis de cor em `estilos/paletas.css` e o nome em `PALETAS` (`tema.svelte.js`).

## Como as contas são feitas

- Dinheiro é guardado em centavos (inteiro).
- O mês de um lançamento é o mês em que ele é **pago**. Cartão vira uma fatura por conta; o resto é pago item a item.
- **Pode gastar por dia** é o maior valor que, gasto todo dia, não deixa o saldo negativo em nenhuma data conhecida.
- Descontos em folha saem junto com o salário, que aparece líquido.
- Conta sem dia de vencimento é considerada paga no dia do salário.

Ilustrações novas entram pela pasta `ilustracoes/` e `python ferramentas/ilustracoes.py` (veja [ilustracoes.md](ilustracoes.md)); `componentes/Animacao.svelte` toca as faixas de quadros.

Por que cada informação está onde está: [design.md](design.md).

## Segurança

- O build traz uma política de conteúdo (CSP) que só permite o próprio endereço; o servidor local escuta em `127.0.0.1`.
- Com senha ativa, o banco no IndexedDB e suas cópias são cifrados com AES-GCM; a chave vem de PBKDF2 (600 mil iterações) e fica só na memória. A tela tranca depois de 2 minutos fora da aba.
- O arquivo `.frogu` pode ser cifrado do mesmo modo.
- Pacotes `.json` e planilhas importados só preenchem colunas conhecidas do banco.

## Dados privados no seu computador

`dados/` e `dados-privados/` são ignorados pelo git e só o servidor local os entrega ao app (nunca vão para `dist/`).

- **Carga inicial:** `dados/inicial.json`, lido só quando o banco ainda não existe.
- **Pacotes:** `.json` em `dados-privados/` são aplicados na próxima abertura, uma vez por `id`; o resultado fica em `recibos.log`. Também dá para importar um pacote em **Ajustes**.

```json
{ "formato": "financas-pacote", "versao": 1, "id": "um-identificador",
  "contas": [{ "nome": "Cartão", "tipo": "cartao", "limite_total": 30000, "dia_fecha": 11, "dia_vence": 20 }],
  "lancamentos": [{ "conta": "Cartão", "categoria": "Mercado", "descricao": "Compra", "valor": 1990, "inicio": "2031-01" }],
  "faturas": [{ "conta": "Cartão", "mes": "2031-01", "valor_informado": 1990, "limite_disponivel": 28010 }],
  "reservas": [{ "nome": "Poupança", "valor": 30149, "data": "2031-01-03" }],
  "saldo": { "valor": 10000, "data": "2031-01-03" } }
```

Os logos de bancos e lojas são marcas de terceiros e não vão no git: para tê-los, copie os `.jpg` para `public/icons/marcas/` (veja o `LEIA-ME.md` da pasta). Sem eles aparece a inicial na cor da marca.

## Créditos

[sql.js](https://sql.js.org) (MIT), [Svelte](https://svelte.dev) (MIT), [driver.js](https://driverjs.com) (MIT), [Montserrat](https://github.com/JulietaUla/Montserrat) (SIL OFL) e ícones [Lucide](https://lucide.dev) (ISC).
