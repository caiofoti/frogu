# Ilustrações: o que falta e como pedir

Como usar: gere cada item, salve na pasta `ilustracoes/` na raiz do projeto com o **nome do arquivo indicado** e rode `python ferramentas/ilustracoes.py`. O script tira o fundo, alinha os quadros e deixa tudo pronto em `public/icons/`.

## Regras para todas as imagens

- **Fundo magenta chapado `#FF00FF`**, sem sombra no chão, sem degradê no fundo, sem moldura. (O verde do sapo impede usar fundo verde; o magenta some limpo.)
- Sem texto, letras ou números dentro do desenho.
- O desenho nunca encosta na borda: deixe uma margem de cerca de 8%.
- Mesmo estilo em tudo: ilustração 2D "flat" com sombreamento suave, contorno fino em tom mais escuro da própria cor, sem realismo.
- Folhas de animação: grade regular, todos os quadros do **mesmo tamanho**, personagem na **mesma posição e escala** em todos (só o movimento muda), ordem de leitura da esquerda para a direita e de cima para baixo, o último quadro volta ao primeiro (laço). Sem linhas de grade desenhadas.

## Parágrafo de estilo (cole antes de cada pedido, na primeira vez)

> Mascote: um sapo verde simpático, olhos grandes e redondos, barriga verde-clara, pele verde-folha (#6fbf3f) com sombra verde-escura (#3f8a2b), um brilho âmbar (#ffb454) como único acento quente. Ilustração 2D flat com sombreamento suave e contorno fino. Fundo magenta chapado #FF00FF. Sem texto. Mesmo personagem, mesmas proporções e mesmo tamanho em todos os quadros.

## 1. Animações do sapo (folhas de quadros)

O nome do arquivo diz a grade: `sapo-parado__4x2.png` é uma folha com 4 colunas e 2 linhas (8 quadros). Para mudar a velocidade, acrescente `__12fps` (padrão: 8 quadros por segundo).

| Arquivo | Grade | Onde aparece |
|---|---|---|
| `sapo-parado__4x2.png` | 8 quadros | Tela Hoje, carregamento |
| `sapo-feliz__4x2.png` | 8 | Quando sobra dinheiro |
| `sapo-pensando__4x2.png` | 8 | "Posso comprar?" e Futuro |
| `sapo-lupa__4x2.png` | 8 | Gastos |
| `sapo-dormindo__3x2.png` | 6 | Telas vazias |
| `sapo-festa__5x2.png` | 10 | Marcar como pago ou recebido, meta atingida |
| `sapo-preocupado__3x2.png` | 6 | Limite estourado, falta de dinheiro |
| `sapo-moedas__4x2.png` | 8 | Importando, calculando |
| `sapo-cadeado__3x2.png` | 6 | Tela trancada por senha |
| `sapo-aceno__4x2.png` | 8 | Boas-vindas |

Pedidos (um parágrafo cada; mande o parágrafo de estilo antes):

- **sapo-parado:** "Folha de animação 4 colunas por 2 linhas, 8 quadros, sapo sentado de frente, respirando devagar (o corpo sobe e desce de leve) e piscando nos quadros 5 e 6. Laço perfeito: o quadro 8 leva de volta ao 1."
- **sapo-feliz:** "Folha 4x2, 8 quadros: o sapo se agacha, pula com os braços para cima de olhos fechados sorrindo, e aterra. Mesmo tamanho de sapo em todos os quadros, só a posição vertical muda."
- **sapo-pensando:** "Folha 4x2, 8 quadros: o sapo com uma pata no queixo, olhos indo para cima e para o lado, e um pequeno ponto de interrogação desenhado que aparece e some. Sem texto além do símbolo."
- **sapo-lupa:** "Folha 4x2, 8 quadros: o sapo segurando uma lupa e examinando uma tira de recibo; a lupa se move de um lado a outro e um olho cresce atrás dela."
- **sapo-dormindo:** "Folha 3x2, 6 quadros: o sapo dormindo, barriga subindo e descendo, três letras Z desenhadas subindo e sumindo."
- **sapo-festa:** "Folha 5x2, 10 quadros: o sapo pula comemorando com confetes coloridos caindo e uma moeda dourada girando acima da cabeça."
- **sapo-preocupado:** "Folha 3x2, 6 quadros: o sapo com sobrancelhas inclinadas, uma gota de suor que escorre pela testa, tremendo de leve."
- **sapo-moedas:** "Folha 4x2, 8 quadros: o sapo contando uma pilha de moedas douradas, pegando uma por vez e colocando em um pote."
- **sapo-cadeado:** "Folha 3x2, 6 quadros: o sapo abraçando um cadeado grande dourado e piscando um olho, com um pequeno brilho passando pelo cadeado."
- **sapo-aceno:** "Folha 4x2, 8 quadros: o sapo acenando com a pata direita, sorrindo, uma pequena flor de vitória-régia ao lado."

## 2. Cenas para telas vazias (imagem única, quadrada)

| Arquivo | Cena |
|---|---|
| `sem-gastos.png` | Sapo olhando para uma carteira aberta e vazia, com uma moeda ao lado |
| `sem-entradas.png` | Sapo ao lado de um pote de moedas vazio, com um calendário |
| `sem-cartoes.png` | Sapo segurando um cartão de crédito genérico (sem logo, sem número) |
| `sem-metas.png` | Sapo olhando para uma montanha pequena com uma bandeira no topo |
| `backup-pronto.png` | Sapo guardando um envelope num baú |
| `imposto-de-renda.png` | Sapo de óculos organizando papéis em pastas |

Pedido: "Ilustração única, quadrada, [cena]. Sapo no centro, sem texto, margem ao redor."

## 3. Ícones dos modelos de partida (imagem única, quadrada, estilo de ícone)

`modelo-sozinho.png` (uma casinha com uma janela acesa), `modelo-familia.png` (casa grande com dois adultos e uma criança estilizados), `modelo-estudante.png` (mochila e livros), `modelo-autonomo.png` (notebook com uma pasta), `modelo-aposentado.png` (cadeira de balanço e xícara), `modelo-zero.png` (folha em branco com um lápis).

Pedido: "Ícone ilustrado, quadrado, [objeto], mesmo estilo flat com contorno fino e sombra suave, paleta verde-folha e âmbar. Sem texto."

## 4. Objetos para categorias (imagem única, quadrada, 1 objeto centralizado)

`moradia.png` (casa), `contas-da-casa.png` (lâmpada e gota d'água), `familia.png` (coração com duas mãos), `doacoes.png` (mãos segurando um coração), `pets.png` (patinha), `impostos.png` (prédio com bandeira), `saude.png` (cruz com coração), `educacao.png` (capelo e livro).

## 5. Cenário (opcional)

- `vitoria-regia-flor.png`: uma flor de vitória-régia rosa vista de lado, para enfeitar a folha da tela Hoje (fundo magenta).
- `fundo-pantano.png`: **textura que se repete sem emendas** (sem fundo magenta), 1024×1024, água escura de pântano com folhas e ondulações muito sutis, tons de verde quase preto (#0a110f a #16231d), sem nenhum elemento chamativo no centro.
- `icone-app.png`: ícone do aplicativo, 1024×1024, o rosto do sapo com um fundo em degradê verde-escuro, cantos arredondados (**sem** fundo magenta).

## Como a pasta fica

```
ilustracoes/
  sapo-parado__4x2.png
  sapo-feliz__4x2.png
  sem-gastos.png
  modelo-sozinho.png
  ...
```

Depois de gerar, rode `python ferramentas/ilustracoes.py` e avise: eu ligo cada arquivo ao lugar indicado nas tabelas e aposento as imagens antigas.
