# DESIGN.md - Ticket Platform

Fonte única do design. Referência: sites editoriais de festival (cartaz, tipografia enorme, blocos de cor chapada). Em caso de dúvida, este arquivo vence qualquer outro.

## 1. Ideia central

A interface é um cartaz, não um painel. A foto e o nome do evento fazem o trabalho; o resto sai do caminho.

- Uma ideia por seção, com muito respiro.
- Cor chapada em blocos grandes, nunca espalhada em detalhes.
- Tipografia pesada em caixa alta para nomes; texto comum para informação.
- Falamos com quem compra ingresso. Nada de HMAC, ACID, WebRTC ou códigos decorativos na tela.

## 2. Cores

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `ink` | `#151515` | Fundo escuro, texto principal |
| `ink-raised` | `#242424` | Bloco sobre `ink` |
| `paper` | `#FFFFFF` | Fundo claro, texto sobre `ink` |
| `paper-dim` | `#F3F2F0` | Campo de formulário, bloco neutro |
| `lilac` | `#CB87FF` | Bloco de destaque, formas gráficas, título grande sobre `ink` |
| `lime` | `#D6FB83` | Somente a ação principal |
| `cobalt` | `#4B61F6` | Formas gráficas, foco, assento selecionado |
| `forest` | `#0A3B24` | Fundo da faixa de categorias da home |
| `sky` | `#D0EEFB` | Atalhos em forma de feijão sobre `lilac` |
| `coral` | `#F0968C` | Feijão vazado do letreiro sobre `cobalt` |
| `smoke` | `#444444` | Forma gráfica discreta sobre `ink` |
| `muted` | `#5C5C5C` | Texto secundário sobre claro |
| `muted-ink` | `#B5B5B5` | Texto secundário sobre `ink` |
| `line` | `#D9D7D3` | Divisória sobre claro |
| `success` | `#0B7A4B` | Válido, aprovado |
| `warning` | `#FFB020` | Já utilizado, atenção (texto `ink`) |
| `danger` | `#C8102E` | Inválido, erro, ação destrutiva |

Regras:
- `lime` é a cor de comprar e da ação principal, sempre com texto `ink`. Aparece uma vez por contexto; nos blocos `lilac` de setores (home e evento), cada setor é um contexto. Não é cor de texto, borda nem fundo de seção.
- `forest`, `sky` e `coral` existem só na home, cada um no seu bloco. Texto sobre `forest` e `cobalt` é `paper`; sobre `sky`, `ink`.
- `lilac` sobre branco tem contraste 2,5: proibido para texto informativo. Sobre `ink` (7,3) pode.
- Texto sobre `lilac` é sempre `ink`.
- Status nunca depende só da cor: há sempre texto ou ícone.
- Sem gradientes, exceto o escurecimento necessário para ler texto sobre foto, a base da foto do carrossel da home e da página do evento, que se dissolve até ficar transparente, o topo do fundo borrado do evento, que se dissolve sob o menu, e a borda do destaque da marca d'água.

## 3. Tipografia

- **Display**: `Protest Strike` (peso único 400). Nomes de evento, títulos de página e de seção. Caixa alta, `line-height` entre 0.9 e 1, sem negrito sintético.
- **Texto**: `Hanken Grotesk`. Corpo 400/500, rótulos e botões 700.
- Rótulo de seção: 12-13px, 700, caixa alta, `letter-spacing: 0.1em`. Curto e informativo ("Programação"), nunca numerado.
- Preço, data e contagem usam `tabular-nums`. Fonte monoespaçada só para o código do ingresso.

| Papel | Tamanho |
| :--- | :--- |
| Hero | `clamp(3rem, 9vw, 8rem)` |
| Título do catálogo | `clamp(4rem, 14vw, 11rem)` |
| Título de página | `clamp(2.25rem, 5vw, 4rem)` |
| Título de seção | `clamp(1.75rem, 3.5vw, 2.75rem)` |
| Nome em lista | `clamp(1.5rem, 4vw, 3rem)` |
| Corpo | 16px, linha 1.55, no máximo 65 caracteres |

## 4. Forma e espaço

- Raio: 12px em fotos e blocos; pílula em botões, filtros e selos; 8px em campos.
- Sem sombra em blocos. A separação vem de cor e espaço. Exceção: camadas flutuantes (menu, toast, modal).
- Largura máxima 1240px; margem lateral 16px no celular, 28px no tablet, 40px no desktop.
- Seções: 64px no celular, 112px no desktop. Alternar `ink` e `paper`; um bloco `lilac` pode atravessar a fronteira entre as duas.
- Listas usam linha divisória e tipografia. Card só quando o conteúdo é um objeto, como o ingresso.

## 5. Formas gráficas

Traços grossos e arredondados, derivados das letras da marca (arco, "U", "D", gancho), em `lilac`, `cobalt` ou `smoke`.

