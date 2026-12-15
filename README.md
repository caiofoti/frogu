# Frogu

Controle financeiro pessoal que roda no seu computador e no celular, sem conta e sem nuvem. Seus dados ficam no seu aparelho.

![Tela Hoje](docs/hoje.png)

Responde três perguntas: **quanto posso gastar hoje**, **o que vem pela frente** e **para onde o dinheiro está indo**.

## Instalar

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```sh
git clone https://github.com/caiofoti/frogu.git
cd frogu
npm install
npm start
```

O `npm start` compila e abre o Frogu numa janela própria, sem terminal aberto. Para ter um aplicativo instalado no Windows, com atalho e desinstalador, rode `npm run instalador` e abra o arquivo gerado em `release/`.

Em outro sistema, `npm run servir` e abra http://localhost:4780 no navegador; ele também pode ser instalado como PWA.

## Começar

Na primeira abertura, a tela de boas-vindas mostra os quatro passos: informar o **saldo**, as **entradas**, as **contas** (cartões, parcelas e gastos fixos) e ver **quanto pode gastar por dia**. Quem não sabe por onde começar escolhe um **modelo** (morando sozinho, família, estudante, autônomo ou aposentado): o Frogu sugere os gastos fixos, cria limites por categoria e uma meta de reserva de emergência. Há também uma visita guiada, uma lista de **primeiros passos** na tela Hoje e um modo com dados de exemplo.

O botão **+** abre o cadastro de tudo: gasto, entrada, cartão ou conta, poupança, dívida ou financiamento e meta.

| Tela | Para quê |
|---|---|
| **Hoje** | Quanto gastar por dia, o que vence e o que entra |
| **Mês** | Entradas, contas, quanto sobra e a leitura do mês (regra 50/30/20) |
| **Gastos** | Ritmo diário, padrões, categorias e limites |
| **Futuro** | Próximos meses, parcelas, metas e reserva |
| **Ajustes** | Cartões, poupança, temas, senha, imposto de renda e dados |

![Mês](docs/mes.png)

## Celular

- **Pelo navegador:** `npm run build:publico` gera uma pasta `dist/` sem dados pessoais para qualquer hospedagem com HTTPS. Abra o endereço no telefone e escolha *Adicionar à tela inicial*.
- **APK:** no GitHub, **Actions > APK > Run workflow** gera um APK de depuração para instalar direto.

## Levar os dados de um aparelho para outro

**Ajustes > Levar para outro aparelho** gera um arquivo `.frogu`, com senha opcional. No outro aparelho, abra o Frogu, escolha o arquivo em **Receber** e os dados são trazidos, com o banco atualizado sozinho se a versão for diferente. Antes de substituir, uma cópia dos dados atuais fica guardada.

Os aparelhos não sincronizam sozinhos: cada envio traz o estado completo do momento.

## Mais recursos

- **Temas:** Pântano, Oceano, Entardecer, Papel e Grafite, nos modos claro e escuro, em densidade confortável ou compacta.
- **Janelinha:** no app desktop, uma pequena janela sempre à vista com o quanto pode gastar hoje e os próximos vencimentos (**Ajustes > Janelinha na tela**, ou o ícone da bandeja).
- **Senha:** protege os dados guardados no aparelho com criptografia. Sem a senha não há recuperação.
- **Imposto de renda:** marque gastos de saúde, educação, previdência e pensão ao registrar; **Ajustes > Imposto de renda** lista tudo por ano.
- **Relatório do mês** em PDF, por e-mail ou copiado.
- **Planilha** `.xlsx` e **CSV** para exportar; importação de fatura em CSV.
- **Atalhos:** `1` a `5` trocam de tela, `N` novo gasto, `Shift+H` esconde os valores.

| Oceano (claro) | Entardecer |
|---|---|
| ![Oceano](docs/tema-oceano.png) | ![Entardecer](docs/tema-entardecer.png) |

## Privacidade

O app não tem servidor, não envia nada pela internet e não usa serviços externos. O repositório não contém dados de ninguém.

## Para quem quer mexer no código

Veja [docs/desenvolvimento.md](docs/desenvolvimento.md).

## Licença

[MIT](LICENSE).