- Sempre cortadas pela borda da página ou da foto; nunca inteiras e soltas.
- No máximo três por tela, só em telas de vitrine e autenticação e no topo de Meus ingressos. Nunca sobre texto, preço ou formulário.
- São decorativas: `aria-hidden` e sem eventos de ponteiro. Não podem gerar rolagem horizontal.

**Feijão**: dois círculos unidos por uma cintura, derivado do gancho. Cheio em `sky`, é o fundo dos atalhos do fechamento da home; vazado em `coral`, separa as frases do letreiro. É a única forma que pode ficar inteira e receber texto, e não conta no limite de três.

**Marca d'água de fundo**: na home, no catálogo, na página do evento, em Meus ingressos, no login e no cadastro, quatro ícones de traço (ingresso, microfone, claquete e máscaras de teatro) se repetem em fileiras alternadas atrás do conteúdo, só em seções de fundo colorido: `ink` (topo da home, do catálogo, do evento e de Meus ingressos, login e cadastro), a faixa `forest` e o fechamento `lilac` da home. Opacidade de 5%: `paper` sobre `ink` e `forest`, `ink` sobre `lilac`. Fundo `paper` fica sempre limpo. Os ícones não se movem; só se acendem perto do mouse (seção 8). Não conta no limite de três formas e não aparece nos blocos `lilac` de setores e de filtros, no letreiro, em fotos, botões nem caixas de formulário.

## 6. Componentes

- **Botão**: pílula, 700, caixa alta, 13-14px, altura mínima 44px (48px na portaria e no checkout). `primary` = `lime`; `secondary` = `ink` (ou `paper` sobre `ink`); `outline` = contorno de 2px na cor do texto; `danger` = `danger`; `ghost` = só texto.
- **Campo**: rótulo visível sempre associado, fundo `paper-dim`, borda de 2px que fica `ink` no foco; erro com texto abaixo, ligado por `aria-describedby`.
- **Selo**: pílula pequena, fundo chapado.
- **Modal**: no celular ocupa a tela a partir da base; no desktop, centralizado. Foco preso, `Esc` fecha e o foco volta à origem.
- **Toast**: `ink` com texto `paper` e ícone na cor do status; não cobre a navegação.
- **Aviso de portfólio**: modal padrão na primeira visita, com título, um parágrafo curto e um único botão `primary`, "Entendi".
- **Assinatura do rodapé**: na linha do copyright, à direita no desktop e abaixo dele no celular. Texto "Desenvolvido por" em `muted-ink` seguido de um botão `outline` com o ícone do portfólio (M branco em quadrado preto, sem alterar o desenho), o nome e uma seta de link externo.
- **Foto**: enquadrada com raio 12px. Sem imagem, bloco `lilac` com o nome do evento em display.

## 7. Telas

- **Home**: carrossel de até 5 eventos em destaque, um por vez, com foto grande dentro da moldura `ink` e nome enorme; a base da foto se dissolve no fundo; as formas gráficas mudam de formato e cor a cada evento; controles centralizados na parte de baixo; o bloco `lilac` com setores e preços acompanha o evento visível e já aparece no fim da primeira tela, para mostrar que a página continua: a foto cede altura para isso e, no desktop, os controles ficam na mesma linha da data e do botão de compra; programação em lista tipográfica com data, nome, local e preço; no desktop, a foto ao lado começa alinhada ao topo da lista e, ao rolar, fica centralizada na altura visível abaixo do menu; busca e categorias logo acima da lista. Depois da programação, nesta ordem:
  - **Categorias** (`forest`, cantos de cima arredondados): a frase "Sinta o clima" enorme e apagada, decorativa, e por cima dela uma foto por categoria, inclinadas alternadamente até 4° e sangrando nas laterais da página; nome da categoria em display e total de eventos abaixo da foto. No celular, as fotos rolam de lado com encaixe.
  - **Letreiro** (`cobalt`): uma linha em display, "Garanta seu ingresso", repetida e separada por feijões `coral`, que leva ao catálogo.
  - **Dúvidas frequentes** (`paper`): coluna central estreita, perguntas separadas por linha `ink` com sinal de mais `cobalt` que vira menos ao abrir.
  - **Fechamento** (`lilac`, cantos de cima arredondados): atalhos em feijões `sky` com o nome em display.
- **Catálogo**: título enorme que acompanha a categoria escolhida ("Shows", "Cinema"); busca, filtros e categorias em um bloco `lilac` que atravessa a fronteira entre `ink` e `paper`; eventos agrupados por mês, com o nome do mês em display. Cada evento é um cartaz: a foto ocupa o card inteiro, com data em um bloco `lilac` no canto e nome, local e preço sobre a base escurecida. Os cartazes têm tamanhos diferentes e fecham a grade do mês sem buracos.
- **Evento**: botões de compra em `lime`; foto, nome, data e local. Como no carrossel da home, a base da foto se dissolve no fundo e a primeira linha do nome fica sobre ela, com nome e dados recuados em relação à foto; sem foto, o nome fica abaixo do bloco. O topo `ink` tem ao fundo a própria foto do evento, em cover, bem borrada e a 10% de opacidade, atrás da marca d'água, que ali se acende menos. Os rótulos "Data", "Abertura dos portões" e "Local" usam `paper` para manter o contraste sobre qualquer foto. Sem foto, o fundo fica `ink` liso. No celular, barra fixa com "a partir de" e botão de compra.
- **Mapa de assentos**: tela cheia no celular, com rolagem até as pontas e resumo fixo na base. Assentos com ao menos 40px. O nome acessível traz o número visível como palavra separada ("Assento 1, fileira A, livre"), para funcionar com controle por voz.
- **Checkout**: uma coluna de decisão; total e tempo restante sempre visíveis.
- **Meus ingressos**: topo `ink` como o do catálogo, com título enorme (duas linhas no celular), marca d'água e uma forma `cobalt`; ingressos em blocos `lilac` com foto.
- **Ingresso**: QR grande sobre branco, nome em display, bloco `lilac`.
- **Organizador**: sóbrio, `paper`, sem formas gráficas. Tabela vira lista no celular.
- **Portaria**: `ink`, controles grandes; o resultado ocupa a tela inteira na cor do status, com a palavra em display.

## 8. Movimento

Curto e com função (150-250ms, `ease-out`) em controles e estados. Nas telas de vitrine (home e catálogo) há também cinco movimentos com mais presença:

- **Inclinação 3D**: o card do catálogo e a foto ao lado da programação da home inclinam até 8° na direção do mouse (4° nos cartazes maiores do catálogo). No card, foto, selos e nome ficam em profundidades diferentes. A foto da programação reage ao mouse em toda a seção, de ponta a ponta da tela, inclusive título, busca e margens, e a direção é medida pela parte visível da seção. Na foto do carrossel da home, que é grande, a inclinação vai até 4° e reage ao mouse em toda a área `ink` do carrossel, inclusive margens e controles, e as formas e o nome se deslocam poucos pixels em sentidos diferentes, sem inclinar. Junto com a inclinação, o elemento cresce de leve para se destacar: 4% nos cartazes comuns e na foto da programação, 2% nos cartazes maiores e na foto do carrossel, sem encostar nos vizinhos. Só com mouse; no toque tudo fica parado. Sem sombra: a profundidade vem da perspectiva.
- **Entrada ao rolar**: cards, itens da programação e títulos de seção sobem até 32px e aparecem em 500ms, uma única vez, ao entrar na tela por baixo. O que já está visível no carregamento não anima, e o conteúdo nunca depende da animação para aparecer.
- **Letreiro**: desliza na horizontal ligado à rolagem; parado se a pessoa não rola, por isso dispensa botão de pausa.
- **Formas gráficas**: nas dúvidas frequentes da home, deslizam ligadas à rolagem. Onde o navegador não suporta, ficam paradas.
- **Marca d'água** (também na página do evento, em Meus ingressos, no login e no cadastro): os ícones a até 180px do mouse se destacam, com borda suave: ficam mais claros sobre `ink` e `forest` e mais escuros sobre `lilac`, sem tirar o contraste mínimo do texto. O destaque some em 200ms quando ele sai da página. Só com mouse; no toque a marca fica uniforme.

Nada entra em cena sozinho repetidamente, exceto o carrossel da home, que avança a cada 5s, inclusive com o mouse em movimento sobre ele, espera quando a pessoa clica, arrasta ou usa o teclado e tem botão de pausar. Checkout, mapa de assentos, organizador e portaria ficam só com o movimento curto. `prefers-reduced-motion` desliga inclinação pelo mouse, entrada, deslizamento, letreiro e o destaque da marca d'água.

## 9. Texto da interface

- Direto e em português: "Comprar ingresso", "Escolher lugar", "Ver ingresso".
- O botão diz o que acontece. Erro diz o que houve e o próximo passo.
- Moeda `R$ 80,00`; data `sáb, 26 dez · 19h30`, no horário de Brasília, com o ano (`sex, 01 jan 2027 · 18h`) só quando o evento não é do ano corrente.

## 10. Acessibilidade

- WCAG 2.1 AA: 4,5:1 em texto e 3:1 em texto grande e controles.
- Foco visível: contorno de 3px `cobalt` com afastamento de 2px (`lime` sobre `ink`).
- Tudo opera por teclado, inclusive o mapa. Alvo de toque mínimo de 44px (40px nos assentos).
- Um `h1` por página e um único `main`.

## 11. Não fazer

Grade de pontos, `01 //`, selo técnico decorativo, efeito de digitação, picote falso em card comum, brilho neon, fundo com desfoque (exceto o topo da página do evento, seção 7), ícone em círculo ao lado de cada informação, card dentro de card.
