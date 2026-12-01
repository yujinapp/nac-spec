<!-- nac3-translation-store
locale: pt
source: SPEC.md
source_version: 2.11.2
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 NAC3 -- Native Agent Contract | heading -->
# NAC3 -- Native Agent Contract

<!-- u 407f10063f17 | 1 NAC3 -- Native Agent Contract | prose -->
**Versão:** 2.11.2 (estável -- a superfície v2.5, os ganchos de extensão de plugin da v2.6 (descoberta, autodescrição, emitter-listen), a superfície de autenticidade da v2.7 (manifestos verificados com HMAC, procedência do despacho, o validador que sonda, as portas de superfície de 15.12, o perfil sem tela), o vocabulário da v2.8 (45 papéis de superfície, 7 apelidos declarados, a tabela completa de eventos de 6.4, e `register_role`), o vocabulário de documento da v2.9 e as folhas da v2.10: os oito papéis que completam uma família que este documento já tinha declarado, mais `declare_completion_event` -- a porta que deixa um hospedeiro dizer qual evento confirma um papel canônico que o protocolo declara sem nenhum, e a porta da v2.11 para o interior do canvas: a linha do canvas de desenho em 15.12 com o índice do interior de 15.12.8, e o raster declarado fora de alcance)
**Status:** Versão estável. A tag de distribuição `latest` do npm aponta para cá; a seção 9.1 diz o que isso garante e o que uma pré-versão não garante. Este documento declara sua versão em exatamente um lugar, a linha acima. Os RFC publicados e sua evidência de Camada 2 + Camada 3 estão listados em `README.md` e `runtime/CHANGELOG.md`.
**Licença:** Apache-2.0
**Editor:** Yujin (yujin.app)
<!-- u 0b1780790faf | 2 0. Purpose | heading -->
## 0. Propósito

<!-- u 582895d698d2 | 2 0. Purpose | prose -->
NAC3 é um contrato entre interfaces web e os agentes que as conduzem.
Entre os agentes estão executores de voz, intermediários LLM, bots de
RPA, ferramentas de acessibilidade e executores de testes end-to-end. O
contrato especifica:

<!-- u 7c6c7f420b83 | 2 0. Purpose | prose -->
1. **Como os elementos são nomeados** -- para que um agente possa pedir
   "clique no botão salvar" e resolver isso para um único nó do DOM.
2. **Como os verbos se aplicam** -- para que um agente possa chamar
   `NAC.click(id)`, `NAC.fill(id, value)`, `NAC.tab(plugin, key)`, etc.,
   sem cola por aplicação.
3. **Como a conclusão é sinalizada** -- para que um agente saiba quando
   um passo terminou, com uma família de eventos determinística por papel.
4. **Como a procedência é preservada** -- para que um sistema posterior
   consiga distinguir um clique real do usuário de um sintetizado.

<!-- u 878edf1e669e | 2 0. Purpose | prose -->
O NAC3 acrescenta uma camada fina sobre qualquer framework com que você
já renderize. Ele não substitui ARIA, React, Vue nem o seu design
system.

<!-- u c5107b92723f | 3 1. Roles | heading -->
## 1. Papéis

<!-- u 1c95af0b21ce | 3 1. Roles | prose -->
Todo elemento do DOM relevante para um agente carrega `data-nac-role`.

<!-- u bee50613ffdc | 4 1.1 Core roles | heading -->
### 1.1 Papéis do núcleo

<!-- u 345f9daa4832 | 4 1.1 Core roles | prose -->
Os papéis abaixo são o vocabulário que o protocolo declara desde a
v1.0, mais os acréscimos que cada linha anota:

<!-- u dfae9890f1ae | 4 1.1 Core roles | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `plugin` | Um módulo de interface autocontido (uma página, um painel, um conjunto de widgets). | `<article data-nac-plugin="invoice">` |
| `section` | Um marco dentro de um plugin (cabeçalho, corpo, rodapé, barra lateral). | `<section data-nac-role="section">` |
| `region` | Uma área nomeável dentro de uma seção (um agrupamento de cartões, uma lista de resultados). | `<div data-nac-role="region">` |
| `action` | Um widget clicável que dispara um verbo (botão, link usado como botão). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | Uma entrada que o usuário digita ou alterna (texto, número, caixa de seleção, rádio, data, arquivo). | `<input data-nac-role="field">` |
| `option` | Uma opção selecionável dentro de um campo (filho de combobox / select / grupo de rádios). | `<li data-nac-role="option">` |
| `tab` | Um seletor de painel alternável. **Obrigatório quando `data-nac-id` casa com `^tab\.`** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | Um salto na trilha de navegação. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | Um controle de expandir/recolher. | `<button data-nac-role="accordion-toggle">` |
| `step` | Um indicador de passo de assistente. | `<li data-nac-role="step">` |
| `pagination-item` | Um controle de salto de página numa lista paginada. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | Um botão de confirmar/cancelar dentro de um diálogo de confirmação. | `<button data-nac-role="confirm-button">` |
| `sort-control` | Um cabeçalho de coluna que ordena. | `<th data-nac-role="sort-control">` |
| `filter-control` | Um disparador de filtro de coluna. | `<button data-nac-role="filter-control">` |
| `data-table` | O hospedeiro de uma tabela de dados (desde 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | Uma região de navegação de referência. **Não é uma aba.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | O modal de um pedido de confirmação. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | Um elemento que o usuário pode pegar e mover (desde 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | Um lugar onde um `draggable` pode ser solto (desde 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **Tolerado, não recomendado.** Um botão legado que só precisa ser clicável, sem contrato de ação. O runtime o trata como `action`. Prefira `action` com um `data-nac-action` explícito. | `<button data-nac-role="button">` |

<!-- u 988c0b6a685f | 5 1.2 Surface roles (v2.8) | heading -->
### 1.2 Papéis de superfície (v2.8)

<!-- u a4388c047bf2 | 5 1.2 Surface roles (v2.8) | prose -->
Os vinte papéis acima são o vocabulário que o protocolo declarava
até a v2.7. Não são o vocabulário que o protocolo *usava*: medido
sobre esta árvore em 2026-11-25, **havia 67 papéis distintos em uso e
52 deles não estavam declarados em lugar algum** -- nem nesta tabela,
nem no conjunto de papéis conhecidos do runtime, nem no mapa de
eventos de conclusão de um clique. O runtime já emitia 121 eventos
`nac:*` distintos, dos quais este documento nomeava 16.

<!-- u 231048d67d49 | 5 1.2 Surface roles (v2.8) | prose -->
Essa lacuna não era cosmética. `NAC.click()` escolhe o evento que
espera a partir do papel do elemento, e um papel que ele não conhece
cai na família `action` -- então um clique sobre um widget que responde
com `nac:map:marker_selected` esperava cinco segundos por
`nac:action:succeeded`, estourava o prazo, e relatava que *o widget*
não havia confirmado. O protocolo culpava a página por não falar uma
palavra que o protocolo não tinha.

<!-- u 26e025b5fa1f | 5 1.2 Surface roles (v2.8) | prose -->
Os papéis abaixo fecham essa lacuna. São **aditivos**: nada da tabela
acima mudou de significado, e a promessa 3 da seção 12 (o conjunto de
papéis canônicos nunca encolhe) continua valendo. A seção 1.5 declara
as sete grafias herdadas que esta árvore havia criado, cada uma
mapeada ao papel canônico que significa, de modo que nenhuma marcação
que funcionava deixa de funcionar.

<!-- u d049c22c52e4 | 5 1.2 Surface roles (v2.8) | prose -->
**Mapas.** O interior de um mapa é desenhado, não marcado. O
hospedeiro endereça o que lhe pertence; os pixels ficam fora de
alcance (seção 15.12).

<!-- u 6c194b68656f | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `map` | O visor de um mapa. Seu próprio estado (centro, zoom) é legível; seu interior é alcançado pelos elementos abaixo, nunca por coordenadas dentro de um id. | `<div data-nac-role="map">` |
| `map-layer` | Uma camada de um mapa que pode ser ligada e desligada. | `<li data-nac-role="map-layer">` |
| `map-marker` | Um ponto de interesse sobre um mapa. | `<button data-nac-role="map-marker">` |

<!-- u 9ceb27eaf8a3 | 5 1.2 Surface roles (v2.8) | prose -->
**Gráficos.** A única família em que o que um agente precisa é *ler*,
não apertar. `chart-series` é a parte operável; `chart-point` carrega
o dado e é somente leitura.

<!-- u bc59f3226da8 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `chart` | O hospedeiro de um gráfico. | `<figure data-nac-role="chart">` |
| `chart-series` | Uma série de um gráfico. Clicável: ligar e desligar uma série é a operação que um gráfico oferece. | `<li data-nac-role="chart-series">` |
| `chart-point` | Um dado de uma série. Somente leitura: é endereçável para que um agente possa ler um valor que de outro modo teria de inferir dos pixels. | `<circle data-nac-role="chart-point">` |

<!-- u 8f10ca044288 | 5 1.2 Surface roles (v2.8) | prose -->
**Calendário.**

<!-- u 1420c3628355 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `calendar` | O hospedeiro de um calendário. Carrega seu próprio estado de visão (mês / semana / dia), que muda sem que nenhum elemento seja operado. | `<div data-nac-role="calendar">` |
| `calendar-event` | Uma entrada de um calendário. | `<li data-nac-role="calendar-event">` |

<!-- u 548c83ffab37 | 5 1.2 Surface roles (v2.8) | prose -->
**Árvore.**

<!-- u 58a05037409e | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `tree` | O hospedeiro de uma árvore. | `<ul data-nac-role="tree">` |
| `tree-node` | Um nó de uma árvore. Seu estado de expansão é `data-nac-state`, não um papel separado. | `<li data-nac-role="tree-node">` |
| `tree-children` | O contêiner que carrega os filhos de um `tree-node`. Existe como papel porque uma subárvore recolhida está presente no DOM e não é operável, que é exatamente a distinção que um agente tem de poder fazer. | `<ul data-nac-role="tree-children">` |

<!-- u a486631e029d | 5 1.2 Surface roles (v2.8) | prose -->
**Timeline.** Uma timeline costuma ser paginada, e por isso seus
eventos de carga são normativos (seção 6.4): um agente que não pode
ouvir `nac:timeline:loaded_more` relata a primeira página como se
fosse o registro inteiro.

<!-- u 4933f83f5171 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `timeline` | Um feed cronológico. | `<ol data-nac-role="timeline">` |
| `timeline-item` | Uma entrada de uma timeline. | `<li data-nac-role="timeline-item">` |

<!-- u b8b82138205f | 5 1.2 Surface roles (v2.8) | prose -->
**Carousel.** A única família em que o protocolo tem de falar do
tempo: um carousel com autoplay muda sem que ninguém o toque, então o
que um agente leu há um instante pode deixar de ser verdade. A seção
6.4 mantém `nac:carousel:advanced` (o verbo se cumpriu) distinto de
`nac:carousel:slide_changed` (o estado se moveu, e pode ter se movido
sozinho).

<!-- u 44c1490066a6 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `carousel` | Um contêiner de slides que PODE avançar sozinho. | `<div data-nac-role="carousel">` |
| `carousel-slide` | Um slide de um carousel. | `<li data-nac-role="carousel-slide">` |

<!-- u 9edfa8bfe4be | 5 1.2 Surface roles (v2.8) | prose -->
**Live regions.** O que o agente não pediu e tem de saber de todo
jeito. Estes mapeiam um para um sobre ARIA, e é de propósito:
`docs/ACCESSIBILITY.md` afirma que o que torna uma interface navegável
por um agente a torna navegável por um leitor de tela, e aqui isso
deixa de ser uma frase.

<!-- u a0ea3fbd52d5 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `status` | Uma declaração breve do estado atual, substituída no lugar (ARIA `role="status"`, polite). | `<span data-nac-role="status">` |
| `log` | Um registro que só cresce, onde as entradas novas chegam ao fim (ARIA `role="log"`). | `<div data-nac-role="log">` |
| `toast` | Uma notificação transitória que desaparece sozinha. Clicá-la a descarta. | `<div data-nac-role="toast">` |
| `toast-region` | O contêiner ao qual um `toast` é acrescentado. O mesmo par elemento/contêiner que `data-table` e `row`. | `<div data-nac-role="toast-region">` |
| `banner` | Uma notificação que persiste até ser descartada. | `<div data-nac-role="banner">` |
| `feedback` | O resultado de uma operação, colado ao controle que o produziu: um estado, uma mensagem e um erro opcional. Mais estreito que `status`, e é lido por `NAC.read_feedback()`, que é por isso que é um papel próprio. | `<span data-nac-role="feedback">` |

<!-- u 54e246da42a7 | 5 1.2 Surface roles (v2.8) | prose -->
**Sobreposições.** Uma sobreposição cria o único problema que um
agente não consegue contornar sozinho: o que estava atrás continua no
DOM e já não é operável. Um hospedeiro que sobrepõe DEVERIA declarar
`undrivable_until` (seção 19.1) nas entradas que ele tapa, para que
uma recusa nomeie o portão em vez de relatar um elemento oculto.

<!-- u 9314531be574 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `modal` | Uma sobreposição que tapa toda a superfície atrás dela. `confirm-dialog` é o caso particular de um modal que pede uma confirmação; `modal` é o geral. | `<div data-nac-role="modal">` |
| `drawer` | Uma sobreposição ancorada a uma borda. O único papel com um estado intermediário próprio (`peek`: parcialmente aberto, e o que é operável nesse estado é declarado pelo hospedeiro). | `<aside data-nac-role="drawer">` |
| `bottom-sheet` | Uma sobreposição ancorada à borda inferior. | `<div data-nac-role="bottom-sheet">` |

<!-- u 9c18297a2133 | 5 1.2 Surface roles (v2.8) | prose -->
**Controles cujo valor não é seu texto.** Um combobox mostra
"Argentina" e manda `AR`; um slider mostra uma posição e manda um
número. Estes declaram que o campo tem opções resolvíveis ou uma faixa
numérica, que é o que diz a um agente para passar por
`NAC.options()` / `NAC.set_options_resolver()` (seção 5.1.3) em vez de
digitar o que vê.

<!-- u e72cee8c354b | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `combobox` | Um campo cujo texto visível não é seu valor. | `<input data-nac-role="combobox">` |
| `listbox` | Uma lista de opções cuja seleção é o valor. Seus filhos são `option`. | `<ul data-nac-role="listbox">` |
| `slider` | Um controle de valor contínuo. | `<input type="range" data-nac-role="slider">` |
| `richtext` | Um editor de texto rico. Suas operações (formato, link, menção) não são edições de valor e têm seus próprios eventos. | `<div data-nac-role="richtext">` |

<!-- u 453155eab296 | 5 1.2 Surface roles (v2.8) | prose -->
**Abas, passos e acordeões: os contêineres que faltavam ao
protocolo.** Cada uma destas três famílias declarava seu *controle* e
não seu *conteúdo*, então um agente podia ativar uma aba e não tinha
como nomear o que apareceu.

<!-- u 397c19426e94 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `tablist` | O contêiner dos controles `tab` (ARIA `role="tablist"`). | `<div data-nac-role="tablist">` |
| `tabpanel` | O conteúdo que um `tab` revela (ARIA `role="tabpanel"`). | `<section data-nac-role="tabpanel">` |
| `stepper` | O contêiner dos indicadores `step`. | `<ol data-nac-role="stepper">` |
| `accordion-section` | O conteúdo que um `accordion-toggle` revela. | `<section data-nac-role="accordion-section">` |

<!-- u c31c92728c79 | 5 1.2 Surface roles (v2.8) | prose -->
**Contêineres de navegação.** Medido, não suposto: nesta árvore
`breadcrumb` está sobre um `<nav>` e `pagination-control` sobre o
contêiner do paginador, então nenhum dos dois era uma grafia rival de
`breadcrumb-item` / `pagination-item`. Eram os contêineres, e os
contêineres nunca tinham sido declarados.

<!-- u f1121cb255a1 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `breadcrumb` | O contêiner dos saltos `breadcrumb-item`. | `<nav data-nac-role="breadcrumb">` |
| `pagination-control` | O contêiner dos controles `pagination-item`. | `<div data-nac-role="pagination-control">` |

<!-- u 359def68c468 | 5 1.2 Surface roles (v2.8) | prose -->
**Identidade, e o estado da própria interface.** Os dois últimos são
os que mais importam a um agente e os que mais custaram para dizer: a
diferença entre "ainda não carregou", "não há nada aqui, e isso não é
um erro" e "falhou" é a diferença entre esperar, seguir adiante, e
relatar um problema. Nenhum dos quatro é clicável, e nenhum está no
mapa de eventos de conclusão -- colocá-los lá faria `click()` prometer
uma conclusão que ninguém emite.

<!-- u ad24c5e4a1f0 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `avatar` | A identidade visual de uma pessoa ou de uma conta. Somente leitura. | `<span data-nac-role="avatar">` |
| `presence-indicator` | A disponibilidade de uma pessoa ou de uma conta. Muda sem ser operada; seu valor está em `data-nac-state`. | `<span data-nac-role="presence-indicator">` |
| `skeleton` | Um preenchimento que está onde o conteúdo real vai estar. Significa **ainda não carregou**, nunca "vazio". | `<div data-nac-role="skeleton">` |
| `empty-state` | O elemento mostrado no lugar do conteúdo quando não há nenhum. Significa **não há nada a mostrar, e isso não é um erro**. | `<div data-nac-role="empty-state">` |

<!-- u bb800d052357 | 5 1.2 Surface roles (v2.8) | prose -->
**Estrutura.** O último grupo é o que teve mais trabalho no que NÃO
se declara (os descartes estão na seção 1.5). Estes sete ficaram
porque cada um é consumido por algo: três são consultados pelo próprio
runtime de referência, um é o hospedeiro de um verbo documentado, e um
é a porta que a seção 15.12 decidiu.

<!-- u b7d8debe6b8a | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `list` | Uma coleção ordenada. O hospedeiro de `NAC.reorder()`, cujo evento de conclusão é `nac:list:reordered`. | `<ul data-nac-role="list">` |
| `row` | Uma linha de uma `data-table`. É lida pelo runtime de referência para situar os ids das células. | `<tr data-nac-role="row">` |
| `menu` | Um menu emergente. **Não é um landmark `navigation`**: um menu é transitório e tapa, um landmark é permanente. | `<div data-nac-role="menu">` |
| `label` | O nome humano de um controle. É lido pelo runtime de referência quando ele deriva um rótulo para um elemento que não o tem. | `<span data-nac-role="label">` |
| `value` | O valor renderizado de um dado. Somente leitura, e a razão de existir: um agente sem tela (seção 19) não tem outra forma de endereçar um número que só está na tela. | `<strong data-nac-role="value">` |
| `paragraph` | Um bloco de prosa endereçável para leitura. Declarado pela mesma razão que `value`: sob a seção 19 ler é uma capacidade, não um efeito colateral de ter tela. | `<p data-nac-role="paragraph">` |
| `canvas` | Um hospedeiro cujo interior **não está no DOM**. Um papel não basta para operá-lo: seu interior é alcançado pelo contrato de extensão de plugin da seção 15, que é a porta que a seção 15.12 atribuiu a esta superfície. Declarar `canvas` sem esse contrato seria prometer o que não se pode entregar. | `<div data-nac-role="canvas">` |

<!-- u d84bd2aa5c48 | 5 1.2 Surface roles (v2.8) | prose -->
**Documento (v2.9).** O grupo que medir o próprio site deste projeto
pôs na tabela. O gerador que renderiza esta especificação como página
NAC3 pinta estes cinco em cada página que emite -- 45 677 elementos em
526 páginas, medido em 2026-11-27 com o validador publicado -- e até a
v2.9 o vocabulário não os tinha, então o documento que declara o
vocabulário era servido marcado com palavras que ele mesmo não
declarava. São **aditivos** e somente leitura: a promessa 3 da seção
12 se mantém, e nenhum deles tem evento de conclusão (seção 6.4).

<!-- u fed2b3d641e3 | 5 1.2 Surface roles (v2.8) | prose -->
São declarados em vez de deixar de pintá-los porque a estrutura de um
documento é uma capacidade, não decoração. Sob a seção 19 ler não é um
efeito secundário de ter tela: um agente sem tela navega a prosa por
cabeçalhos, e `code` é a diferença entre um texto que pode ser
resumido e um que precisa ser reproduzido. `list` e `paragraph` já
estavam declarados, então `list-item` e `heading` ausentes eram meia
família -- que é por isso que a medição voltou em dezenas de milhares
e não em dúzias.

<!-- u 6f49b176dcd8 | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `heading` | Um título de seção. Sua profundidade viaja em `data-nac-level`, então os cabeçalhos de um documento são um índice que um agente pode percorrer sem interpretar prosa. | `<h2 data-nac-role="heading" data-nac-level="2">` |
| `list-item` | Uma entrada de uma `list`. Declarado porque o anfitrião já estava declarado e suas entradas são o que um agente endereça. | `<li data-nac-role="list-item">` |
| `code` | Um bloco de código, ou de qualquer texto que deva ser lido **literalmente**. Somente leitura. A distinção em relação a `paragraph` é normativa para quem lê: uma paráfrase de um bloco de código está errada. | `<pre data-nac-role="code">` |
| `code-inline` | A mesma promessa dentro de uma linha de prosa. Declarado separadamente de `code` porque colapsar espaços é correto para um e errado para o outro. | `<code data-nac-role="code-inline">` |
| `note` | Um aparte: uma observação que pertence à página mas não ao seu fluxo principal. Somente leitura. | `<blockquote data-nac-role="note">` |

<!-- u 0648b16c1b16 | 5 1.2 Surface roles (v2.8) | prose -->
**As folhas de um hospedeiro declarado (v2.10).** Oito palavras, e cada
uma delas é o membro que faltava a uma família que este documento já
tinha declarado. Cada linha traz a medição de como o seu conceito é
escrito HOJE nesta árvore, tomada em 2026-11-28 sobre as 307 páginas
rastreadas fora de `docs/`.

<!-- u 361eab6b31c0 | 5 1.2 Surface roles (v2.8) | prose -->
`data-table` e `row` estavam declarados e `cell` e `column-header` não
-- enquanto `NAC.dt_set_cell()` e `nac:dt:cell_edited` existem desde a
v2.1, de modo que a implementação lia um conceito que o vocabulário não
conseguia nomear. `menu` estava declarado e `menu-item` não, e a
árvore havia acumulado 113 entradas escritas como `option`, cuja
própria definição em 1.1 diz *dentro de um campo*. `avatar` é uma
imagem especializada e o caso geral não tinha nome, que é a mesma forma
de meia família que tornou `list-item` e `heading` necessários na v2.9.
E as três anotações que um agente lê *antes* de operar um controle --
o que uma insígnia conta, o que uma dica explica, quanto avançou um
indicador de progresso -- não tinham palavra alguma.

<!-- u ea1f45456019 | 5 1.2 Surface roles (v2.8) | prose -->
Os oito são **aditivos** (promessa 3 da seção 12). Sete são de somente
leitura e não têm evento de conclusão, por isso estão na lista de 6.4;
`menu-item` é o que é operado, e responde com o contrato `action` pela
mesma razão que `button`. **Nada fica obsoleto:** uma página que
escreve `option` para as entradas do seu menu continua funcionando
exatamente como antes.

<!-- u 1fd6e3fa2be2 | 5 1.2 Surface roles (v2.8) | prose -->
Um candidato foi considerado e **não** foi declarado, e fica registrado
aqui para que a pergunta não seja reaberta como se fosse um descuido:
`validation-message`. A palavra para isso é `feedback`, que
`NAC.read_feedback()` já consome e que a v2.8 manteve de propósito como
papel próprio. Duas palavras para um conceito é o desvio que as sete
grafias de 1.5 existem para fechar.

<!-- u f3b7cedec29f | 5 1.2 Surface roles (v2.8) | prose -->
| Papel | Significado | Exemplo |
|------|---------|---------|
| `cell` | Um valor de uma `row`, dentro de uma `data-table`. Somente leitura como papel: uma célula editável é operada com `NAC.edit_field()` ou com os verbos de tabela de dados, que nomeiam este conceito desde a v2.1. Medido: 8263 `<td>` nesta árvore, nenhum deles endereçável. | `<td data-nac-role="cell">` |
| `column-header` | O nome de uma coluna. Distinto de `sort-control`, que é um cabeçalho que *ordena*: um agente precisa do nome de uma coluna para encontrar uma célula, seja esse cabeçalho operável ou não. Medido: 1429 `<th>`, dos quais exatamente um levava um papel. | `<th data-nac-role="column-header">` |
| `form` | A unidade que uma sequência de preencher e enviar tem como alvo. `region` é uma área nomeável e não diz nada sobre o envio; o controle que envia continua sendo um `action`. Medido: 11 `<form>`, um deles endereçável. | `<form data-nac-role="form">` |
| `menu-item` | Uma entrada de um `menu`. **Operado:** responde com `nac:action:succeeded` / `nac:action:failed`. Use `option` quando a entrada é um *valor* de um campo (1.1) e `menu-item` quando ela dispara algo. Medido: 113 entradas escritas hoje como `option`, que continuam funcionando. | `<li data-nac-role="menu-item">` |
| `badge` | Uma contagem ou um estado curto preso a outro elemento -- os três não lidos, os dois erros. Somente leitura, e distinto de `status`, que é uma região viva onde a página escreve frases. Medido: 256 ocorrências de uma classe CSS de insígnia contra cinco `status` declarados. | `<span data-nac-role="badge">` |
| `tooltip` | Ajuda transitória presa a um controle: o que um agente lê antes de operar algo que não reconhece. Distinto de `label` (o nome do controle) e de `note` (um aparte num documento). Medido: 12 atributos `title=` e nenhuma outra grafia, por isso é declarado para as aplicações que o têm. | `<div data-nac-role="tooltip">` |
| `progress` | Quanto avançou uma operação, tal como a página o diz: uma porcentagem, uma contagem ou uma fase. Somente leitura, e o que um agente que espera uma operação longa lê em vez de sondar às cegas. Medido: o conceito não existe nesta árvore -- zero `<progress>`, zero `role="progressbar"`. | `<div data-nac-role="progress">` |
| `image` | Uma imagem que carrega significado, com a sua descrição em `alt` ou `aria-label`. O caso geral de `avatar`, que foi declarado na v2.8. Sob a seção 19 uma descrição é conteúdo, não decoração. Medido: zero `<img>` nesta árvore, que é por isso que o caso geral passou em branco. | `<img data-nac-role="image" alt="...">` |

<!-- u 86ae7c840023 | 6 1.3 Unknown roles | heading -->
### 1.3 Papéis desconhecidos

<!-- u b08cd46560d8 | 6 1.3 Unknown roles | prose -->
Os papéis fora desta lista ficam reservados para uso futuro. Um runtime
NAC-strict DEVERIA rejeitar papéis desconhecidos no momento do registro
(v2.2). Um runtime NAC-permissive PODE tratar papéis desconhecidos como
`action` por compatibilidade retroativa (o padrão em v1.9 e v2.0).

<!-- u 4252e24a246a | 6 1.3 Unknown roles | prose -->
Esta tabela é a lista normativa, e ela é publicada como dado: o catálogo
legível por máquina em `api/latest/contract.json` carrega todos os
papéis que o runtime de referência aceita, cada um marcado com
`declared_in_spec_table` para que as duas listas possam ser comparadas
sem ler prosa. Elas coincidem na v2.5. Qualquer divergência futura fica
visível nessa marca, em vez de escondida numa diferença de opinião entre
um documento e uma implementação.

<!-- u 1f17ca5ff263 | 7 1.4 Registering a role (v2.8) | heading -->
### 1.4 Registrar um papel (v2.8)

<!-- u b78da57c7ca2 | 7 1.4 Registering a role (v2.8) | prose -->
As seções 1.1 e 1.2 são um vocabulário **fechado**, e a seção 1.3 diz
o que um runtime faz com uma palavra que não está nele. Esse
fechamento é o que faz um papel valer a leitura: um agente que
encontra `data-nac-role="action"` sabe o que significa sem perguntar à
página.

<!-- u 7f336908fc0b | 7 1.4 Registering a role (v2.8) | prose -->
Também significava que estender o vocabulário exigia editar este
documento, o runtime de referência, o validador estático e nove
traduções -- então ninguém fora deste repositório podia fazê-lo. Não é
uma limitação teórica. É a causa medida dos cinquenta e dois papéis
não declarados que esta versão absorveu: alguém precisava de uma
palavra, a única porta aberta era escrevê-la no HTML, e nenhuma regra
comparava a marcação com o vocabulário, então funcionou por quatro
anos.

<!-- u a047a5f0a81e | 7 1.4 Registering a role (v2.8) | prose -->
A partir da v2.8 existe uma porta:

<!-- u 0871780942cd | 7 1.4 Registering a role (v2.8) | prose -->
Dessa chamada em diante, dentro daquela página: o validador de
manifestos aceita o papel em vez de relatar `manifest_role_unknown`,
`NAC.click()` espera `nac:gantt:bar_moved` em vez de cair na família
`action` e estourar o prazo, e `NAC.roles()` relata o papel com
`source: "registered"`, então um consumidor sempre pode dizer de qual
metade do contrato veio uma palavra.

<!-- u e022136a3b62 | 7 1.4 Registering a role (v2.8) | prose -->
Um registro é recusado, lançando, quando o nome é um papel canônico
(uma página não pode redefinir `action`: um agente que confiou no
significado que o protocolo lhe dá estaria lendo um contrato
diferente em cada página), quando é um alias declarado da seção 1.5,
quando o nome não cumpre `^[a-z][a-z0-9-]*$`, ou quando um evento de
conclusão não é um nome `nac:`. Registrar o mesmo papel duas vezes com
a mesma definição é idempotente -- uma página que registra em cada
render não pode falhar na segunda. Registrá-lo com uma definição
*diferente* lança, porque duas definições de uma palavra é justamente
a deriva que este registro existe para evitar.

<!-- u d1e85319019d | 7 1.4 Registering a role (v2.8) | prose -->
**A metade estática, e por que não é opcional.** Um papel registrado
existe apenas enquanto a página está carregada, e `npx nac3 lint`
roda sem página: lê arquivos. Um papel declarado em JavaScript é
invisível para ele, então o lint relataria uma página como errada por
usar um papel que essa própria página declara. Fazer o lint executar a
página que valida não é uma opção -- um validador que roda seu sujeito
deixou de ser um validador. Então uma página que registra papéis os
declara uma segunda vez, em um `nac3.roles.json` que o lint pode ler:

<!-- u aab466dca5b7 | 7 1.4 Registering a role (v2.8) | prose -->
Duas declarações de um mesmo fato é exatamente a assimetria
produtor/consumidor que o resto desta versão se dedicou a remover,
então não fica a cargo da boa vontade: o lint relata
`role_registration_undeclared` quando uma página chama `register_role`
para um papel que seu `nac3.roles.json` não carrega, e
`role_registration_orphan` na direção contrária. Um papel registrado é
**do escopo da página**: não é uma proposta de acrescentar uma palavra
a este documento, e não carrega nenhuma das garantias de estabilidade
da seção 12.

<!-- u 734e152fd57e | 8 1.4.1 Declaring a completion event (v2.10) | heading -->
### 1.4.1 Declarar um evento de conclusão (v2.10)

<!-- u 41c687857bd6 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
A seção 6.4 nomeia os papéis canônicos que **não têm evento de
conclusão próprio**, e diz que a ausência é parte do contrato e não um
descuido. É -- e tinha um custo que ninguém havia medido até
2026-11-28: dos setenta papéis da v2.9, vinte e quatro tinham evento de
conclusão e quarenta e seis não, e cinco desses quarenta e seis são
clicáveis em qualquer aplicação real -- `row`, `list-item`, `menu`,
`chart-point`, `timeline-item`. Um agente que clicava num deles
esperava `default_timeout_ms` inteiro, cinco segundos, e depois
recebia uma recusa.

<!-- u f4e4d363aed8 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
A recusa estava **correta**. Este protocolo não tem evento para a
seleção de uma linha, e declarar um aqui teria sido o defeito pior: um
evento que este documento nomeia e o runtime não emite é exatamente o
que uma corrida de conformidade tem de recusar (seção 10), e neste
repositório uma tranca o recusa.

<!-- u a86df460786c | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
O hospedeiro é quem sabe qual evento o seu widget dispara. Então o
contrato de conclusão recebe o mesmo tipo de porta que o vocabulário
de papéis recebeu em 1.4:

<!-- u 9c2c6c686448 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
São guardados no máximo dois eventos, sucesso e depois falha, que é a
forma de cada linha de 6.4. A declaração é do **escopo da página**,
como um papel registrado: não é uma proposta para mover uma palavra
para este documento, e não leva nenhuma das garantias de estabilidade
da seção 12. `NAC.roles()` a reporta sob `host_click_events`, separada
de `click_events` para que um consumidor nunca tenha de adivinhar de
qual metade do contrato veio uma resposta.

<!-- u a8c336f77769 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**O que ele recusa, e por que cada recusa não é negociável:**

<!-- u f6ed924eb9b3 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
* um papel que **já tem** evento de conclusão canônico. Uma página que
  pudesse redefinir o que `click()` significa para `tab` estaria
  publicando outro protocolo com o mesmo nome -- o mesmo que 1.4
  recusa um nível acima.
* um papel que **não é canônico** em absoluto. Essa é a porta de 1.4,
  que também leva o nome do papel, a sua descrição e o
  `nac3.roles.json` que o validador estático pode ler; chegar aqui no
  lugar dela pularia as três coisas.
* um **nome de evento que não é `nac:*`**. Um evento de conclusão que
  não pertence a este protocolo não pode ser esperado por nada que o
  fale.
* uma **lista vazia**. Declarar nada não é uma declaração, e aceitá-la
  em silêncio deixaria quem chama acreditando que a espera de cinco
  segundos tinha sido corrigida.

<!-- u 12ff9a8e9700 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Declarar de novo o mesmo papel com os mesmos eventos é idempotente --
uma página que declara em cada render não deve falhar na segunda vez.
Declará-lo de novo com eventos **diferentes** lança: duas respostas a
*o que confirma este papel* numa página é o desvio que esta porta
existe para evitar.

<!-- u d4a731fb1b76 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
Este verbo não toca nenhum elemento, por isso funciona sob o perfil sem
tela da seção 19. Emite `nac:completion_event_declared` (6.4), pela
mesma razão pela qual 1.4 emite `nac:role_registered`: uma declaração
que não deixa rastro é invisível para uma auditoria (seção 7).

<!-- u d7c8eb6de300 | 8 1.4.1 Declaring a completion event (v2.10) | prose -->
**O que não mudou.** Um hospedeiro que não declara nada obtém
exatamente o comportamento da v2.9: `click()` continua clicando,
continua ouvindo a família `action`, e continua dizendo no seu
vencimento qual das duas coisas aconteceu. Esta versão acrescenta uma
porta; não move um comportamento padrão.

<!-- u d767e35941ab | 9 1.5 Declared aliases | heading -->
## 1.5 Aliases declarados

<!-- u d8e590d1e1c4 | 9 1.5 Declared aliases | prose -->
Sete grafias estavam em uso nesta árvore para papéis que já tinham um
nome, ou para conceitos que não são papéis. São declaradas aqui em vez
de apagadas, pela razão que a seção 12 dá: uma grafia que um dia
funcionou continua funcionando. O runtime resolve um alias para seu
papel canônico antes de qualquer outra coisa olhá-lo; o lint estático
relata `dom_role_legacy_spelling` (severidade `warn`) para que uma
árvore possa ser migrada de propósito em vez de toda de uma vez.

<!-- u edefdbe27ed3 | 9 1.5 Declared aliases | prose -->
| Grafia em uso | Papel canônico | Por que não é um papel próprio |
|-----------------|----------------|----------------------------|
| `treenode` | `tree-node` | Todo papel canônico de mais de uma palavra da seção 1 leva hífen (`breadcrumb-item`, `accordion-toggle`, `sort-control`, `data-table`, `drop-target`). A grafia sem hífen era a exceção, não um conceito diferente. |
| `timeline-entry` | `timeline-item` | O sufixo `-item` já é canônico duas vezes (`breadcrumb-item`, `pagination-item`). Um sufixo para "um destes", não dois. |
| `input` | `field` | `field` é o papel canônico para qualquer coisa que o usuário digita ou alterna, e é desde a v1.0. |
| `textbox` | `field` | O mesmo. O nome do papel em ARIA é `textbox`; o nome do papel em NAC3 é `field`, e a seção 1 é a autoridade sobre os nomes de papel de NAC3. |
| `panel` | `region` | Uma área nomeável dentro de uma seção é uma `region`. `panel` era uma segunda palavra para isso. |
| `fab` | `action` | Um botão de ação flutuante é um botão. Onde ele flutua é apresentação; o contrato é `action`. |
| `dropzone` | `drop-target` | `drop-target` é canônico desde a 1.6.2 e é o que `NAC.drag_drop()` resolve. |

<!-- u 1e41a0c18441 | 9 1.5 Declared aliases | prose -->
Dois candidatos ficaram **recusados como aliases e mantidos como
papéis**. `label` parecia apresentação, e depois a medição mostrou que
o runtime de referência consulta `[data-nac-role="label"]` para
derivar um nome para um elemento que não o tem. Um papel que a
implementação lê é parte do contrato ainda que o documento não o diga,
que é a regra 10 de `docs/WORKING_AGREEMENT.md` aplicada a um papel em
vez de a uma frase. E `feedback`, que parecia uma segunda palavra para
`status` até a mesma medição encontrar `NAC.read_feedback()` ---um
verbo publicado, desde a v1.3--- filtrando por ele. A mesma medição
manteve `row`, `toast`, `toast-region` e `banner`.

<!-- u 8dacbd939348 | 9 1.5 Declared aliases | prose -->
Quatro conceitos foram descartados de plano em vez de virarem alias,
porque nada na árvore os usava e inventar-lhes um papel teria sido o
contrário deste trabalho: um pixel, uma coordenada, um deslocamento de
visor e um quadro são **argumentos**, não nomes. A seção 15.12 já
decidiu isso: um instante, uma coordenada ou uma área viajam como
argumento de um verbo e nunca como parte de um id.

<!-- u ae2acf06f5be | 10 2. Names | heading -->
## 2. Nomes

<!-- u d732bc7953d1 | 10 2. Names | prose -->
Todo elemento resolvível por um agente carrega `data-nac-id`. O id é:

<!-- u 4984c2cad541 | 10 2. Names | prose -->
- **Um caminho com pontos** (por exemplo `deals.list.row.42.actions.delete`).
  Os pontos separam níveis semânticos; o runtime não os interpreta, mas
  pessoas e LLMs sim.
- **Único globalmente dentro do escopo de um `data-nac-plugin`.** Dois
  plugins diferentes PODEM compartilhar um id; o runtime resolve pelo
  par `(plugin, id)`.
- **Estável entre re-renderizações.** Frameworks que produzem um id novo
  a cada renderização (hashes aleatórios, contadores de instância)
  quebram o contrato.
- **Estável entre redesenhos da interface.** Um botão sai da barra de
  ferramentas e vai para um menu suspenso; seu id DEVE permanecer o
  mesmo.

<!-- u 889014ee5ece | 10 2. Names | prose -->
Prefixos de id reservados (desde 2.1):

<!-- u 1c4cc568753b | 10 2. Names | prose -->
| Prefixo | Reservado para |
|--------|--------------|
| `tab.` | Botões de aba. O papel DEVE ser `tab`. |
| `modal.` | Elementos com escopo de modal. O papel é o do widget folha. |
| `field.` | Forma abreviada de campo de formulário. O papel DEVE ser `field` ou `option`. |
| `confirm.` | Diálogos de confirmação. |

<!-- u 3a3ce6b9816d | 11 2.5 The attribute vocabulary (v2.10) | heading -->
## 2.5 O vocabulário de atributos (v2.10)

<!-- u 904c0d8ca09a | 11 2.5 The attribute vocabulary (v2.10) | prose -->
`data-nac-*` está reservado para este protocolo. As duas tabelas
abaixo declaram todos os atributos que o runtime de referência lê de
um documento ou escreve sobre um, e juntas são o vocabulário de
atributos completo desta versão -- no mesmo sentido em que a seção 1 é
o vocabulário de papéis completo.

<!-- u a9bd535d3def | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Um atributo que não esteja nestas tabelas não faz parte do contrato: o
runtime não o lê, e uma versão posterior PODE tomar o nome.

<!-- u a818a8bc19fe | 11 2.5 The attribute vocabulary (v2.10) | prose -->
Somente `data-nac-id` (seção 2) e `data-nac-role` (seção 1) são
obrigatórios em um elemento resolvível por um agente. Todos os demais
atributos são opcionais e são lidos pelo único primitivo que precisa
deles, nomeado em sua linha.

<!-- u 3d5da5dc2b7f | 11 2.5 The attribute vocabulary (v2.10) | prose -->
**Por que esta seção existe, e o que ela não muda.** Até a 2.10 este
documento nomeava onze atributos `data-nac-*` em prosa de passagem
enquanto o runtime lia quarenta e quatro, de modo que um adotante que
escrevia `data-nac-value` -- que `click()` lê para decidir se o
`nac:field:changed` seguinte pertence ao elemento que clicou --
dependia de algo que o contrato nunca prometeu. Declarar o que o
runtime já lia não muda nenhum comportamento: um documento escrito
contra a 2.9 se comporta de forma idêntica.
`scripts/check-attribute-registries.mjs` confronta estas tabelas com a
fonte do runtime e com o arranjo `attributes` da API do contrato
publicada, nas duas direções.

<!-- u 25ff6d91687d | 12 2.5.1 Attributes the runtime reads | heading -->
### 2.5.1 Atributos que o runtime lê

<!-- u b123aa59d069 | 12 2.5.1 Attributes the runtime reads | prose -->
| Atributo | O que ele carrega |
|---|---|
| `data-nac-a11y-hint` | Etiquetas de dica separadas por barras que a ponte ARIA localiza para uma região viva. Esta tabela declara o atributo; o vocabulário de etiquetas e a sua ordem de prioridade existem apenas no runtime. |
| `data-nac-a11y-hint-span-id` | O id do span de região viva que carrega a dica daquele elemento. Mantido pelo runtime: é criado quando falta. |
| `data-nac-action` | O verbo que um elemento `action` aplica (seção 3). |
| `data-nac-braille-label` | Uma etiqueta específica para braille. `describe()` a reporta como `braille_label`. |
| `data-nac-cell` | Em uma célula de uma `data-table`, o id da coluna a que pertence. `dt_set_cell()` resolve por ele. |
| `data-nac-default-hidden` | Presente em um elemento que a restauração de um instantâneo DEVE ocultar de novo. |
| `data-nac-default-state` | O valor de `data-nac-state` ao qual a restauração de um instantâneo devolve o elemento. |
| `data-nac-default-value` | O valor de campo ao qual a restauração de um instantâneo devolve o elemento. |
| `data-nac-drag-accept` | Os tipos de arraste que um destino de soltura aceita: `*`, ou uma lista separada por vírgulas. |
| `data-nac-drag-type` | O tipo de arraste que um elemento `draggable` carrega. |
| `data-nac-drop-placeholder` | Um seletor do marcador de posição que um destino de soltura mostra enquanto um arraste está sobre ele. |
| `data-nac-end` | O instante final de um `timeline-item`. |
| `data-nac-error` | O erro que um elemento está reportando agora. `describe()` o reporta. |
| `data-nac-field-type` | O tipo de entrada de um `field` (`text`, `tag-input`, ...). `fill()` e o validador leem os dois. |
| `data-nac-focus-pulse` | Presente enquanto o runtime pulsa o foco em um elemento; sua própria folha de estilos o seleciona. Mantido pelo runtime. |
| `data-nac-id` | O nome resolvível por um agente (seção 2). OBRIGATÓRIO. |
| `data-nac-label` | A etiqueta explícita do autor (seções 2 e 17). |
| `data-nac-lat` | A latitude de um marcador de mapa. |
| `data-nac-leaf` | Presente quando um nó de árvore não tem filhos (seção 16). |
| `data-nac-level` | A profundidade de um nó de árvore ou de acordeão. |
| `data-nac-lng` | A longitude de um marcador de mapa. |
| `data-nac-opens` | O slug filho que um nó de árvore abre (seção 16). |
| `data-nac-ordering` | A ordenação de um feed. Quando falta, vale `newest_first`. |
| `data-nac-plugin` | O escopo de plugin a que um elemento pertence (seções 1 e 2). |
| `data-nac-plugin-bus` | `enabled` quando a instância de plugin aceita eventos entregues pelo bus. |
| `data-nac-plugin-id` | O id de instância que mantém distinguíveis duas montagens de um mesmo plugin. Um slug em mais de uma raiz sem ele levanta `duplicate_plugin_no_instance_id`, ver a seção "Runtime: `NAC.validate_global()`" (10.1). |
| `data-nac-plugin-state` | Se uma raiz de plugin está pronta: `idle` ou `ready`. |
| `data-nac-position` | A borda a partir da qual uma gaveta abre. Quando falta, vale `right`. |
| `data-nac-role` | O papel (seção 1). OBRIGATÓRIO. |
| `data-nac-scope` | O escopo de resolução que um ancestral declara para a derivação brownfield. |
| `data-nac-severity` | A severidade de um toast ou de um elemento de feedback. Quando falta, vale `info`. |
| `data-nac-shadow` | `closed` quando a raiz shadow do elemento é fechada (seção 5). |
| `data-nac-skip-reason` | OBRIGATÓRIO junto com `data-nac-validate="skip"`: por que a validação é saltada. |
| `data-nac-soft` | `true` em um modal que não bloqueia a superfície abaixo dele. |
| `data-nac-start` | O instante inicial de um `timeline-item`. |
| `data-nac-state` | O estado atual do elemento (seções 1 e 6). Escrito pelo autor com seu valor inicial e mantido pelo runtime depois. |
| `data-nac-tab` | O slug de aba a que um painel pertence. |
| `data-nac-ts` | O carimbo de tempo de um item de feed. |
| `data-nac-validate` | `skip` tira um elemento da validação, e então `data-nac-skip-reason` é obrigatório. |
| `data-nac-value` | O valor que um elemento carrega. `click()` o guarda em cache para que o `nac:field:changed` seguinte possa ser casado com o elemento clicado, mesmo que o elemento se desprenda antes. |
| `data-nac-verb` | Nomeado no filtro de atributos do MutationObserver de plugins: uma mudança nele faz reler a raiz do plugin. |
| `data-nac-was-expanded` | Presente em um nó de acordeão que volta a `expanded` depois que uma abertura exclusiva fecha os demais. |
| `data-nac-x` | A coordenada x de um `chart-point`. |
| `data-nac-y` | A coordenada y de um `chart-point`. |

<!-- u 3a526cc98331 | 13 2.5.2 Attributes the runtime writes | heading -->
### 2.5.2 Atributos que o runtime escreve

<!-- u cedc1e1884c1 | 13 2.5.2 Attributes the runtime writes | prose -->
Reservados. O runtime os registra sobre o documento; um autor NÃO DEVE
escrevê-los, e nenhum primitivo os lê de volta.

<!-- u 0d96eb56513a | 13 2.5.2 Attributes the runtime writes | prose -->
| Atributo | O que o runtime registra com ele |
|---|---|
| `data-nac-date` | A data que uma célula de calendário representa. |
| `data-nac-irreversible` | Posto pela derivação brownfield em uma ação que ela julgou irreversível. |
| `data-nac-parent` | A cadeia de ancestrais que a derivação brownfield registrou para um elemento. |
| `data-nac-peek-pct` | A altura em que uma gaveta espiando foi aberta. |
| `data-nac-section-visited` | Posto por 1500 ms depois de `go_to_section()` para que o CSS do hospedeiro possa destacar uma seção mesmo quando a rolagem não faz nada. |
| `data-nac-view` | A visão que um calendário está mostrando. |
| `data-nac-zoom` | O zoom em que um marcador de mapa foi colocado. |

<!-- u 2a54888e0697 | 14 3. Verbs | heading -->
## 3. Verbos

<!-- u d70d8aad531c | 14 3. Verbs | prose -->
Um elemento com `data-nac-role="action"` PODE carregar `data-nac-action="<verb>"`
nomeando o que ele faz. O verbo é um identificador livre em snake-case
acordado entre o host e o agente. Verbos comuns:

<!-- u 746c48370f66 | 14 3. Verbs | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

<!-- u 956edf53a876 | 14 3. Verbs | prose -->
`NAC.click_by_verb(plugin, verb)` resolve um verbo para a única ação sob
aquele plugin e clica nela. Várias ações compartilhando o mesmo verbo
sob um plugin é um erro de manifesto (lint: `duplicate_verb`).

<!-- u 28e680935920 | 15 4. Manifest | heading -->
## 4. Manifesto

<!-- u 6b623deee5e0 | 15 4. Manifest | prose -->
Todo plugin PODE registrar um manifesto via:

<!-- u d0d1394734ea | 15 4. Manifest | prose -->
O manifesto é a fonte de verdade voltada ao agente. Um intermediário LLM
que decide "o usuário disse 'salvar'" consulta o manifesto do plugin,
encontra o verbo `save` e emite `NAC.click_by_verb('invoice', 'save')`.

<!-- u a6be4d566708 | 16 4.1 Required fields | heading -->
### 4.1 Campos obrigatórios

<!-- u d190057894b0 | 16 4.1 Required fields | prose -->
- `plugin_slug` -- casa com o `data-nac-plugin` do elemento hospedeiro.
- `nac_version` -- a versão do NAC3 com a qual este manifesto afirma
  estar conforme. O runtime rejeita manifestos que declaram uma versão
  superior à dele.

<!-- u 58cac67a09e6 | 17 4.2 Optional fields | heading -->
### 4.2 Campos opcionais

<!-- u 87ea0145c2ce | 17 4.2 Optional fields | prose -->
- `elements[]` -- o catálogo de widgets nomeados. Cada entrada DEVE ter
  `id` e `role`.
- `tabs[]` -- um array de primeiro nível separado, para abas. Equivale a
  entradas de `elements[]` com `role:'tab'`. As duas formas são válidas.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- subcoleções
  tipadas; a mesma semântica de `elements[]` filtrado por papel. As
  demos escolhem a forma que fica mais legível para pessoas.

<!-- u 861bb13de4fc | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | heading -->
#### `undrivable_until` -- uma superfície com portão, declarada (2.7.0)

<!-- u 028323761f17 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Uma entrada de `elements[]` PODE levar `undrivable_until: '<nac_id>'`:
o id do elemento que precisa ser operado antes deste. É a declaração
honesta de uma superfície que está pintada e declarada mas vive atrás
de um painel fechado, de uma gaveta recolhida ou de um passo ao qual
ainda não se chegou.

<!-- u 3b4fa5a36825 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Disso seguem três coisas, e nenhuma delas afrouxa nada:

<!-- u f19302d0ce42 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
- `NAC.click()` continua **recusando** o elemento enquanto ele está
  oculto. Ele realmente é inalcançável, e fingir o contrário é o dano
  silencioso que este protocolo existe para eliminar. O que muda é a
  recusa: `NacError('hidden')` agora leva `.gate` e uma mensagem que
  nomeia o id que precisa ser operado primeiro, e
  `nac:command:rejected` leva o mesmo em `detail.gate`.
- `NAC.validate_global({probe: true})` deixa de reportá-lo como
  `nac_id_declared_not_reachable` e o reporta no balde `gated` como
  `nac_id_undrivable_until_gate` (severidade `info`), que não é uma
  constatação (seção 10.1).
- a declaração é **verificada**. Se `undrivable_until` nomeia um id
  que não é uma entrada usável -- nenhum manifesto o declara, não está
  montado, está em dois nós e então `find()` escolhe pela ordem do
  documento, ou é ele mesmo inalcançável -- o validador reporta
  `nac_id_undrivable_gate_unusable` com severidade **error**, e
  `gate_problem` diz qual das quatro é. É uma constatação mais dura
  que o aviso que ela substituiu. Uma entrada prometida que não abre é
  pior que não prometer nada, porque um agente vai ficar esperando por
  ela.

<!-- u 0256a2626323 | 18 `undrivable_until` -- a gated surface, declared (2.7.0) | prose -->
Sem o campo nada muda, então cada manifesto publicado antes da 2.7.0
conserva o comportamento que tinha. O campo foi adicionado porque a
própria página inicial deste projeto não tinha como expressá-lo: a
sondagem reportou sete constatações corretas e inúteis para um painel
de chat que está fechado de propósito, e as únicas alternativas eram
deixar de declarar a superfície -- pior para o agente -- ou deixar de
pintá-la até que se abra, o que é reescrever um widget publicado
(auditoria N-39).

<!-- u 3a8b6f4f8129 | 19 4.3 i18n | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 19 4.3 i18n | prose -->
Todo `label_i18n` DEVE cobrir todas as 10 locales do NAC3:

<!-- u fa9df7559758 | 19 4.3 i18n | prose -->
`i18n_strict: 'permissive'` em `NAC.autoRegister.watch()` permite
cobertura parcial durante uma migração brownfield; manifestos de
produção deveriam publicar as 10 locales.

<!-- u 8e091f9449e8 | 19 4.3 i18n | prose -->
**A cadeia de recurso, quando a cobertura é parcial (normativa desde
a 2.7.0).** Um manifest que cobre os 10 locales nunca chega a esta
regra; um que não os cobre, chega. Ao receber o pedido de um rótulo
num locale que o mapa não traz, o runtime responde nesta ordem: **o
locale pedido, depois `es`, depois `en`, depois o primeiro locale que
o mapa traga**, e só então a própria chave. A ordem não é alfabética
e não coloca o inglês primeiro: é a ordem que o runtime de referência
resolve desde a 2.0, escrita aqui porque durante dois anos viveu
apenas no código, e uma ordem de resolução não documentada é uma
moeda ao ar que um adotante descobre em produção (decisão D-14). Não
contradiz a seção 4.3.2: essa seção trata do idioma DESTE DOCUMENTO,
não de qual cadeia serve o catálogo do próprio host.

<!-- u 672b32007192 | 20 4.3.1 What the ten locales are a requirement ON | heading -->
#### 4.3.1 Sobre o que recai a exigência das dez locales

<!-- u e01d2e357587 | 20 4.3.1 What the ten locales are a requirement ON | prose -->
A exigência acima recai sobre o **manifesto de quem adota** -- o mapa
`label_i18n` que um agente lê para nomear um elemento no idioma do
usuário. Ela NÃO recai sobre o idioma deste documento, e nada no NAC3
obriga uma implementação a publicar a própria documentação em dez
idiomas.

<!-- u 6345c3141c02 | 21 4.3.2 Normative language of this specification | heading -->
#### 4.3.2 Idioma normativo desta especificação

<!-- u 0496b01c0221 | 21 4.3.2 Normative language of this specification | prose -->
O texto normativo do NAC3 é o **inglês**: o `SPEC.md` na raiz do
repositório da especificação, renderizado em
`https://yujin.app/nac-spec/SPEC.html`.

<!-- u 5ac523ec3a00 | 21 4.3.2 Normative language of this specification | prose -->
A especificação também é publicada como traduções automáticas em
`i18n/<locale>/SPEC.md`. Essas traduções são **não normativas**. Cada
uma declara, num banner que o leitor vê e num frontmatter legível por
máquina, qual revisão do inglês ela traduz e quanto dela cobre; o banner
é obrigatório, e uma tradução publicada sem banner é um defeito da
publicação, não da tradução. Quando uma tradução e o texto em inglês
divergem, vale o texto em inglês, e uma afirmação de conformidade é uma
afirmação contra o texto em inglês.

<!-- u 22e3daff7a29 | 21 4.3.2 Normative language of this specification | prose -->
Uma tradução atrasada em relação ao inglês **nunca bloqueia a
publicação do inglês**. O texto normativo sai quando está pronto; uma
tradução velha é reportada, unidade por unidade, e a versão vai ao ar.
Nove artefatos automáticos não têm veto sobre o documento que traduzem.
Até a 2.5.1 as nove cobriam 34 das 83 seções e nada dizia isso;
agora elas são produzidas a partir de um repositório por idioma, e o
procedimento é `docs/TRANSLATION_PASS.md`.

<!-- u a168e1e445ba | 22 5. Public API | heading -->
## 5. API pública

<!-- u e99a6820076b | 23 5.1 Imperative | heading -->
### 5.1 Imperativa

<!-- u 935555476ddb | 24 5.1.1 Conformance helper (v2.2) | heading -->
### 5.1.1 Auxiliar de conformidade (v2.2)

<!-- u 61773eab5781 | 24 5.1.1 Conformance helper (v2.2) | prose -->
`NAC.bindAction(el, handler, ctx)` é a forma conforme à especificação de
ligar um handler de clique. Ele emite `nac:action:succeeded` (ou
`:failed`) automaticamente depois que o handler roda (síncrono, com
exceção ou Promise). Devolve um desvinculador. Use isso em vez de um
`addEventListener('click', ...)` cru sempre que o host suportar; código
brownfield pode continuar emitindo o evento manualmente como antes.

<!-- u f3cb221e90bf | 25 5.1.3 Field editor (v2.3) | heading -->
### 5.1.3 Editor de campo (v2.3)

<!-- u d53a2b25eb60 | 25 5.1.3 Field editor (v2.3) | prose -->
`NAC.edit_field(nac_id)` abre um modal que permite a uma pessoa (ou a um
agente em seu nome) editar qualquer campo de texto com ferramentas no
estilo de um processador de texto:

<!-- u 7bdd9e99f71e | 25 5.1.3 Field editor (v2.3) | prose -->
O modal se registra sob `plugin_slug='nac_editor'` com estes verbos
invocáveis pelo NAC3:

<!-- u 223097f9e322 | 25 5.1.3 Field editor (v2.3) | prose -->
| Verbo | Efeito |
|------|--------|
| `select_word` | selecionar a palavra onde está o cursor |
| `select_sentence` | selecionar a frase onde está o cursor |
| `select_all` | ctrl-A dentro do editor |
| `replace` | substituir a seleção pelo texto dado |
| `delete_selection` | remover a seleção atual |
| `ai_correct_syntax` | fazer POST do valor atual ao intermediário LLM com o prompt de sistema "fix grammar + spelling, return only fixed text"; substituir o valor pela resposta |
| `save` | escrever de volta no campo de origem, despachar os eventos input e change, fechar |
| `cancel` | descartar, fechar |

<!-- u 9b5784a95c17 | 25 5.1.3 Field editor (v2.3) | prose -->
Esc fecha (cancela). Ctrl/Cmd+Enter salva. Um clique no fundo do overlay
cancela.

<!-- u 4a9ebc2b57dd | 25 5.1.3 Field editor (v2.3) | prose -->
A seção 13 da especificação vai formalizar o contrato na v2.3; o runtime
v2.2 já publica uma implementação de referência funcionando para que
quem adota possa ligá-la hoje. Disponível em qualquer campo via:

<!-- u 8aff4d81ab57 | 26 5.1.4 Action payload + invoke (v2.3) | heading -->
### 5.1.4 Carga da ação + invoke (v2.3)

<!-- u 8dbd703fb6af | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
As ações do NAC v2.2 são de clicar e pronto: um agente dispara
`NAC.click(id)` ou `NAC.click_by_verb(plugin, verb)` e o host faz o que
faz. Isso funciona para ações de verbo e estado (`save`, `cancel`,
`submit`, `delete`) mas desmorona quando uma ação precisa de **dados**
do agente -- `utter(text)`, `search(query)`, `send_message(body)`,
`upload(file)`, `schedule(date)`, `translate(text, target_lang)`. O host
não tem como receber a carga do agente por meio de um clique sintético.

<!-- u 121175aff245 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
A v2.3 fecha essa lacuna. O contrato é aditivo: os verbos no estilo
clique continuam funcionando sem mudança.

<!-- u 1e70a9ba51ec | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.invoke` despacha um `CustomEvent` `nac:action:requested` no
elemento hospedeiro (borbulha até document) com:

<!-- u af505024f97e | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
O host escuta `nac:action:requested`, processa a carga e emite
`nac:action:succeeded` (ou `nac:action:failed`) com o mesmo
`request_id` no detalhe. O runtime correlaciona por `request_id` e
resolve a Promise do agente.

<!-- u abc54909999b | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
O timeout padrão é de **30 segundos** (contra 5 s para o clique).
Pode ser trocado com `opts.timeout`. No vencimento, a Promise rejeita
com `NacError('timeout', ...)`. Como no clique, um timeout significa
falha real: quem chamou DEVE tratá-lo como tal, a menos que tenha
prova do efeito por outro canal.

<!-- u f20ea060f5a1 | 26 5.1.4 Action payload + invoke (v2.3) | prose -->
`NAC.utter(id, opts)` é o atalho ergonômico para o verbo com carga
mais comum. Equivale a:

<!-- u 494cdb0b8183 | 27 Manifest declaration | heading -->
#### Declaração no manifesto

<!-- u 237fe9674ed4 | 27 Manifest declaration | prose -->
Uma ação que leva carga declara o esquema dessa carga na sua entrada
do manifesto, por rastreabilidade e pelas ferramentas:

<!-- u 6332c86c203d | 27 Manifest declaration | prose -->
`payload_schema` é **informativo na v2.5**, e o runtime de referência
não o lê de forma alguma: o campo é aceito num manifesto, viaja em
`NAC.manifest()` e nunca é validado contra nada.
`NAC.STRICT_VALIDATION` -- cujo padrão de fato virou `true` na 2.3.0
-- cobre somente os achados de papel de manifesto e DOM; nunca cobriu
cargas. Então um agente NÃO DEVE supor que uma carga foi verificada
porque um esquema foi declarado: hoje a única validação que acontece é
a que o agente faz antes de enviar.

<!-- u 5f7dd2251b4c | 27 Manifest declaration | prose -->
Os esquemas são deliberadamente simples (um subconjunto com forma de
JSON-Schema) para que um runtime consiga validar sem embarcar um
validador completo de JSON-Schema, e essa segue sendo a intenção de
projeto para quando a exigência entrar.

<!-- u ae2f311ea77f | 27 Manifest declaration | prose -->
Uma revisão anterior desta seção prometia, para a release 2.4,
formalizar a gramática do esquema e tornar a exigência o
comportamento padrão. **Isso não aconteceu na 2.4 e não aconteceu
até a 2.5.** A frase é removida em vez de receber nova data: uma
promessa com um número de versão preso a ela, deixada de pé depois
dessa versão, um agente a lê como uma capacidade com que pode contar.
**A partir da 2.7.0 a pergunta está fechada, não aberta**:
`payload_schema` fica informativo, exigi-lo não faz parte do
protocolo, e a linha da seção 13 registra a decisão e suas razões. Um
agente lê o campo como DOCUMENTAÇÃO do que um host espera, nunca como
garantia de que alguém o verificou.

<!-- u a8a904fe4f7c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading -->
#### Semântica do estado desabilitado (correção da v2.3 vinda da alpha.2)

<!-- u 1c4abe1b856c | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.invoke` NÃO rejeita quando o elemento alvo tem `disabled` ou
`aria-disabled='true'` definidos. O atributo HTML `disabled` é uma
guarda de clique da interface; `invoke` é um pedido lógico com carga,
não um clique sintético. Hosts que precisem recusar um invoke com base
no estado da interface DEVEM fazê-lo no seu listener de
`nac:action:requested` e emitir `nac:action:failed` com um código de
erro que signifique algo.

<!-- u 6840d6a4d6c1 | 28 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose -->
`NAC.click`, por outro lado, AINDA rejeita em elementos desabilitados
(a semântica do clique é preservada). Cobertura de testes:
`runtime/test/v23-invoke.mjs` T7/T8/T9.

<!-- u 81d52460e217 | 29 Conformance: hosts that support invoke MUST | heading -->
#### Conformidade: hosts que suportam invoke DEVEM

<!-- u 55f1c3270fad | 29 Conformance: hosts that support invoke MUST | prose -->
1. Declarar `actions[].payload_schema` na entrada do manifesto.
2. Escutar `nac:action:requested` (ou usar um listener genérico que
   filtre por `detail.action_id` + `detail.verb`).
3. Emitir `nac:action:succeeded` -- com `detail.request_id` devolvido
   igual -- depois de processar, ou `nac:action:failed` (com o código
   em `detail.error`) em caso de falha.
4. NUNCA emitir um evento `:succeeded` com um `request_id` que não
   receberam (evita cruzamento entre invocações concorrentes).

<!-- u baa88e13de62 | 29 Conformance: hosts that support invoke MUST | prose -->
Hosts que NÃO suportam invoke seguem operando normalmente sob
`NAC.click()` e `NAC.click_by_verb()`. Agentes que chamam
`NAC.invoke()` contra um host sem uma entrada
`actions[].payload_schema` ainda vão receber um `request_id`, mas o
runtime não pode garantir a entrega; o timeout dispara aos 30 s.

<!-- u eeaad94068b6 | 30 Why this matters | heading -->
#### Por que isso importa

<!-- u 282e3ea6a073 | 30 Why this matters | prose -->
A superfície agêntica completa deixa de ser "uma lista de botões" e
passa a ser "uma lista de botões + entradas estruturadas". Um anúncio
de voz passa a ser invocável por NAC.invoke. Uma barra de busca passa a
ser invocável por NAC.invoke. Um upload de arquivo passa a ser
invocável por NAC.invoke. Mesmo protocolo, mesma procedência, mesma
semântica de confirmação.

<!-- u 828f3eb13a49 | 30 Why this matters | prose -->
O primeiro adotante de referência é o **Atlas Pro**: seu elemento
`atlas_pro_ad.mic` declara tanto o verbo `listen` (só clique, o que já
existia) quanto `utter` (com carga). O mesmo laço conversacional de
`/parse` + `/tts` conduz nos dois casos; agentes que têm STT chamam
`listen`, e agentes que têm o próprio modelo de linguagem chamam
`utter`.

<!-- u 3e2476dc9b6d | 31 Forward modalities (anticipated, no spec change require | heading -->
#### Modalidades futuras (previstas, sem mudança de especificação)

<!-- u 96e747f48094 | 31 Forward modalities (anticipated, no spec change require | prose -->
`invoke` é deliberadamente agnóstico de modalidade, para que famílias
de entrada futuras se encaixem sem quebrar o contrato:

<!-- u 7b40b2227261 | 31 Forward modalities (anticipated, no spec change require | prose -->
| Modalidade | Verbo (esboço)        | Carga (esboço)                                   |
|----------|-----------------------|--------------------------------------------------|
| Texto    | `utter`               | `{text, lang?}`                                  |
| Busca    | `search`              | `{query, scope?, limit?}`                        |
| Arquivo  | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| Imagem   | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| Vídeo    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| Agenda   | `schedule`            | `{datetime, duration_min, attendees?}`           |
| Código   | `apply_diff`          | `{file_path, unified_diff}`                      |
| Voz      | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 31 Forward modalities (anticipated, no spec change require | prose -->
Cada modalidade segue o mesmo protocolo de eventos
`nac:action:requested` -> `nac:action:succeeded` / `:failed`, a mesma
correlação por `request_id`, a mesma semântica de timeout. O runtime
continua pequeno; o vocabulário de verbos cresce por convenção entre
hosts e agentes. Atalhos ergonômicos (`NAC.utter`, `NAC.search`,
`NAC.watch`, etc.) podem ser acrescentados depois sem reespecificar
nada, porque cada um é um invólucro fino sobre `invoke`.

<!-- u 0b074c9e1737 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading -->
### 5.1.5 Resolução em shadow DOM -- raízes abertas (v2.3)

<!-- u 1636464273f9 | 32 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose -->
O runtime resolve referências `data-nac-id` através de raízes shadow
abertas, de forma recursiva. Uma página pode montar Web Components com
`attachShadow({mode:'open'})`, colocar atributos `data-nac-*` em
elementos dentro da árvore shadow, e qualquer chamador do NAC3
(`NAC.click`, `NAC.fill`, `NAC.invoke`, etc.) resolve o alvo de forma
transparente.

<!-- u b3a1385f2a5d | 33 Resolution algorithm | heading -->
#### Algoritmo de resolução

<!-- u 9b00de664df3 | 33 Resolution algorithm | prose -->
Para um seletor `S` (tipicamente `[data-nac-id="..."]`) contra uma raiz
`R` (tipicamente `document`):

<!-- u 5f20e7f1e3d3 | 33 Resolution algorithm | prose -->
1. `R.querySelector(S)` -> se não for nulo, retornar imediatamente.
2. Para cada descendente `el` de `R`:
   - Se `el.shadowRoot` não for nulo (ou seja, raiz shadow aberta):
     recorrer com `R := el.shadowRoot`, profundidade +1.
   - Senão, se `el.nac3` for um objeto que expõe um método `query`,
     delegar (ver a seção 5.1.6).
3. A recursão é **limitada a 10 níveis de profundidade**. Alvos mais
   profundos que 10 são inalcançáveis; quem chamou recebe
   `code='not_found'`. O limite existe para evitar caminhadas
   patológicas; na prática nenhuma base de código em produção aninha
   mais de 3-4 níveis de shadow.
4. A caminhada segue a ordem do DOM em largura: irmãos antes dos
   shadows aninhados. A primeira coincidência vence.

<!-- u bde7cd44c2f1 | 34 Event propagation | heading -->
#### Propagação de eventos

<!-- u 872114c02287 | 34 Event propagation | prose -->
Eventos emitidos por hosts dentro de raízes shadow DEVEM definir
`composed: true` para que listeners no nível de document os recebam. O
runtime do NAC3 já emite todos os seus próprios eventos com
`composed:true`; o código do host que emite eventos `nac:*` à mão é
responsável pelo mesmo. Sem `composed:true` o evento para na fronteira
do shadow e a maquinaria de correlação do runtime nunca o vê.

<!-- u 4fd85059ee08 | 35 Author responsibility | heading -->
#### Responsabilidade de quem escreve o componente

<!-- u fa8b14bc2a42 | 35 Author responsibility | prose -->
Quem escreve o componente precisa:

<!-- u 29626dc95548 | 35 Author responsibility | prose -->
1. Colocar `data-nac-id`, `data-nac-role`, `data-nac-action` nos
   elementos operáveis dentro da raiz shadow.
2. Definir `composed:true` em qualquer evento próprio que o host emita
   para sinalizar um contrato do NAC3 (`nac:action:succeeded`,
   `nac:field:changed`, etc.).
3. Evitar `<slot>` para elementos que precisam ficar isolados no
   shadow -- nós colocados num slot vivem no light DOM e são resolvidos
   lá.

<!-- u 818fc31bb7f1 | 35 Author responsibility | prose -->
Para raízes shadow abertas não é necessária nenhuma dica no manifesto
nem nenhuma ativação no runtime; a resolução é automática.

<!-- u 465f7ae635af | 36 Reference implementation | heading -->
#### Implementação de referência

<!-- u 2a8c8ecad562 | 36 Reference implementation | prose -->
O runtime de referência expõe dois auxiliares internos,
`_deepQuery(selector, root)` e `_deepQueryAll(selector, root)`, que
fazem a caminhada. Os auxiliares públicos `NAC.click`, `NAC.fill`,
`NAC.invoke`, `NAC.describe`, etc., passam todos pelas variantes
profundas.

<!-- u cce9bcee3ad4 | 37 Demos and tests | heading -->
#### Demos e testes

<!-- u 3d3ef999b0ae | 37 Demos and tests | prose -->
- `example-v23-shadow-open.php` -- demos de shadow aberto aninhado em
  1, 2 e 3 níveis.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- cobertura unitária,
  incluindo o limite de profundidade.

<!-- u 27cadaa47199 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | heading -->
### 5.1.6 Resolução em shadow DOM -- raízes fechadas, exposição voluntária (v2.3)

<!-- u e1bdc1f1cb70 | 38 5.1.6 Shadow DOM resolution -- closed roots, voluntary  | prose -->
Raízes shadow fechadas (`attachShadow({mode:'closed'})`) são opacas de
fora do código de quem escreveu o componente: é uma fronteira de
segurança do navegador, não uma decisão do NAC3. O NAC3 não consegue
alcançar o interior a menos que quem escreveu o componente exponha
voluntariamente uma superfície consultável pelo contrato abaixo.

<!-- u cc5e4a5b830e | 39 The `el.nac3` interface contract | heading -->
#### O contrato de interface `el.nac3`

<!-- u 76ac0cb03f1e | 39 The `el.nac3` interface contract | prose -->
Um elemento customizado PODE expor um objeto de interface no seu
hospedeiro, por meio de um getter chamado `nac3`:

<!-- u 9d8b08a63d0f | 39 The `el.nac3` interface contract | prose -->
Componentes aderem implementando o getter. Componentes que NÃO aderem
seguem inacessíveis para os chamadores do NAC3 (suas partes internas
permanecem privadas, como o navegador pretende).

<!-- u d267ac2618bd | 40 Resolution semantics | heading -->
#### Semântica da resolução

<!-- u d5f238d3820d | 40 Resolution semantics | prose -->
Durante `_deepQuery(selector)`, para cada elemento visitado `el` com
`el.shadowRoot === null`:

<!-- u 3955816b33aa | 40 Resolution semantics | prose -->
1. Se `typeof el.nac3 === 'object'` e `el.nac3.query` for uma função,
   o runtime chama `el.nac3.query(selector)`:
   - O valor devolvido é um Element -> resolvido.
   - O valor devolvido é `null` -> não há coincidência neste shadow.
   - O valor devolvido é qualquer outra coisa -> emite
     `nac:shadow_protocol_violation` (uma vez por hospedeiro) e pula.
   - Lança uma exceção -> emite `nac:shadow_blocked` (motivo
     `'exposure_threw'`, uma vez por hospedeiro) e pula.
2. Senão, se `el.hasAttribute('data-nac-shadow') === true` e o valor do
   atributo for `'closed'` E não houver nenhuma interface `nac3`
   presente, o runtime emite `nac:shadow_blocked` (motivo
   `'not_exposed'`, uma vez por hospedeiro). É a adesão de quem escreve
   o componente ao sinal de depuração "sou um componente
   deliberadamente fechado".
3. Senão: o elemento é tratado como um elemento normal do light DOM,
   sem raiz shadow.

<!-- u 75f86a587f3d | 41 Error event detail shapes | heading -->
#### Forma do detalhe dos eventos de erro

<!-- u d89cbc6658d3 | 41 Error event detail shapes | prose -->
Detalhe de `nac:shadow_blocked`:

<!-- u c01abbbc2bac | 41 Error event detail shapes | prose -->
Detalhe de `nac:shadow_protocol_violation`:

<!-- u cdc7ee5d5dc1 | 41 Error event detail shapes | prose -->
Os dois eventos borbulham (`bubbles: true`) e cruzam as fronteiras do
shadow (`composed: true`). A deduplicação é por hospedeiro, por meio de
um WeakSet mantido pelo runtime; um mesmo hospedeiro emite cada evento
**no máximo uma vez por carregamento de página**.

<!-- u 5fd63d2eb19d | 42 Why voluntary | heading -->
#### Por que é voluntário

<!-- u 64413da3b9b6 | 42 Why voluntary | prose -->
A opacidade do shadow fechado é imposta pelo navegador. Mesmo que o
NAC3 definisse um mecanismo não voluntário, o navegador o impediria. A
exposição voluntária deixa quem escreve o componente com controle total
de como a sua superfície pública se apresenta para os agentes.

<!-- u 374ef204681b | 42 Why voluntary | prose -->
O custo é a adesão componente por componente; o benefício é que agentes
conformes ao NAC3 funcionam contra design systems com componentes de
shadow fechado (Salesforce Lightning, alguns componentes do GitHub
Primer, widgets sensíveis por segurança) sem código adaptador por
componente.

<!-- u 08aa8d40de06 | 43 Demos and tests | prose -->
- `example-v23-shadow-closed.php` -- o caso positivo
  (`<todo-card-closed-exposed>`) e o negativo
  (`<todo-card-closed-blind>`) lado a lado, com painéis de veredito +
  log de eventos ao vivo.
- `runtime/test/v23-shadow.mjs` T4-T9 -- cobertura unitária de cada
  família de eventos de erro, mais a semântica de deduplicação.
- `guides/SHADOW_DOM_CLOSED.md` -- guia para quem escreve componentes.

<!-- u 230b5b4555fa | 44 5.1.7 Auth-aware capabilities (v2.3) | heading -->
### 5.1.7 Capacidades cientes de autorização (v2.3)

<!-- u eb36568e63b4 | 44 5.1.7 Auth-aware capabilities (v2.3) | prose -->
O NAC3 v2.3 permite que o manifesto declare, por ação, quais
capacidades são exigidas, e com isso trava `NAC.click` e `NAC.invoke`
antes do despacho. O agente recebe uma recusa rápida
(`code='capability_required'`) em vez de uma ida e volta que falha no
servidor.

<!-- u 3394e13a69f2 | 45 Manifest declaration | prose -->
Uma exigência de capacidade se prende no nível do elemento ou no nível
do verbo. Se as duas estiverem presentes, vence a do verbo.

<!-- u ed181c92022d | 45 Manifest declaration | prose -->
Para semântica de E lógico ("o usuário precisa de TODAS estas
capacidades"), declare cada uma por meio de ações travadas separadas,
ou componha no host, no listener de `nac:action:requested`.

<!-- u 41895cfbb955 | 46 Public API | heading -->
#### API pública

<!-- u 5c22e765201e | 46 Public API | prose -->
`setCapabilities` substitui o conjunto inteiro (use no login ou na
renovação de sessão). `grantCapability` / `revokeCapability` são
incrementais. `userCapabilities` devolve um array com um retrato do
estado. `setCapabilities(null)` limpa o conjunto.

<!-- u 519e43ca0c04 | 46 Public API | prose -->
Os hosts chamam isso sempre que o papel do usuário muda. O conjunto
vive no runtime; nenhum recarregamento de manifesto é necessário.

<!-- u 4147b564fd7d | 47 Gate semantics | heading -->
#### Semântica da trava

<!-- u b7a3a617e58d | 47 Gate semantics | prose -->
Antes do despacho, `NAC.click(id)` e `NAC.invoke(id, payload)` buscam a
entrada correspondente do manifesto (elemento + verbo), leem
`requires_capability` e chamam `_hasCapability`:

<!-- u 55539817baee | 47 Gate semantics | prose -->
- Nenhuma exigência declarada -> permite.
- Exigência declarada e o conjunto atual a satisfaz -> permite.
- Exigência declarada e o conjunto atual NÃO a satisfaz -> rejeita com
  `NacError('capability_required', ...)` E emite
  `nac:command:rejected` com `detail.reason='capability_required'`.

<!-- u 61bc21f3c289 | 47 Gate semantics | prose -->
A trava roda DEPOIS das verificações de `not_found` / `disabled` /
`hidden` no `click`, para que a falha mais específica venha à
superfície. No `invoke`, a trava roda antes de o evento de pedido
disparar (o host nunca vê uma tentativa não autorizada).

<!-- u 03badbc3eb0d | 48 Why this matters | prose -->
Sem a trava, um agente que chama `NAC.click('finance.delete')` ou tem
sucesso (nenhuma trava de autorização -> buraco de segurança) ou falha
no servidor com um 403 vários segundos depois. Com a trava, o agente
descobre de forma síncrona que lhe falta a capacidade e pode reagir
como convém (pedir outro fluxo, pedir elevação de permissão, mostrar a
restrição ao usuário).

<!-- u e2ef7786fa19 | 48 Why this matters | prose -->
Isso complementa -- não substitui -- a autorização no servidor. Os
hosts DEVEM continuar aplicando as permissões no servidor. A trava do
cliente é uma otimização de experiência e um sinal no nível da
intenção, não uma fronteira de segurança.

<!-- u cda6b9e803c0 | 49 Demos and tests | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 asserções cobrindo
  consultar e definir, conceder e revogar, a trava do clique, a trava
  do invoke, a resolução entre nível de verbo e nível de elemento, a
  semântica de OU lógico, a limpeza com null, a recusa de entradas
  inválidas e a regressão das ações sem trava.

<!-- u 79530c72b823 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | heading -->
### 5.1.2 Flag de validação estrita (v2.2; padrão invertido na v2.3)

<!-- u 7206e583b3eb | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
`NAC.STRICT_VALIDATION` (booleano). Quando `true`, `NAC.register()`
lança um `Error` com `code='strict_validation'` e um array `findings`
em qualquer um destes casos:

<!-- u 1f68e4a109ee | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `manifest_role_unknown` -- o papel da entrada está fora do conjunto
  canônico.
- `tab_id_manifest_role_drift` -- o id casa com `^tab\.` mas o papel
  não é `'tab'`.
- `manifest_dom_role_mismatch` -- o `data-nac-role` do elemento montado
  no DOM difere do papel da entrada do manifesto.

<!-- u c981b4852469 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
**Valor padrão:**

<!-- u 1aa996774f91 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- **v2.2.x:** `false` (só avisa). Quem adotava precisava de uma janela
  de migração.
- **v2.3.x:** **`true`** (lança). A janela de migração fechou com a
  linha v2.2. Quem adota com manifestos cheios de desvios sai disso
  definindo `NAC.STRICT_VALIDATION = false` ANTES de qualquer chamada a
  `register()`.
- **v3.0:** a flag é removida (estrito é o único modo).

<!-- u cf1e1b799422 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Veja `guides/MIGRATION_v2.2_to_v2.3.md` para o roteiro de limpeza dos
achados de desvio.

<!-- u cdd2e2a2034f | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
Todos os métodos assíncronos rejeitam com um `NacError` cujo `code` é
um destes:

<!-- u 7cdfcbe3b161 | 50 5.1.2 Strict validation flag (v2.2; default-flipped in  | prose -->
- `not_found` -- o elemento, papel ou verbo nomeado não está no DOM.
- `invalid` -- a forma do argumento está errada.
- `disabled` -- o elemento tem `disabled` ou `aria-disabled='true'`
  (só `NAC.click`; `NAC.invoke` não verifica mais desde a correção da
  v2.3, ver a seção 5.1.4).
- `hidden` -- o elemento está fora da tela, ou com
  `aria-hidden='true'`, ou com dimensão zero.
- `capability_required` -- o manifesto declarou `requires_capability`
  e o conjunto atual de `NAC.userCapabilities()` não o satisfaz (v2.3,
  ver a seção 5.1.7).
- `timeout` -- o efeito foi despachado mas o evento de confirmação de
  conformidade não chegou em 5 segundos (30 segundos para `invoke`).
  **Um timeout significa falha real**: o handler pode ter travado, a
  confirmação pode nunca ter sido ligada, pode ter havido uma corrida
  de rede. Quem chamou DEVE tratar o timeout como falha, a menos que
  tenha prova do efeito por outro canal.

<!-- u d50c9290e353 | 51 5.2 Introspection | heading -->
### 5.2 Introspecção

<!-- u d5cd48dfcb8d | 51 5.2 Introspection | prose -->
Tudo o que um agente pode PERGUNTAR sem mudar nada. Tudo isso é
sincrônico: lê o documento e o registro e não alcança nenhuma
superfície.

<!-- u 02ab2f4c8184 | 51 5.2 Introspection | prose -->
`find` é o que vale apontar, porque é o resolvedor sobre o qual todos
os outros verbos estão construídos e ficou publicado durante sete
versões menores sem que este documento o nomeasse. `find(id)` responde
*o que é este id, e ele está aí* ---sem clicá-lo, sem focá-lo, sem
tocar a página. Um agente que quer checar uma precondição antes de agir
precisou exatamente disso desde o começo; até a v2.8 tinha de ler
`js/nac.js` para saber que o verbo existia. Auditoria PND-129.

<!-- u 4e55faa95ce9 | 51 5.2 Introspection | prose -->
`list(role)` é o seu plural: todos os elementos que a página declara
com aquele papel, ou todos os elementos declarados quando o argumento é
omitido. As duas devolvem a mesma forma de elemento que os cestos de
10.1 usam.

<!-- u 68e75bf70e68 | 52 5.3 Data tables (since 2.1) | heading -->
### 5.3 Tabelas de dados (desde 2.1)

<!-- u e835e9440f25 | 52 5.3 Data tables (since 2.1) | prose -->
As primitivas de tabela de dados NÃO fazem parte do runtime central
(`js/nac.js` / o `nac.mjs` do `@nac3/runtime`). Elas vêm no módulo de
extensões para brownfield `js/nac-v2-extensions.js` (publicado como
`@nac3/runtime/extensions`), que as prende ao mesmo objeto
`window.NAC` depois de carregar. Carregue o módulo de extensões depois
do runtime central para ter a superfície `dt_*`:

<!-- u 1702f2abb7ea | 52 5.3 Data tables (since 2.1) | prose -->
Os métodos abaixo só existem quando o módulo de extensões está
carregado; chamá-los num runtime só com o núcleo não faz nada / devolve
`undefined`.

<!-- u ebe9fa027ecd | 52 5.3 Data tables (since 2.1) | prose -->
Uma tabela de dados tem um `subkind`:

<!-- u 731086aa49b1 | 52 5.3 Data tables (since 2.1) | prose -->
- `collection` -- linhas ordenadas, com confirmação transacional
  opcional. Usada para linhas de nota fiscal, itens de carrinho,
  entradas de log.
- `matrix` -- uma grade de linha x coluna em que cada célula carrega um
  valor. Usada para matrizes de permissão, grades de horário.
- `matrix-singletree` -- uma matriz em que cada linha se colapsa numa
  árvore (raro).

<!-- u bf57d7617b5a | 53 5.4 Strict resolution + disambiguation (v2.4) | heading -->
### 5.4 Resolução estrita + desambiguação (v2.4)

<!-- u 5ce8d66447ea | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
O NAC3 v2.4 torna **estrita** a resolução de id, verbo, qualificador e
rótulo. Os verbos que resolvem um pedido para um único elemento do DOM
-- `click_by_verb`, `tab` (na forma de um argumento) e `tab_by_label`
-- não adivinham mais. Quando um pedido resolve para zero candidatos ou
para mais de um, o runtime lança um `NacError` carregando a lista de
candidatos E emite um evento `nac:disambiguation_requested`, em vez de
despachar silenciosamente para o primeiro parecido.

<!-- u 1360c72f2adf | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
Este é o invariante de **dano silencioso zero**. Ele existe para
software assistivo e para agentes, onde um despacho silencioso para o
elemento errado sem caminho de recuperação é um bloqueador de
segurança. O comportamento tolerante de antes da 2.4 -- um fallback com
`indexOf` por substring que resolvia para o primeiro parecido -- foi
removido.

<!-- u 61c212ab5c75 | 53 5.4 Strict resolution + disambiguation (v2.4) | prose -->
> Compatibilidade retroativa: a v2.4 é uma mudança de
> *comportamento do contrato*. Caminhos de código que já passavam
> argumentos sem ambiguidade seguem funcionando igual. Caminhos de
> código que dependiam do fallback tolerante com `indexOf` para
> resolver para o primeiro parecido agora vão lançar exceção -- por
> projeto.

<!-- u 9ded25436c09 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | heading -->
#### 5.4.1 Casamento estrito de qualificador (`click_by_verb`)

<!-- u 03e301b58109 | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`click_by_verb(plugin, verb, opts?)` escolhe entre nós do DOM que
compartilham `data-nac-action="<verb>"`. Quando `opts.qualifier` (uma
string) é fornecido, um elemento casa **somente** se o seu
`data-nac-id` satisfizer:

<!-- u 3c202d4daa0e | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
Ou seja: igualdade exata do id, ou um sufixo ancorado depois de um
separador `__`. **Não há fallback por substring**. Um qualificador que
é apenas uma substring de um id (não igual, não um `__suffix`
ancorado) NÃO casa.

<!-- u a814e14491fc | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
- 0 casamentos -> lança `NacError('no_matching_instance', ...)`.
- exatamente 1 casamento -> resolve e clica.
- >1 casamentos -> lança `NacError('ambiguous_qualifier', ...)`.

<!-- u 4218e75d95da | 54 5.4.1 Strict qualifier matching (`click_by_verb`) | prose -->
`opts.qualifier_ordinal` (um número) escolhe por posição entre todos os
elementos do DOM que compartilham o verbo, sem passar pelo casamento de
qualificador.

<!-- u d62dc6b56ca3 | 55 5.4.2 Strict id resolution (`tab`) | heading -->
#### 5.4.2 Resolução estrita de id (`tab`)

<!-- u 1a464a4756f3 | 55 5.4.2 Strict id resolution (`tab`) | prose -->
Forma de um argumento de `tab(plugin, id)`: um casamento exato de
`data-nac-id` no DOM vence. Caso contrário, o runtime procura
instâncias cujo id comece com `id + "__"`:

<!-- u 2cae0a8b088f | 55 5.4.2 Strict id resolution (`tab`) | prose -->
- 0 instâncias qualificadas e nenhum id exato -> `no_matching_instance`.
- exatamente 1 -> resolve.
- >1 -> `ambiguous_tab` (passe o id qualificado completo).

<!-- u 9dd62e535c05 | 56 5.4.3 Strict label resolution (`tab_by_label`) | heading -->
#### 5.4.3 Resolução estrita por rótulo (`tab_by_label`)

<!-- u 6bd19a3dd928 | 56 5.4.3 Strict label resolution (`tab_by_label`) | prose -->
`tab_by_label(plugin, label)` resolve um rótulo legível por pessoas
para uma aba, tentando, nesta ordem: casamento exato com o rótulo do
manifesto, casamento difuso ou por substring no manifesto, casamento
exato com o texto do DOM, casamento difuso com o texto do DOM. Se
qualquer um desses níveis der mais de um casamento, lança
`NacError('ambiguous_label', ...)`; se nenhum nível casar, lança
`NacError('not_found', ...)`. O campo `reason` do evento emitido
registra qual nível ficou ambíguo (`ambiguous_label_exact`,
`ambiguous_label_fuzzy`, `ambiguous_label_exact_dom`,
`ambiguous_label_fuzzy_dom` ou `no_matching_label`).

<!-- u 4da1ef43f342 | 57 5.4.4 Error codes | heading -->
#### 5.4.4 Códigos de erro

<!-- u b30b09fb4fb9 | 57 5.4.4 Error codes | prose -->
| `err.code` | Lançado por | Significado |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (qualificador), `tab` | nenhum elemento casa com o qualificador / id |
| `ambiguous_qualifier`  | `click_by_verb` | mais de 1 elemento casa com o qualificador |
| `ambiguous_tab`        | `tab`           | mais de 1 instância qualificada `id__` casa |
| `ambiguous_label`      | `tab_by_label`  | mais de 1 aba casa com o rótulo (em qualquer nível) |
| `not_found`            | `tab_by_label`  | nenhuma aba casa com o rótulo |

<!-- u 2eacef367ba7 | 58 5.4.5 The `err.candidates` shape | heading -->
#### 5.4.5 A forma de `err.candidates`

<!-- u d9e50d2513fb | 58 5.4.5 The `err.candidates` shape | prose -->
Todo erro de desambiguação carrega um array `candidates`. Cada
candidato é exatamente:

<!-- u bc9f0faf0ccb | 58 5.4.5 The `err.candidates` shape | prose -->
`nac_id` é o `data-nac-id` do elemento. `label` é resolvido preferindo
`aria-label`, depois o `textContent` aparado (cortado em 120
caracteres), e por fim recorrendo ao `data-nac-id`. A lista é validada
contra o DOM: ela nomeia os elementos reais entre os quais quem chamou
pode escolher. `NacError` mescla `candidates` no `Error` lançado, então
`err.code`, `err.message` e `err.candidates` ficam todos preenchidos.

<!-- u 652f14fc6baa | 59 5.4.6 The `nac:disambiguation_requested` event | heading -->
#### 5.4.6 O evento `nac:disambiguation_requested`

<!-- u 595fd49c77a0 | 59 5.4.6 The `nac:disambiguation_requested` event | prose -->
Sempre que uma chamada de resolução estrita falha (nenhum casamento OU
casamentos demais), o runtime despacha um `CustomEvent`
`nac:disambiguation_requested` em `document` *além de* lançar a
exceção. A emissão é de melhor esforço: se o despacho falhar, o runtime
lança de todo modo.

<!-- u e258631d1e18 | 60 5.4.7 How a caller disambiguates | heading -->
#### 5.4.7 Como quem chama desambigua

<!-- u 4277d2b1e5ff | 60 5.4.7 How a caller disambiguates | prose -->
Com a lista de candidatos em mãos (de `err.candidates` ou de
`event.detail.candidates`), quem chamou escolhe um e despacha de novo
por qualquer destes caminhos:

<!-- u 874e8bd6dc4a | 60 5.4.7 How a caller disambiguates | prose -->
1. **O `nac_id` completo** -- `NAC.click(candidate.nac_id)`. Este é o
   caminho canônico de recuperação: o candidato já carrega o id exato.
2. **O `__suffix` ancorado** -- passe para `click_by_verb` o sufixo
   exato da instância como qualificador.
3. **`opts.qualifier_ordinal`** -- seleção por posição entre os
   elementos que compartilham o verbo (na ordem do DOM).

<!-- u 830efd33c855 | 60 5.4.7 How a caller disambiguates | prose -->
A referência trabalhada é `example-v24-disambiguation.php`; o contrato
é coberto por `runtime/test/stage2-disambiguation.mjs` e
`runtime/test/stage7-strict-resolution.mjs`.

<!-- u 9a85added5a4 | 61 6. Events | heading -->
## 6. Eventos

<!-- u 3a66eff18a73 | 61 6. Events | prose -->
Toda ação emite um evento de conclusão determinístico. O `NAC.click()`
do runtime consulta esse evento e resolve quando ele dispara.

<!-- u 97fd131e3759 | 61 6. Events | prose -->
| Papel | Evento de sucesso | Evento de falha |
|------|---------------|---------------|
| `action` | `nac:action:succeeded` | `nac:action:failed` |
| `field` | `nac:field:changed` | -- |
| `option` | `nac:field:changed` | -- |
| `tab` | `nac:tab:activated` | -- |
| `breadcrumb-item` | `nac:breadcrumb:navigated` | -- |
| `accordion-toggle` | `nac:accordion:expanded` / `:collapsed` | -- |
| `step` | `nac:step:advanced` | -- |
| `pagination-item` | `nac:table:page_changed` | -- |
| `confirm-button` | `nac:confirm:resolved` / `:cancelled` | -- |
| `sort-control` | `nac:table:sort_changed` | -- |
| `filter-control` | `nac:table:filter_changed` | -- |

<!-- u eb2d7524dae3 | 61 6. Events | prose -->
| `map-layer` | `nac:map:layer_toggled` | -- |
| `map-marker` | `nac:map:marker_selected` | -- |
| `chart-series` | `nac:chart:series_toggled` | -- |
| `calendar-event` | `nac:calendar:event_selected` | -- |
| `tree-node` | `nac:tree:selected` | -- |
| `carousel-slide` | `nac:carousel:slide_changed` | -- |
| `toast` | `nac:toast:dismissed` | -- |
| `banner` | `nac:banner:dismissed` | -- |
| `combobox` | `nac:field:changed` | -- |
| `listbox` | `nac:field:changed` | -- |
| `slider` | `nac:slider:value_changed` | -- |
| `richtext` | `nac:richtext:format_applied` | -- |
| `menu-item` | `nac:action:succeeded` | `nac:action:failed` |

<!-- u 18bba87f10e0 | 61 6. Events | prose -->
A linha `menu-item` é da v2.10, e responde com o contrato `action`
pela mesma razão que `button`: uma entrada de menu é um disparador de
ação, por isso os eventos com que ela confirma são os que já existiam e
já eram emitidos.

<!-- u 4687546eac51 | 61 6. Events | prose -->
A linha `tab` acima ganhou seu evento de falha na v2.8:
`nac:tab:activation_failed` existia no runtime desde a v2.2 e não
estava nesta tabela, então `NAC.click()` sobre uma aba cuja ativação
era recusada esgotava o prazo inteiro em vez de recusar na hora.

<!-- u 5b70f1f9dbaf | 61 6. Events | prose -->
**Os cinquenta e três papéis sem evento de conclusão próprio.** Estão
listados porque a ausência é parte do contrato, não um descuido:
`plugin`, `section`, `region`, `navigation`, `data-table`,
`confirm-dialog`, `draggable`, `drop-target`, `map`, `chart`,
`chart-point`, `calendar`, `tree`, `tree-children`, `timeline`,
`timeline-item`, `carousel`, `status`, `log`, `toast-region`,
`feedback`, `modal`, `drawer`, `bottom-sheet`, `tablist`, `tabpanel`,
`stepper`, `accordion-section`, `breadcrumb`, `pagination-control`,
`avatar`, `presence-indicator`, `skeleton`, `empty-state`, `list`,
`row`, `menu`, `label`, `value`, `paragraph`, `canvas`,
`heading`, `list-item`, `code`, `code-inline`, `note`,
`cell`, `column-header`, `form`, `badge`, `tooltip`, `progress` e
`image`.

<!-- u 8f6ab6813084 | 61 6. Events | prose -->
Quatro desses são hospedeiros estruturais, dois são conduzidos por
`NAC.drag_drop()` e não por um clique, e o resto é somente leitura ou
são contêineres cujo controle carrega o evento. O que `NAC.click()`
faz com eles não mudou: clica, e continua escutando a família
`action`, porque um hospedeiro é livre de tornar uma região clicável e
emitir `nac:action:succeeded`. O que mudou na v2.7 é que o estouro do
prazo diz qual das duas coisas aconteceu em vez de culpar o widget, e
o que mudou na v2.8 é que a lista acima está completa -- antes dela,
um clique sobre qualquer um dos trinta e três papéis que a v2.8
acrescentou caía na família `action` de forma indistinguível de um
papel em que ninguém havia pensado.

<!-- u 9ad754878dd9 | 61 6. Events | prose -->
O que mudou na **v2.10** é que a ausência já não é um beco sem saída.
Cinco dos papéis acima são clicáveis em qualquer aplicação real --
`row`, `list-item`, `menu`, `chart-point`, `timeline-item` -- e até a
v2.9 um agente que clicava num deles pagava o vencimento inteiro antes
de lhe dizerem, com razão, que este protocolo não tem evento para isso.
O hospedeiro sabe qual evento o seu widget dispara, então agora pode
dizê-lo: `NAC.declare_completion_event(role, events)`, seção 1.4.1.
Declarar um evento **aqui** em vez disso teria sido pior -- um evento
que este documento nomeia e nenhum runtime emite é o que uma corrida de
conformidade tem de recusar. Sete dos papéis da lista são novos na
v2.10 e de somente leitura (`cell`, `column-header`, `form`, `badge`,
`tooltip`, `progress`, `image`); o oitavo papel dessa versão,
`menu-item`, está na tabela de famílias acima porque é operado.

<!-- u d6c1e7b3214b | 62 6.1 Event detail shape | heading -->
### 6.1 Forma do detalhe do evento

<!-- u 963657156129 | 62 6.1 Event detail shape | prose -->
O detalhe de todo evento carrega o campo canônico de id, mais `plugin`:

<!-- u 1c1a163a8447 | 63 6.2 Emitting from a host handler | heading -->
### 6.2 Emitir de um handler do host

<!-- u e16fdbe62bd6 | 63 6.2 Emitting from a host handler | prose -->
Um handler de clique DEVE emitir o evento de sucesso correspondente
depois do seu efeito síncrono:

<!-- u 495a09517d94 | 63 6.2 Emitting from a host handler | prose -->
Se o trabalho for assíncrono, emita depois da resolução. Se o trabalho
falhar, emita `nac:action:failed` com `{detail: {plugin, action_id,
error: <message>}}`.

<!-- u 6edbabccfab8 | 63 6.2 Emitting from a host handler | prose -->
O runtime v2.2 vai fornecer `NAC.bindAction(el, handler, ctx)`, que
envolve `addEventListener` e emite automaticamente.

<!-- u 7160fc51611b | 64 6.3 Why not use the click event itself? | heading -->
### 6.3 Por que não usar o próprio evento de clique?

<!-- u 1baa670f9949 | 64 6.3 Why not use the click event itself? | prose -->
Um evento `click` do DOM dispara antes de o handler rodar. O contrato
do NAC3 precisa saber quando o **efeito terminou**, não quando o
clique começou. Daí a família de eventos separada.

<!-- u 28fa675f88b7 | 65 6.4 The complete event vocabulary (v2.8) | heading -->
### 6.4 O vocabulário completo de eventos (v2.8)

<!-- u ec9318016d0c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Até a v2.7 este documento nomeava **16** eventos e o runtime de
referência emitia **121**. Os outros 105 eram sinais que o sistema
produzia e que nenhum consumidor podia conhecer lendo a especificação
-- apenas lendo a implementação, que é a única coisa que um protocolo
existe para tornar desnecessária.

<!-- u 8dd88b44663e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
As tabelas abaixo são todo o vocabulário. São normativas no mesmo
sentido que a seção 1: um evento que o runtime de referência emite e
esta seção não nomeia é um defeito, e
`scripts/check-event-vocabulary.mjs` recusa o build quando isso
acontece -- nas duas direções, então um nome retirado do código
também não pode ficar declarado aqui.

<!-- u 9540dcd16d67 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Três convenções, ditas uma vez porque se repetem:

<!-- u a0c17a3b6c6a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
- **Uma conclusão não é um estado.** `nac:carousel:advanced` diz que
  um verbo terminou; `nac:carousel:slide_changed` diz que a vista se
  moveu, e dispara sozinho quando o autoplay roda. Só o primeiro é
  algo que um agente pode esperar.
- **Quatro pares são duplicados, mantidos de propósito.** Cada par
  abaixo marca uma grafia como **canônica** e mantém a outra sendo
  emitida, porque as duas foram publicadas e um listener pode estar
  preso a qualquer uma delas. A promessa 2 da seção 12 é por que não
  são apagadas.
- **Um nome de dois segmentos não é membro de uma família.** Fala do
  runtime ou da página e não de um elemento, então não tem família a
  que pertencer.

<!-- u 98043a420ee9 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`action` -- o contrato por omissão**

<!-- u f5d9948c5ce3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
A família com a qual todo `action` e todo `button` responde. `requested` e `dispatching` são as duas metades da chamada saindo; `succeeded` e `failed` são o efeito aterrissando. Um hospedeiro que emite `nac:action:confirmed` resolveu um portão de confirmação (seção 5.1.4).

<!-- u a643539c348d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:action:requested` | Um verbo foi pedido. Emitido antes de qualquer efeito; aqui é onde um hospedeiro valida uma carga útil. |
| `nac:action:dispatching` | O pedido passou pela validação e está a caminho do handler do hospedeiro. |
| `nac:action:succeeded` | O efeito aconteceu. O evento de conclusão de `action` e de `button`. |
| `nac:action:failed` | O efeito não aconteceu. Carrega o motivo. |
| `nac:action:confirmed` | Um portão de confirmação diante de uma ação foi resolvido pela afirmativa. |

<!-- u eec05ae7e5b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`command` -- o que o próprio runtime recusou**

<!-- u b09d48d83b89 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Estes não vêm de um widget: o runtime os emite sobre seus próprios verbos, para que uma falha silenciosa possa ser ouvida em vez de apenas lançada (v1.8).

<!-- u c9343a846923 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:command_pending` | Um verbo foi aceito e ainda não resolveu. |
| `nac:command_done` | Um verbo resolveu. |
| `nac:command_failed` | Um verbo recusou depois de chegar ao seu alvo. |
| `nac:command_rejected` | Um verbo foi recusado antes de chegar a um alvo (não encontrado, oculto, desabilitado, com portão). |
| `nac:command:failed` | A grafia de três segmentos de `nac:command_failed`, emitida junto com ela desde a v1.8 para listeners que filtram por família. |
| `nac:command:rejected` | A grafia de três segmentos de `nac:command_rejected`. |

<!-- u 2bd4ba2b70c3 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`field` e os controles de valor**

<!-- u 55bb0f4b3111 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Um único evento para uma mudança de valor, qualquer que seja o controle. Um `slider` tem o seu porque o valor é contínuo e o hospedeiro pode agrupá-los.

<!-- u 6e72b83701cd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:field:changed` | O valor de um `field`, um `option`, um `combobox` ou um `listbox` mudou. |
| `nac:slider:value_changed` | O valor de um `slider` mudou. |
| `nac:tags:added` | Uma etiqueta foi acrescentada a um campo de vários valores. |
| `nac:tags:removed` | Uma etiqueta foi removida de um campo de vários valores. |

<!-- u fed6f3bf105a | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`richtext` -- editar sem mudar um valor**

<!-- u 789a25253586 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Formatar não é digitar: o documento mudou de forma, não de conteúdo. `format_applied` é a conclusão canônica de um clique sobre um `richtext`; `formatted` é mantido porque foi publicado primeiro e um listener pode estar preso a ele.

<!-- u fe4d3ced6936 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:richtext:format_applied` | Uma operação de formato se completou. **Canônico.** |
| `nac:richtext:formatted` | Grafia obsoleta de `format_applied`, ainda emitida. |
| `nac:richtext:link_inserted` | Um link foi inserido. |
| `nac:richtext:mention_picked` | Uma menção foi escolhida no seletor do editor. Isso é uma resolução de opções acontecendo enquanto se digita (seção 5.1.3). |

<!-- u c934896bcd72 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tab`, `step`, `accordion` e `section` -- revelação progressiva**

<!-- u 16eb7ed9b1fd | 65 6.4 The complete event vocabulary (v2.8) | prose -->
As três famílias cujo controle estava declarado e cujo conteúdo não esteve até a v2.8. `section:reached` é o único que dispara sem ninguém operar nada: significa que um scroll trouxe um landmark à vista.

<!-- u 6a39462f52af | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:tab:activated` | Uma aba foi ativada. O evento de conclusão de `tab`. |
| `nac:tab:changed` | A aba ativa de um `tablist` mudou, inclusive quando o hospedeiro a mudou por conta própria. |
| `nac:tab:activation_failed` | Uma aba recusou a ativação. O evento de falha de `tab`. |
| `nac:step:advanced` | Um assistente avançou. |
| `nac:step:back` | Um assistente retrocedeu. |
| `nac:step:completed` | O último passo de um `stepper` foi completado. |
| `nac:accordion:expanded` | Uma `accordion-section` abriu. |
| `nac:accordion:collapsed` | Uma `accordion-section` fechou. |
| `nac:section:expanded` | Uma `section` recolhível abriu. |
| `nac:section:collapsed` | Uma `section` recolhível fechou. |
| `nac:section:reached` | Uma `section` entrou na vista. Estado, não conclusão: ninguém pediu. |

<!-- u 2f670fecb192 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`table` e `dt` -- a superfície de tabela de dados**

<!-- u 7a75131a81c0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:table:*` são as três conclusões que um cabeçalho de coluna ou um paginador produz. Os onze `nac:dt:*` são a superfície de tabela editável da 2.1 e falam do *modelo*, não de um clique: um agente que edita uma célula tem de poder distinguir uma edição validada de uma confirmada.

<!-- u ea215cc6f03d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:table:sort_changed` | A ordenação de uma coluna mudou. O evento de conclusão de `sort-control`. |
| `nac:table:filter_changed` | O filtro de uma coluna mudou. O evento de conclusão de `filter-control`. |
| `nac:table:page_changed` | A página de uma tabela paginada mudou. O evento de conclusão de `pagination-item`. |
| `nac:dt:registered` | Uma tabela de dados foi registrada no runtime. |
| `nac:dt:unregistered` | Uma tabela de dados foi removida. |
| `nac:dt:cell_edited` | Uma célula tomou um valor novo no buffer de edição. Ainda não confirmado. |
| `nac:dt:validation_failed` | O validador da tabela recusou uma edição; o buffer continua com o valor antigo. |
| `nac:dt:committed` | O buffer de edição foi escrito ao fundo. |
| `nac:dt:discarded` | O buffer de edição foi descartado sem escrever. |
| `nac:dt:row_added` | Uma linha foi acrescentada. |
| `nac:dt:row_removed` | Uma linha foi removida. |
| `nac:dt:selection_changed` | As linhas selecionadas mudaram. |
| `nac:dt:aggregate_changed` | Um agregado do pé foi recalculado. |
| `nac:dt:matrix_cell_set` | Uma célula de uma tabela em forma de matriz tomou um valor. |

<!-- u 62142f707d31 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`map` -- seis eventos para uma superfície sem DOM dentro**

<!-- u 2d51fc9db1a2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`marker_selected` é a conclusão canônica de um clique sobre um `map-marker`; `marker_clicked` é mantido porque foi publicado primeiro. `moved` e `zoom_changed` são estado e chegam sem ninguém operar um elemento, que é por isso que um agente não deve tratar duas leituras de um mapa como comparáveis (seção 15.12).

<!-- u 2a427fbf119e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:map:marker_selected` | Um marcador passou a ser a seleção. Conclusão **canônica** de `map-marker`. |
| `nac:map:marker_clicked` | Grafia obsoleta de `marker_selected`, ainda emitida. |
| `nac:map:layer_toggled` | Uma `map-layer` foi ligada ou desligada. Conclusão de `map-layer`. |
| `nac:map:focused` | O mapa se centrou em algo que lhe pediram focar. |
| `nac:map:moved` | O visor se moveu. Estado. |
| `nac:map:zoom_changed` | O nível de zoom mudou. Estado. |

<!-- u a6765a36ee18 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`chart` -- ler, não apertar**

<!-- u 25c64e6fac8d | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:chart:series_toggled` | Uma `chart-series` foi mostrada ou oculta. Conclusão de `chart-series`. |
| `nac:chart:filtered` | Os dados do gráfico foram filtrados. |
| `nac:chart:data_loaded` | Chegaram dados novos. Todo `chart-point` lido antes deste evento está velho. |

<!-- u 4212df6c4f1e | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`calendar`**

<!-- u af0036f71488 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
A mesma forma que o mapa: um par duplicado, e um evento que fala de toda a vista e não de um elemento.

<!-- u d88d48792350 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:calendar:event_selected` | Um `calendar-event` passou a ser a seleção. Conclusão **canônica** de `calendar-event`. |
| `nac:calendar:event_clicked` | Grafia obsoleta de `event_selected`, ainda emitida. |
| `nac:calendar:date_selected` | Uma data foi selecionada. |
| `nac:calendar:view_changed` | O calendário mudou de vista (mês / semana / dia). Estado do `calendar`, não de um elemento. |

<!-- u 914354a6f318 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`tree`**

<!-- u f8ef65687534 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`invalidated` é o que é fácil de interpretar mal: é uma invalidação de cache, não um sucesso. Um agente que o lê como uma conclusão acredita que algo terminou quando nunca começou.

<!-- u f29618dadfae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:tree:selected` | Um `tree-node` passou a ser a seleção. Conclusão de `tree-node`. |
| `nac:tree:expanded` | Um nó abriu; seu `tree-children` já é operável. |
| `nac:tree:collapsed` | Um nó fechou; seu `tree-children` está no DOM e não é operável. |
| `nac:tree:invalidated` | A forma em cache da árvore já não é válida. **Não é uma conclusão.** |

<!-- u 96ab1c312c1f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`timeline` -- os dois eventos que impedem um agente de relatar uma página como se fosse o registro inteiro**

<!-- u 727524d38e96 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:timeline:loaded` | Chegou a primeira página de uma timeline. |
| `nac:timeline:loaded_more` | Chegou mais uma página. Enquanto este evento ainda puder disparar, o registro está incompleto. |

<!-- u 18e088ed7410 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`carousel` -- a única família em que o protocolo fala do tempo**

<!-- u 870038005009 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`advanced` e `slide_changed` não são o mesmo evento com dois nomes, e esta é a distinção que faz valer a pena manter o par: um é *o verbo se cumpriu*, o outro é *o estado se moveu*, e o estado se move sozinho quando o autoplay está rodando.

<!-- u 90c52ab3592c | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:carousel:advanced` | Um carousel avançou porque lhe pediram. O verbo se cumpriu. |
| `nac:carousel:slide_changed` | O slide visível mudou, inclusive se mudou sozinho. Conclusão de `carousel-slide`. |
| `nac:carousel:autoplay_paused` | O autoplay parou. Daqui em diante uma leitura do carousel continua verdadeira. |
| `nac:carousel:autoplay_resumed` | O autoplay voltou a rodar. Daqui em diante não continua. |

<!-- u b6f044c715f2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`toast`, `banner` -- o que o agente não pediu**

<!-- u 95ad2eeff9b8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`shown` é a aparição canônica; `fired` é mantido porque foi publicado primeiro e é emitido no momento da chamada e não no da pintura.

<!-- u c388c1490f9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:toast:shown` | Um `toast` apareceu. **Canônico.** |
| `nac:toast:fired` | Um toast foi pedido. Obsoleto como sinal de aparição, ainda emitido. |
| `nac:toast:dismissed` | Um toast foi embora, por clique ou por tempo. Conclusão de `toast`. |
| `nac:banner:dismissed` | Um `banner` foi descartado. Conclusão de `banner`. |

<!-- u f505a4f04265 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drawer`, `editor`, `plugin` -- contêineres abrindo e fechando**

<!-- u da58ee8846a6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
`nac:drawer:peek` é o único estado intermediário de contêiner que o protocolo tem: nem aberto nem fechado. O que é operável nesse estado é declarado pelo hospedeiro, com `undrivable_until` (seção 19.1).

<!-- u 7de51fb7e1d6 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:drawer:opened` | Um `drawer` abriu. |
| `nac:drawer:closed` | Um `drawer` fechou. |
| `nac:drawer:peek` | Um drawer está parcialmente aberto. |
| `nac:editor:opened` | O editor de campo da seção 5.1.3 abriu. |
| `nac:editor:closed` | O editor de campo fechou. |
| `nac:plugin:opened` | Uma superfície de plugin abriu. |
| `nac:plugin:closed` | Uma superfície de plugin fechou. |
| `nac:plugin:minimized` | Uma superfície de plugin foi minimizada. |
| `nac:plugin:maximized` | Uma superfície de plugin foi maximizada. |
| `nac:plugin:restored` | Uma superfície de plugin voltou ao seu tamanho anterior. |
| `nac:plugin:reset` | Uma superfície de plugin foi devolvida ao seu estado inicial. |
| `nac:plugin:invalidated` | Uma superfície de plugin declarou velha a sua descrição em cache. |
| `nac:plugin:invoked` | Um primitivo da seção 15 foi invocado sobre um plugin registrado. |
| `nac:plugin:read` | Um `read` da seção 15 resolveu. |
| `nac:plugin:event` | Um `subscribe` da seção 15 entregou um evento. |

<!-- u a554b22888ee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Os três últimos são compostos no momento de emitir
(`'nac:plugin:' + kind`) e não são escritos como literais, então uma
varredura das constantes de texto do runtime não consegue vê-los. Nove
nomes desta seção são assim -- estes três mais a família
`nac:authority:*` e `nac:action:confirmed`.
`scripts/check-event-vocabulary.mjs` não carrega uma lista deles: lê
as variantes nos lugares onde os três emissores que os compõem são
chamados, então um novo não consegue escapar de um lacre mecânico por
ser dinâmico.

<!-- u a08c1b7a1c38 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`confirm` -- o portão diante de uma ação destrutiva**

<!-- u 5b4d3bb9006b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:confirm:requested` | Uma confirmação foi pedida; um `confirm-dialog` é agora a superfície. |
| `nac:confirm:confirmed` | Tomou-se o ramo afirmativo. |
| `nac:confirm:cancelled` | Tomou-se o ramo negativo. Evento de falha de `confirm-button`. |
| `nac:confirm:resolved` | O portão fechou, por qualquer dos dois ramos. Conclusão de `confirm-button`. |
| `nac:action:confirm:requested` | Abriu-se um portão de confirmação diante de uma ação nomeada (família da v1.9, quatro segmentos). |
| `nac:action:confirm:granted` | O portão foi concedido. |
| `nac:action:confirm:denied` | O portão foi negado. |

<!-- u 660f08bf48ae | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`drag` -- os quatro eventos de `NAC.drag_drop()`**

<!-- u 18fad47cf9bc | 65 6.4 The complete event vocabulary (v2.8) | prose -->
O verbo está documentado desde a 1.6.2 e seus eventos não estavam. Os quatro falam do mesmo gesto e só os dois últimos são terminais.

<!-- u d2fac91e34be | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:drag:started` | Um `draggable` foi levantado. |
| `nac:drag:over` | O ponteiro está sobre um `drop-target` que aceitaria o soltar. |
| `nac:drag:dropped` | O soltar aconteceu. Terminal. |
| `nac:drag:cancelled` | O gesto terminou sem soltar. Terminal. |

<!-- u bd99c941e354 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**`list` -- o evento de `NAC.reorder()`**

<!-- u dd7a141639d1 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:list:reordered` | Uma `list` tomou uma ordem nova. Carrega o índice que foi realmente aplicado, que não é necessariamente o que foi pedido (seção 5.1). |

<!-- u 71c592c19a9b | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Navegação e foco**

<!-- u a145550e3a3f | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:breadcrumb:navigated` | Um `breadcrumb-item` foi seguido. Conclusão de `breadcrumb-item`. |
| `nac:focus:moved` | O runtime moveu o foco (seção 17). |
| `nac:state:changed` | Um valor de `data-nac-state` mudou sobre um elemento endereçável. |
| `nac:mode:requested` | Pediu-se uma mudança de modo definida pelo hospedeiro. |
| `nac:authority:requested` | Pediu-se um passo de autoridade elevada (seção 5.1.7). |
| `nac:authority:granted` | O escopo foi concedido. Um `high` concedido satisfaz `medium` e `low`; um `low` concedido não satisfaz nenhum dos dois mais altos. |
| `nac:authority:denied` | O escopo foi recusado. |
| `nac:authority:revoked` | Um escopo concedido antes foi retirado. Idempotente: revogar o que nunca foi concedido não emite nada. |
| `nac:authority:expired` | Um escopo concedido chegou ao seu limite de tempo. Este chega sem ninguém fazer nada, então um agente que armazenou uma capacidade tem de escutá-lo. |

<!-- u 695a818312d8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Ciclo de vida do próprio runtime**

<!-- u f1475a0bf694 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Nomes de dois segmentos, e é de propósito: não falam de nenhum elemento, então não há família onde colocá-los.

<!-- u 4160e0283fee | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:installed` | O runtime se instalou na página. |
| `nac:v2_installed` | O módulo de extensões v2 se instalou. |
| `nac:registered` | Um manifesto foi registrado. |
| `nac:locale_changed` | O idioma ativo mudou (seção 4.3). |
| `nac:role_registered` | Um hospedeiro declarou um papel do escopo da página com `NAC.register_role()` (seção 1.4). Deste evento em diante, esse papel resolve. |
| `nac:completion_event_declared` | Um hospedeiro declarou qual evento confirma um papel canônico que não tem nenhum, com `NAC.declare_completion_event()` (seção 1.4.1). Deste evento em diante, `click()` sobre esse papel espera o declarado. |
| `nac:source_changed` | A fonte de procedência para as ações sintéticas mudou (seção 15.7). |
| `nac:fatal` | O runtime chegou a um estado do qual não vai continuar. |

<!-- u db0f499ca481 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Avisos de resolução -- o protocolo delatando a página**

<!-- u 7b7e083164f8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Estes são os que devem ser lidos junto com uma corrida de conformidade: cada um é o runtime dizendo que conseguiu responder, e que a resposta se apoiou em algo que a página deveria consertar.

<!-- u 5522a8d4e140 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:duplicate_warn` | Dois elementos carregavam o mesmo `data-nac-id`; usou-se o primeiro na ordem do documento. |
| `nac:depth_warn` | A resolução cruzou mais níveis de aninhamento do que o protocolo espera. |
| `nac:disambiguation_requested` | Um nome coincidiu com mais de um elemento e o runtime se recusou a escolher (seção 5.4). |
| `nac:autoregister_orphan_warn` | Um elemento se autorregistrou porque nenhum manifesto o reclamou. |
| `nac:adopt_failed` | Um elemento não pôde ser adotado dentro de um manifesto. |
| `nac:autoregister_role_underivable` | Nenhum papel declarado pôde ser derivado para um elemento, portanto nenhum foi escrito (seção 1). |
| `nac:i18n_skipped` | Um rótulo não foi traduzido porque faltava sua entrada de catálogo (seção 4.3). |
| `nac:virtual_resolver_slow` | Um resolvedor de superfície virtualizada demorou mais que seu orçamento (seção 15.12). |

<!-- u 5ae7feeef364 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Shadow DOM**

<!-- u eb81b979b6b2 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:shadow_blocked` | A resolução parou em uma raiz shadow fechada que não havia oferecido exposição (seção 5.1.6). |
| `nac:shadow_depth_exceeded` | O aninhamento de shadow passou do limite configurado. |
| `nac:shadow_protocol_violation` | Uma raiz shadow expôs algo que o protocolo não permite. |

<!-- u c2c2294dccbe | 65 6.4 The complete event vocabulary (v2.8) | prose -->
**Entre quadros**

<!-- u c7872622fbe0 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
Sete eventos para uma única pergunta: o documento daquele quadro fala este protocolo, e é possível confiar no que ele afirma (seção 7).

<!-- u 1c49b1833dc8 | 65 6.4 The complete event vocabulary (v2.8) | prose -->
| Evento | O que significa |
|-------|---------------|
| `nac:iframe_describe_received` | Um documento enquadrado respondeu a um pedido de descrição. |
| `nac:iframe_handshake_timeout` | Um documento enquadrado não respondeu a tempo. |
| `nac:iframe_version_mismatch` | Um documento enquadrado roda uma versão diferente do protocolo. |
| `nac:iframe_untrusted` | Chegou uma mensagem de uma origem que não está na lista de confiança. |
| `nac:iframe_signature_missing` | Chegou uma afirmação enquadrada sem assinatura onde uma é exigida. |
| `nac:iframe_signature_invalid` | Chegou uma afirmação enquadrada com uma assinatura que não verificou. |
| `nac:iframe_no_secret_at_nac3` | Uma assinatura não pôde ser verificada porque não havia nenhum segredo registrado. |

<!-- u 8c146906a8b5 | 66 7. Provenance | heading -->
## 7. Procedência

<!-- u cda1f0fe1033 | 67 7.1 isTrusted | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 67 7.1 isTrusted | prose -->
`event.isTrusted` vale `true` para cliques iniciados por uma pessoa
(mouse real, tecla real, ativação por leitor de tela) e `false` para
cliques sintetizados (`element.click()`, o dispatchEvent de um
MouseEvent construído à mão, automação).

<!-- u a62b76a788d4 | 67 7.1 isTrusted | prose -->
O NAC3 DEVE expor isso em `event.detail.is_trusted` dentro do evento de
sucesso. Hosts que executam ações sensíveis por segurança (pagamento,
exclusão) PODEM exigir `is_trusted === true` e recusar cliques
sintéticos. A demo de referência `example-v20-full.php` inclui um par
de botões (`v20_panel.istrusted_real` e `v20_panel.istrusted_fake`)
que demonstra a distinção.

<!-- u 99edfdf1816d | 68 7.2 HMAC-signed manifests | heading -->
### 7.2 Manifestos assinados com HMAC

<!-- u eaddcc19c68b | 68 7.2 HMAC-signed manifests | prose -->
Um manifesto PODE carregar um bloco `provenance`:

<!-- u a1e273bf09d9 | 68 7.2 HMAC-signed manifests | prose -->
O runtime calcula o HMAC esperado sobre uma serialização estável do
manifesto (excluindo a própria assinatura) e recusa manifestos cuja
assinatura não casa. Usado por implantações multi-inquilino para
impedir que um inquilino falsifique o manifesto de outro.

<!-- u 42eadfcaf1d4 | 69 7.3 Threat model | heading -->
### 7.3 Modelo de ameaças

<!-- u e7fda825444a | 69 7.3 Threat model | prose -->
Veja `SECURITY.md` para o modelo de ameaças completo. A versão curta:

<!-- u e1934c89ce6b | 69 7.3 Threat model | prose -->
- O NAC3 não autentica o **usuário**. Esse é o trabalho da sua camada
  de autenticação.
- O NAC3 autentica o **manifesto** (HMAC).
- O NAC3 distingue cliques reais de cliques sintetizados (isTrusted),
  para que um host possa recusar os últimos em verbos sensíveis.
- O NAC3 não protege contra um agente malicioso rodando com o acesso do
  usuário. Tal agente pode fazer tudo o que o usuário pode.

<!-- u 4f92477e8bbc | 70 8. Conformance levels | heading -->
## 8. Níveis de conformidade

<!-- u f5b96249fe7b | 70 8. Conformance levels | prose -->
Um nível se escreve **NAC3 Conformance Level 1**, **2** ou **3**. O
nome de um nível não é o nome do protocolo: um validador, um relatório
ou uma afirmação de conformidade DEVE citar um nível pelo identificador
`nac3-conformance-level-<1|2|3>` publicado em
`api/latest/levels.json`, nunca por um nome de exibição. A seção 8.1
registra os nomes que estes níveis carregavam antes da 2.5.0.

<!-- u d73a01bfbec7 | 70 8. Conformance levels | prose -->
Uma página está em **NAC3 Conformance Level 1** se:

<!-- u c1930925a457 | 70 8. Conformance levels | prose -->
- Todo widget clicável que um agente deveria conseguir operar carrega
  `data-nac-id` e `data-nac-role`.
- Todo elemento com `data-nac-role="action"` dispara
  `nac:action:succeeded` depois do seu efeito -- **exceto quando esse
  efeito é uma navegação que descarrega o documento**, onde não existe
  “depois”: não resta ninguém para emitir o evento nem ninguém para
  escutá-lo. Um elemento assim PODE emitir ANTES de navegar, que é o
  que permite a um agente esperar uma confirmação, e um validador DEVE
  reportar os que não o fazem como navegantes, não como falhos. (Até a
  2.6 este ponto não trazia a exceção, então uma página cujas ações
  são links `<a href>` simples não podia alcançar o nível 1 de forma
  alguma -- 31 das 39 ações da página inicial deste próprio projeto são
  esses links. O validador de referência já os separava e respondia
  `unverified`; o que faltava era a frase. Auditoria N-38, fechada na
  2.7.0.)
- A página registra ao menos um manifesto de plugin via
  `NAC.register()`.
- `NAC.click(id)` funciona para cada id anunciado.

<!-- u 8fea90259550 | 70 8. Conformance levels | prose -->
Uma página está em **NAC3 Conformance Level 2** se, além disso:

<!-- u 5e795ab46846 | 70 8. Conformance levels | prose -->
- Declara a sua superfície EXPLICITAMENTE no manifesto em vez de
  deixá-la ser inferida do DOM, em qualquer uma das duas formas
  publicadas: `elements[]` com um `role` em cada entrada, que é a forma
  canônica da seção 4, ou os arranjos herdados `tabs[]` / `fields[]` /
  `actions[]`. (Até a 2.6 este ponto nomeava apenas os três arranjos
  herdados, então uma página escrita como a seção 4 documenta falhava
  o nível 2 tal como estava redigido -- incluindo a página inicial deste
  próprio projeto, cujos dois manifestos usam `elements[]`. Auditoria
  N-37, fechada na 2.7.0.)
- Fornece `label_i18n` cobrindo todas as 10 locales do NAC3 para cada
  rótulo visível ao usuário.
- Implementa as primitivas brownfield da v2.0: árvore de escopo,
  captura efêmera, autoRegister.watch.
- Passa `NAC.validate_global({probe: false})` com zero achados de
  severidade `error`.

<!-- u f9a2abaf6fbe | 70 8. Conformance levels | prose -->
Uma página está em **NAC3 Conformance Level 3** se, além disso:

<!-- u 31ae71ba8c81 | 70 8. Conformance levels | prose -->
- Carrega manifestos assinados com HMAC.
- Distingue `isTrusted` para os verbos sensíveis por segurança.
- Passa `NAC.validate_global({probe: true})` com zero achados.

<!-- u c76a5cbd0d90 | 70 8. Conformance levels | prose -->
A linha de comando do pacote NPM (`npx nac3 validate <url>`) informa o
nível mais alto que uma página alcança. (O pacote publica os binários
`nac3` e `nac`; os dois resolvem para a mesma linha de comando.)

<!-- u 45c18bc89776 | 71 8.1 Historical level names (v2.5) | heading -->
### 8.1 Nomes históricos dos níveis (v2.5)

<!-- u e497f12e1675 | 71 8.1 Historical level names (v2.5) | prose -->
Antes da 2.5.0 os três níveis se escreviam `NAC-1`, `NAC-2` e `NAC-3`.
Esses nomes estão a um hífen de distância do nome do protocolo, `NAC3`,
então "esta página é conforme NAC-3" não podia ser distinguido de "esta
página implementa NAC3", e um agente a quem se pedia informar um nível
não tinha nenhuma string sem ambiguidade para informar.

<!-- u 4da6a2838062 | 71 8.1 Historical level names (v2.5) | prose -->
Os nomes antigos seguem legíveis como apelidos históricos:
`api/latest/levels.json` publica cada um como `legacy_display_name` ao
lado do nível a que pertencia, para que um documento escrito antes da
2.5.0 ainda possa ser mapeado para um nível. Eles NÃO são normativos.
Texto novo, saída de validador e afirmações de conformidade usam o
número do nível ou o identificador publicado.

<!-- u 25cf5f341851 | 72 9. Versioning | heading -->
## 9. Versionamento

<!-- u f434370102cd | 72 9. Versioning | prose -->
O NAC3 segue o semver:

<!-- u 21961e924493 | 72 9. Versioning | prose -->
- Salto **maior**: mudança incompatível na API pública ou nos formatos
  de fio. Quem adota edita código.
- Salto **menor**: funcionalidades novas, compatíveis com o anterior. O
  código antigo continua funcionando.
- Salto de **correção**: correções de defeito, mudanças só de
  documentação.

<!-- u 354961fe88c7 | 72 9. Versioning | prose -->
Política de obsolescência: uma funcionalidade marcada `@deprecated` na
versão `X.Y.0` não é removida antes de `(X+1).0.0`. As notas de cada
versão documentam toda remoção explicitamente.

<!-- u 6040a078d2c9 | 72 9. Versioning | prose -->
A versão do pacote NPM espelha a versão da especificação:
`@nac3/runtime@X.Y.Z` implementa o NAC3 vX.Y, com Z revisões de
correção em cima. O exemplo está escrito com marcadores de propósito:
uma versão concreta nesta frase fica velha na versão seguinte, e este
documento carregava `2.1.3` muito depois de o pacote ter avançado.

<!-- u db4793e191d0 | 73 9.1 Prereleases and dist-tags | heading -->
### 9.1 Pré-versões e dist-tags

<!-- u c525c183f446 | 73 9.1 Prereleases and dist-tags | prose -->
Uma versão com cauda de pré-versão (`-alpha.N`, `-beta.N`, `-rc.N`)
**não** é uma versão publicada desta especificação. Ela existe para que
uma mudança possa ser exercitada antes de ser prometida.

<!-- u 06f01c7dd1c2 | 73 9.1 Prereleases and dist-tags | prose -->
- **`latest` aponta sempre e somente para uma versão estável.** Um
  `npm install @nac3/runtime` sem tag DEVE resolver para uma versão sem
  cauda de pré-versão. Quem adota e instala o padrão nunca recebe uma
  pré-versão por acidente.
- **Pré-versões são publicadas sob a sua própria dist-tag** (`alpha`,
  `beta`, `rc`). Aderir é explícito: `npm install
  @nac3/runtime@alpha`.
- **Nada numa pré-versão é uma promessa.** Qualquer superfície
  introduzida numa delas pode mudar ou desaparecer antes da versão
  estável que a carregue. As garantias de estabilidade da seção 10 e as
  garantias de códigos de achado da seção 12 começam na versão estável.
- **Pré-versões nunca são despublicadas** e nunca são re-etiquetadas
  como `latest` retroativamente. O registro do que foi publicado
  permanece legível.

<!-- u 5ff3ab15b820 | 73 9.1 Prereleases and dist-tags | prose -->
A versão autoritativa do runtime de referência é a constante
`NAC.version` em `js/nac.js`, e ela é publicada como dado:
`api/latest.json` carrega um ponteiro `stable` e um `prerelease`
separados (qualquer um dos dois pode ser `null`), e todo artefato
publicado carrega o seu próprio campo `channel`. Um consumidor que
exige um contrato estável lê um campo e recusa, sem nenhuma string de
versão para parsear e nenhuma tag em que confiar.

<!-- u 5f55983494b3 | 74 10. Validators | heading -->
## 10. Validadores

<!-- u 2f3408ca1b03 | 75 10.1 Runtime: `NAC.validate_global()` | heading -->
### 10.1 Runtime: `NAC.validate_global()`

<!-- u ace4de89e478 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Percorre o DOM vivo + os manifestos registrados e devolve um **objeto
de grupos nomeados**: um grupo por condição, cada um um array de
achados. Desde a 2.5.0 cada achado de cada grupo carrega `code` e
`severity`, então uma integração de CI pode travar por um código sem
parsear uma mensagem:

<!-- u b70bb1413747 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
Os códigos, sua severidade e o que fazer com cada um são
publicados como dado em `api/latest/findings.json`, sob
`global_buckets`. Os códigos de constatação são estáveis entre
releases de correção; códigos novos só em saltos menores, e um código
nunca é reutilizado para outra condição (seção 12, promessa 4). Os
quatro últimos chegaram na 2.7.0 e só são reportados quando se pede
ao validador que sonde.

<!-- u 192d0942f2ba | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**`gated` não é um balde de constatações.** Um elemento que declara o
que o abre está cumprindo o contrato, não o quebrando, então `gated`
fica fora de `ok`, de `has_errors` e do limiar de "zero
constatações" do nível de conformidade 3 (seção 8). É reportado
porque um agente que lê um relatório de validação é justamente quem
precisa saber que um id que ele vê exige que antes se abra um painel.

<!-- u ffa48b4fd1d1 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**A opção `probe` (2.7.0).** `probe: false` é o padrão e é tudo o que
a 2.5 fazia: comparar os manifests registrados contra os ids
presentes no DOM, que é uma comparação entre duas listas.
`probe: true` pergunta também se cada elemento declarado pode ser
OPERADO, e essa pergunta é o que os dois grupos novos respondem:
`ambiguous` -- o mesmo id em mais de um nó, de modo que `find()` o
resolve pela ordem do documento e reordenar a marcação muda o que um
agente faz -- e `unreachable` -- montado, mas atrás de
`aria-hidden="true"`, atrás de `inert`, ou não exibido, que é
exatamente o que `NAC.click()` recusa com `NacError('hidden')`.
Sondar lê o DOM e o estilo computado; não clica em nada e não muta
nada. Até a 2.6 o runtime de referência declarava esta função SEM
PARÂMETROS e ignorava `probe` por completo, então a verificação de
nível 3 da seção 8 era a de nível 2 com um limiar mais estrito em vez
da inspeção mais profunda que a frase sugere (auditoria N-35, fechada
na 2.7.0).

<!-- u ab93934bfc7f | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**As versões anteriores à 2.5.0 não prendiam nenhum código a estes
grupos**, e esta seção descrevia um array plano de achados que o
runtime de referência nunca devolveu (auditoria N-14, N-34).

<!-- u 656369a32729 | 75 10.1 Runtime: `NAC.validate_global()` | prose -->
**Mudança de comportamento na 2.5.0 (auditoria N-33).** Antes da 2.5.0
o coletor por trás deste validador lia apenas os grupos legados do
manifesto (`actions`, `fields`, `tabs`, `kpis`, `charts`, com chave
`nac_id`) e nunca a forma canônica `elements: [{ id }]` da seção 4.
Contra um manifesto escrito da maneira documentada, portanto, ele
informava `total_ids: 0`, listava cada elemento declarado como órfão,
não conseguia informar uma duplicata, um id não montado nem uma
violação de convenção de modo algum, e ainda respondia `ok: true`. Da
2.5.0 em diante as duas formas são lidas. Um host que travava a sua CI
em `has_errors` pode ver a sua primeira falha depois de atualizar: esse
é um verdadeiro positivo que sempre estava lá, não uma regra nova.

<!-- u 8cb460800177 | 76 10.2 CLI: `npx nac3 validate <target>` | heading -->
### 10.2 CLI: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Envolve o `validate_global` mais um lint estático de coerência entre
HTML e manifesto. Códigos de saída:

<!-- u 54affecdb5b9 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
- `0` -- nenhum achado de severidade >= ao limiar configurado.
- `1` -- há achados.
- `2` -- o próprio alvo não pôde ser carregado.

<!-- u 62c5dfe68407 | 76 10.2 CLI: `npx nac3 validate <target>` | prose -->
Útil em CI: `npx nac3 validate ./dist/index.html --severity=error`. O
pacote expõe a CLI sob dois nomes de binário, `nac3` e `nac`; use o que
não colidir com outra ferramenta no seu PATH.

<!-- u 01fa36c8d26c | 77 11. The system around NAC3 | heading -->
## 11. O sistema em torno do NAC3

<!-- u 7ad464281bfd | 77 11. The system around NAC3 | prose -->
O NAC3 é uma camada de contrato. Para transformar uma página conforme
ao NAC3 num aplicativo conduzido por voz, você também precisa de:

<!-- u 10116f319016 | 77 11. The system around NAC3 | prose -->
1. **Uma fonte de voz para texto** (o SpeechRecognition do navegador, a
   API do Whisper, etc).
2. **Um intermediário LLM** que toma o texto do usuário + o retrato que
   o `NAC.describe()` dá da página + uma dica de i18n e emite ações
   estruturadas: `[{kind: 'click', nac_id: 'X'}, {kind: 'fill',
   nac_id: 'Y', value: 'Z'}]`. Veja `guides/LLM_WIRING.md`.
3. **Um cliente de chat** que sustenta a conversa e despacha as ações.
   A referência é `js/nac-chat-client.js`.
4. **Um destino de texto para voz** para as respostas faladas (o
   SpeechSynthesis do navegador, ElevenLabs, etc).

<!-- u 400f6554acb4 | 77 11. The system around NAC3 | prose -->
O NAC3 padroniza apenas a forma de entrada e saída do passo 2 (o
retrato do `NAC.describe()` + a forma das ações). Os passos 1, 3 e 4
ficam fora da especificação; cada um compõe o que quiser.

<!-- u 8fdddb8efd47 | 78 11.1 A screenless assistant routes through the intermed | heading -->
### 11.1 Um assistente sem tela se roteia pelo intermediário (v2.7)

<!-- u a1d3dbe29a30 | 78 11.1 A screenless assistant routes through the intermed | prose -->
Quem liga sem tela -- um IVR web, um assistente embutido num
dispositivo, um intérprete de voz sem nenhuma página aberta -- usa as
mesmas quatro peças. Mudam exatamente duas coisas, e nenhuma delas é um
primitivo novo:

<!-- u 53c30ad543d7 | 78 11.1 A screenless assistant routes through the intermed | prose -->
1. **A entrada do passo 2 é o MANIFESTO.** Não há página a
   fotografar, então a instantânea de capacidades é
   `NAC.describePlugin(slug)` mais o estado declarado lido com
   `NAC.read` -- não `NAC.describe()`. As etiquetas, as dicas, os
   parâmetros e as unidades de 15.11 são o que torna essa instantânea
   falável, e é por isso que existem.
2. **O despachante usa `NAC.call` / `read` / `subscribe`** onde uma
   página teria usado `click` / `fill` / `tab`. Muda o verbo; o
   contrato não.

<!-- u 039f62950e37 | 78 11.1 A screenless assistant routes through the intermed | prose -->
A SAÍDA do passo 2 não muda: a mesma forma de intenção estruturada. Os
passos 1 e 4 -- o reconhecedor e o sintetizador -- continuam fora desta
especificação, e esta seção não os traz para dentro.

<!-- u 2c54f0c053b4 | 78 11.1 A screenless assistant routes through the intermed | prose -->
A aplicação do outro lado tem de estar no perfil sem tela (seção 19)
para que a chamada seja auditável: sem documento e sem canal de eventos
não há ninguém para receber a linha de procedência, e 19.4 recusa em
vez de agir sem testemunha.

<!-- u 6e0906f8770c | 78 11.1 A screenless assistant routes through the intermed | prose -->
Referência: `demos/v27-headless-voice/voice-broker.mjs`, cujo cabeçalho
diz qual das quatro peças um desdobramento substitui e qual ele
conserva. A decisão do dono D-26 (2026-11-25) escreveu esta porta; ela
existia antes, sem documentação.

<!-- u 9bd0d10006ac | 79 12. Stability guarantees | heading -->
## 12. Garantias de estabilidade

<!-- u d448e3d3251d | 79 12. Stability guarantees | prose -->
O que esta especificação promete:

<!-- u 299877632664 | 79 12. Stability guarantees | prose -->
1. O conjunto de papéis canônicos da seção 1 não vai encolher. PODEM
   ser acrescentados papéis novos em versões menores.
2. A família de eventos da seção 6 não vai ser renomeada. PODEM ser
   acrescentados eventos novos em versões menores.
3. Os verbos de `NAC.click`, `NAC.fill`, etc., não vão mudar de forma
   em versões menores. PODEM aparecer campos opcionais novos em `opts`.
4. Os códigos de achado do `validate_global` não vão ser reutilizados
   para condições diferentes entre versões menores. Desde a 2.5.0 cada
   grupo desse validador carrega um código, e todos são publicados com
   a sua severidade em `api/latest/findings.json`: comparando duas
   versões publicadas, um código reutilizado fica visível sem ler fonte
   nenhum.

<!-- u 7401ca7e951e | 79 12. Stability guarantees | prose -->
O que esta especificação NÃO promete:

<!-- u 0f44826d96f1 | 79 12. Stability guarantees | prose -->
1. A redação exata das mensagens de erro (são strings do catálogo de
   i18n; as localizações podem mudar).
2. A estratégia de DOM para encontrar elementos (`querySelector` hoje;
   mais adiante pode virar um índice mais rápido).
3. O arranjo interno do cache de manifestos. Trate os manifestos como
   de escrita apenas do lado do host, e de leitura apenas do lado do
   agente.

<!-- u a6934dd2b815 | 80 13. Open questions | heading -->
## 13. Perguntas abertas

<!-- u f9ce60b69c5c | 80 13. Open questions | prose -->
Elas são registradas **aqui**, nesta seção. Uma revisão anterior
intitulava isto "Perguntas abertas (registradas separadamente)" e nunca
dizia onde ficava esse "separadamente"; não havia nenhum outro
registro. Uma pergunta que chega a uma decisão sai da tabela abaixo e
entra na seção que ela afeta. Uma pergunta que se torna uma proposta
concreta recebe um RFC, e esses estão indexados em
[`rfcs/README.md`](rfcs/README.md), com o processo em
[`CONTRIBUTING.md`](CONTRIBUTING.md).

<!-- u dcb4765e57ff | 80 13. Open questions | prose -->
Cada linha carrega a versão em que foi avaliada por último, para que
quem lê consiga distinguir uma pergunta viva de uma abandonada.
**Nenhuma linha carrega uma versão-alvo**: uma promessa com data que
passa da data é pior do que uma sem data, que é o erro que a seção 5
cometia a respeito do `payload_schema`.

<!-- u 7ba7f85b6358 | 80 13. Open questions | prose -->
| Pergunta | Estado | Última avaliação | Como está |
|----------|-------|---------------|-----------------|
| O `data-nac-role="navigation"` deveria resolver alguma vez para uma aba? | **DECIDIDO: não** | v2.5 | Decidido na 2.2.0 e exigido desde então: um id com prefixo `tab.` e papel `navigation` levanta `tab_id_manifest_role_drift`, e com `STRICT_VALIDATION` (padrão `true` desde a 2.3.0) o `NAC.register` lança. O `tab_by_label` resolve abas apenas a partir de `m.tabs[]` e `elements[role=='tab']`. `navigation` é uma região de referência, nunca um painel alternável. Veja as seções 1 e 10. |
| O `NAC.click()` deveria aceitar ids relativos (por exemplo `'./save'`)? | **ABERTA, não implementada** | v2.5 | O resolvedor casa `data-nac-id` de forma exata e delimita por plugin: o ativo, ou o de `opts.plugin`. Essa delimitação já cobre o caso que a pergunta pedia (`NAC.click('save', {plugin:'invoice'})`), então a pressão por uma sintaxe relativa é baixa e nada está em andamento. Decidi-la significaria acrescentar uma gramática de caminhos à seção 2, onde os ids são declarados opacos para o runtime. |
| Os manifestos deveriam suportar herança / extensão entre plugins (um manifesto base estendido por um inquilino)? | **ABERTA, candidata para a próxima maior** | v2.5 | Não implementada. **Não confundir com a seção 15**, o "contrato de extensão de plugin": aquilo foi publicado na v2.5 e é um mecanismo de roteamento para o backend (`registerPlugin` / `call` / `read` / `subscribe`), não herança de manifestos. A pergunta aqui é sobre um manifesto derivar de outro, o que toca as regras de unicidade de id da seção 2 e é por isso que fica reservada para uma maior. |
| A exigência de `payload_schema` deveria ser formalizada e ativada? | **DECIDIDO: não -- fica informativo** | v2.7.0 | Decidido na 2.7.0 (D-15), depois de três releases aberta e sem data. Três razões, por peso. (1) Um agente não consegue distinguir um host que valida de um que não valida, então um esquema que ALGUNS runtimes exigem é pior do que um que nenhum exige: o agente tem que validar antes de enviar nos dois casos, que é o que a seção 5 já lhe diz. (2) Ativar a exigência tornaria candidato à rejeição, na atualização, cada manifest que já está em campo: o campo foi aceito e nunca verificado desde a 2.3, então o esquema de ninguém precisou estar certo. (3) A gramática é um subconjunto com forma de JSON-Schema justamente para que um runtime não precise trazer um validador; formalizá-la desfaz isso. Um host que quer validar a carga faz isso no seu ouvinte de `nac:action:requested`, onde além disso tem o contexto da aplicação que o esquema não tem. |
| Os achados do `validate_global()` deveriam carregar um código do catálogo publicado? | **DECIDIDO: sim, publicado na 2.5.0** | v2.5 | Cada item de cada grupo carrega `code` + `severity`, então a promessa 4 da seção 12 agora cobre um conjunto real em vez de um vazio. Os cinco códigos são publicados sob `global_buckets` em `api/latest/findings.json`, e o gerador os LÊ de um caso de teste que provoca cada grupo, em vez de escrevê-los à mão: a versão anterior escrevia `code: null` para um grupo que carregava código desde a 2.5.0 e publicava as duas afirmações no mesmo arquivo. Construir esse caso de teste é também o que encontrou a auditoria N-33: o validador não conseguia ver um manifesto escrito na forma canônica. Veja 10.1. |

<!-- u 1ba12333695c | 81 13.5 Governance | heading -->
## 13.5 Governança

<!-- u 091136995f4a | 81 13.5 Governance | prose -->
Hoje o NAC3 é tutelado pela Yujin. A especificação, a documentação e o
runtime de referência são todos publicados sob Apache-2.0. (O runtime
esteve marcado como MIT na era de dois repositórios anterior à 2.5; foi
harmonizado para Apache-2.0 em todos os artefatos do NAC3 na
consolidação de 2026-05-23. Veja `LICENSE` e `runtime/LICENSE`.) A
Yujin se compromete a mover o NAC3 para uma fundação neutra (um grupo
comunitário do W3C, a Linux Foundation, ou um organismo industrial
equivalente) se e quando a adoção justificar uma governança neutra. Até
então, mudanças na especificação seguem o processo de RFC documentado em
`CONTRIBUTING.md`, com período de comentário público de ao menos 14
dias para qualquer mudança que afete a API pública ou os formatos de
fio.

<!-- u fd9fc738b52c | 81 13.5 Governance | prose -->
Para quem adota: o licenciamento uniforme sob Apache-2.0 garante que a
especificação e o runtime sobrevivam a qualquer mudança na situação
societária da Yujin. Você pode bifurcar qualquer um dos dois, rodar
qualquer um dos dois e publicar qualquer um dos dois, hoje e depois que
não estivermos mais aqui. Este documento registra o compromisso para
que o caminho até essa sobrevivência seja explícito, não implícito.

<!-- u 4d62e1227df1 | 82 14. Reference implementation | heading -->
## 14. Implementação de referência

<!-- u 52d4fad55b7e | 82 14. Reference implementation | prose -->
A implementação canônica é o runtime de referência distribuído como o
pacote NPM `@nac3/runtime`. A fonte normativa da versão é a própria
constante `NAC.version` do runtime, publicada como dado em
`api/latest.json` (veja a seção 9.1). Esta seção deliberadamente não
repete um número de versão: ela carregava `2.5.0-alpha.5` quando o
pacote já havia se movido, o que é a mesma classe de defeito dos
exemplos velhos removidos das seções 5 e 9. Ela publica:

<!-- u 65f8174ff33b | 82 14. Reference implementation | prose -->
- `js/nac.js` -- o runtime central: a API pública imperativa + de
  introspecção da seção 5 (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...). Publicado como a
  entrada `main`/`module`/`browser` do pacote (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- as primitivas brownfield + de tabela de
  dados que se prendem ao mesmo `window.NAC` depois de o núcleo
  carregar: árvore de escopo, autoRegister, captura efêmera, HMAC,
  atestação de isTrusted, catálogo de i18n (`t`/`locale`) e toda a
  família `registerDataTable` / `dt_*` de tabelas de dados (seção
  5.3). Publicado como `@nac3/runtime/extensions`
  (`dist/nac-v2-extensions.mjs`). O runtime central NÃO carrega a
  superfície `dt_*`; carregue este módulo para tê-la.
- `js/nac-chat-client.js` -- um cliente de chat de referência que liga
  voz + LLM + despachante. Publicado como
  `@nac3/runtime/chat-client`.

<!-- u 3267a25cd9bb | 82 14. Reference implementation | prose -->
O pacote também expõe uma CLI sob os nomes de binário `nac3` e `nac`
(`dist/cli.js`, seção 10.2).

<!-- u ada8333c036b | 82 14. Reference implementation | prose -->
Outras implementações são bem-vindas (Python para executores de
automação nativos, Rust para agentes embarcados, etc). A autoridade é a
especificação, não o código JS.

<!-- u 7f5696ea67d1 | 83 15. Plugin extension contract -- canvas + API surfaces  | heading -->
## 15. Contrato de extensão de plugin -- superfícies de canvas + API (v2.5, estendido na v2.6 e na v2.7)

<!-- u 7d116da9b14a | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
As seções 1-14 supõem que a superfície relevante para o agente é o
**DOM**. Todo elemento endereçável tem um atributo `data-nac-id`, todo
verbo dispara por `el.click()`, toda leitura de estado vem de
`el.getAttribute(...)`. Isso funciona para aplicativos cuja moldura E
conteúdo vivem em nós do DOM.

<!-- u 0551bce3d392 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
Não funciona para aplicativos em que parte da superfície é **canvas**
(LibreOffice / Collabora Online, Figma, Excalidraw, Miro, qualquer
editor WebGL próprio). A moldura pode continuar sendo DOM (barras de
ferramentas, diálogos), mas os comandos muitas vezes precisam fluir
pela própria API pública do aplicativo (postMessage, SDK de plugins,
ponte de script), e o estado pode não ser legível pelo DOM de forma
alguma.

<!-- u 72264fb0f469 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
A v2.5 acrescenta um conjunto pequeno de primitivas que permitem a um
plugin do NAC3 declarar o seu próprio contrato de roteamento para essas
superfícies. O runtime permanece agnóstico de qualquer aplicativo
específico: ele aprende a falar com um apenas lendo o manifesto do
plugin.

<!-- u a0c38306ba57 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
A v2.6 não acrescenta nenhuma forma nova de CHEGAR a uma aplicação: os
backends de 15.4 já cobrem as que existem. O que ela acrescenta é a
metade que faltava para um plugin viver num repositório próprio -- como
um agente ENCONTRA um plugin que não registrou (15.10) e ENTENDE o que
os verbos dele recebem (15.11), uma fonte de eventos real que não é
postMessage (`emitter-listen`, 15.4), os dois alcances que faltavam ao
`sdk-call` (um objeto de API fora de `window`, e argumentos
posicionais), uma regra de falha fechada para um observador que não tem
nada a observar, e um espaço de códigos declarado para os erros
próprios de um plugin (15.9). Um manifesto escrito contra a v2.5 não
precisa de mudanças.

<!-- u eb9b5da3f8a1 | 83 15. Plugin extension contract -- canvas + API surfaces  | prose -->
A v2.7 também não acrescenta nenhuma primitiva, nem nenhum campo de
manifesto. O que acrescenta é 15.12: QUAL superfície entra por qual das
três portas, e por quê -- para que um adotante que chega com uma grade
virtualizada, um mapa, um reprodutor, um PDF embutido ou uma cena 3D
encontre o seu próprio caso nomeado em vez de o inferir do silêncio.
Nada do que um manifesto v2.5 ou v2.6 faz muda.

<!-- u 6d9a90384f28 | 84 15.1 Why a new primitive set | heading -->
### 15.1 Por que um conjunto novo de primitivas

<!-- u a7e9cf90c978 | 84 15.1 Why a new primitive set | prose -->
O `NAC.click(id)` que só conhece DOM não consegue:

<!-- u 38b34f7795c3 | 84 15.1 Why a new primitive set | prose -->
- Mandar um postMessage `Send_UNO_Command` para um iframe do Collabora
  em sandbox.
- Chamar `figma.currentPage.selection = [...]` dentro do sandbox de
  plugins do Figma.
- Invocar `excalidrawAPI.setElements(...)` numa ref do React.
- Ler se o Negrito está ativo na seleção atual do Collabora (a barra de
  ferramentas reflete isso; o canvas esconde).

<!-- u 7495e48dfe8c | 84 15.1 Why a new primitive set | prose -->
A correção **não** é estender o `NAC.click` com heurísticas de detecção
de backend. A correção é acrescentar um verbo explícito e agnóstico que
tome um slug de plugin e um caminho de verbo, e que deixe o manifesto
do plugin declarar como esse verbo é roteado.

<!-- u d450f22a1934 | 85 15.2 The primitives | heading -->
### 15.2 As primitivas

<!-- u 2eeaa810cab5 | 85 15.2 The primitives | prose -->
- `registerPlugin(slug, manifest)` registra um plugin v2.5. Um mesmo
  `slug` PODE aparecer tanto no registro de manifestos do DOM (seção 5)
  quanto no registro de extensões v2.5; os dois coexistem. Chamadas da
  v2.5 resolvem apenas pelo registro v2.5.
- `call` invoca um verbo declarado. O roteamento é escolhido pelo
  manifesto, não pelo agente. Resolve com o que o backend tenha
  devolvido (muitas vezes `undefined` / `{ok: true}`); rejeita com
  `NacError` se o verbo for desconhecido, se o backend falhar, ou se a
  forma da resposta for inválida.
- `read` devolve um valor de estado declarado. O runtime percorre a
  cadeia de alternativas do estado na ordem declarada e devolve a
  primeira fonte que resolve; rejeita somente quando todas as fontes da
  cadeia falharam.
- `subscribe` prende um listener a um evento declarado. Devolve um
  identificador que quem chamou passa para `unsubscribe` para limpar.
  Os eventos PODEM ser respaldados por uma fonte de eventos real a
  montante ou sintetizados por polling / MutationObserver -- o
  manifesto declara qual.

<!-- u 7772ddc10dc0 | 85 15.2 The primitives | prose -->
- `plugins()` devolve um descritor para cada plugin v2.5 registrado,
  ordenados por slug; `describePlugin(slug)` devolve um. As duas são de
  somente leitura: o descritor é uma CÓPIA, de modo que quem chama não
  consegue alcançar o registro vivo através dele (sec. 15.10).
- `registerApiHandle(name, obj)` publica um objeto de API sob um nome
  que um manifesto pode referenciar com `handle`. O objeto em si nunca
  entra no manifesto -- os manifestos continuam sendo JSON puro.

<!-- u 067147ad40b2 | 85 15.2 The primitives | prose -->
- `profile(slug)` responde se um plugin registrado precisa de um
  documento, MEDIDO a partir das suas ligações e não do que ele
  declarou (sec 19.1). `setEventSink(fn)` instala o único canal que
  não é o DOM, de modo que a família `nac:plugin:*` sobrevive onde não
  há documento; `provenanceStatus()` informa quais canais estão vivos
  e conta cada linha que não chegou a nenhum (sec 19.4). As quatro são
  SÍNCRONAS: leem ou escrevem estado local e não alcançam superfície
  alguma.

<!-- u 044a0193b3ae | 85 15.2 The primitives | prose -->
`call` e `read` alcançam uma superfície e por isso são assíncronos
(devolvem uma Promise). `subscribe` é **sincrônico**: valida o plugin,
o caminho do evento e o backend, engancha o listener e devolve o
handle, tudo antes de retornar -- então sinaliza a falha LANÇANDO um
`NacError`, não rejeitando. `unsubscribe`, `plugins`,
`describePlugin` e o registro de handles só tocam estado local e
também são sincrônicos; `unsubscribe` é ainda idempotente.

<!-- u 252dad493731 | 85 15.2 The primitives | prose -->
Que `subscribe` seja sincrônico vale ser dito de frente, porque este
documento dizia o contrário até a v2.7 enquanto a assinatura, três
parágrafos acima, declarava a verdade. Um consumidor que acreditasse
na prosa escreveria `await NAC.subscribe(...)` ---o que funciona, já
que esperar algo que não é uma Promise é de graça--- e depois o
protegeria com `.catch()`, que não funciona: a exceção escapa sem ser
capturada e a página perde justamente o erro que este protocolo se deu
o trabalho de nomear para ela.

<!-- u 3a61a03890f1 | 86 15.3 Plugin manifest shape | heading -->
### 15.3 Forma do manifesto de plugin

<!-- u 5420f520d0d4 | 86 15.3 Plugin manifest shape | prose -->
Os manifestos são JSON puro (sem callbacks de JS). Forge, Sumi e
qualquer ferramenta futura os geram como dado; o runtime interpreta os
nomes de backend a partir de um vocabulário fixo.

<!-- u c81d6471a0ab | 86 15.3 Plugin manifest shape | prose -->
Verbos e eventos têm **exatamente uma** ligação. O estado tem um
**array ordenado** de ligações: o runtime percorre a cadeia em ordem e
devolve a primeira fonte que resolveu com sucesso.

<!-- u 1d9c40764bd2 | 86 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) também é opcional, e declará-lo é a ÚNICA forma de
entrar no perfil da seção 19 -- nunca é inferido. Quando é declarado,
cada ligação é verificada contra o perfil no momento do registro
(19.1); quando está ausente, o manifesto se comporta exatamente como se
comportava em 2.5 e 2.6.

<!-- u 7144328b4a20 | 86 15.3 Plugin manifest shape | prose -->
Todo campo marcado como `v2.6` é OPCIONAL: um manifesto escrito contra
a v2.5 continua válido sem mudanças. O que não é opcional é estar bem
formado QUANDO declarado -- uma `label` que não é uma cadeia, ou uma
entrada de `params` de um tipo fora do vocabulário acima, é rejeitada
no momento do registro com `invalid` (sec. 15.11).

<!-- u 673180462720 | 87 15.4 Backend vocabulary | heading -->
### 15.4 Vocabulário de backends

<!-- u 0adb57d301bd | 87 15.4 Backend vocabulary | prose -->
| Tipo | Usado para | Campos obrigatórios |
|------|----------|-----------------|
| `postmessage` | Verbo: postar uma mensagem num iframe via `postMessage`. | `target` (seletor CSS do iframe para onde enviar), `message` (a string MessageId), `values` (objeto literal interpolado com os argumentos), `values_from_args` (array opcional de chaves de argumento repassadas tal e qual) |
| `postmessage-listen` | Evento: escutar um `MessageId` entrante específico em `window.message`. | `source` (seletor CSS do iframe por onde filtrar a origem; se omitido, aceita qualquer origem), `message` (o MessageId a casar), `extract` (o DSL de extração sobre os dados da mensagem) |
| `sdk-call` | Verbo ou estado: chamar ou ler uma função / propriedade JS exposta em `window` ou num handle de API registrado (um plugin do Figma, a API do Excalidraw, uma instância de mapa). | `path` (caminho com pontos, por exemplo `figma.currentPage.selection`), `mode` (`assign` para fixar o caminho no valor dos argumentos, `invoke` para chamá-lo como função, `read` para devolver o valor que está no caminho) e, a partir da v2.6: `handle` (opcional -- o nome de um objeto registrado com `NAC.registerApiHandle`; o `path` é percorrido contra ESSE objeto em vez do objeto global, que é como se alcança uma API que nunca aterrissa em `window`), `args_order` (opcional -- um arranjo de nomes de argumento que soletra a lista de argumentos POSICIONAIS, de modo que uma assinatura como `map.setView(center, zoom)` possa ser expressa; sem ele, o objeto de argumentos viaja como um único argumento, que é o que todo manifesto da v2.5 faz) |
| `script-bridge` | Verbo ou estado: invocar a ponte de script de um aplicativo (o `CallPythonScript` do Collabora, a ponte UNO do LibreOffice, o Google Apps Script). | `bridge` (um identificador específico do backend, como `collabora.python`), `script` (identificador do script), `function` (nome da função a rodar), `args` (objeto literal interpolado com os argumentos da chamada), `response_match` (para estado: o MessageId de resposta a esperar), `timeout_ms` (opcional, padrão 5000) |
| `dom-mirror` | Estado: ler de um elemento do DOM cujo atributo / classe / texto espelha um estado interno do canvas (por exemplo um botão da barra de ferramentas realçado quando a sua formatação está ativa na seleção atual). | `selector` (seletor CSS a consultar), `extract` (o DSL de extração, veja 15.5) |
| `same-origin-window` | Estado: ler de `iframe.contentWindow.<path>` quando o iframe é da mesma origem. O runtime detecta a origem cruzada e segue para a alternativa seguinte. | `target` (seletor CSS do iframe), `path` (caminho pontilhado dentro de `contentWindow`) |
| `synthetic-mutation` | Evento: sintetizar um evento observando mutações do DOM sobre uma ou mais fontes de estado e reemitindo quando o valor observado muda. | `observe` (arranjo de caminhos de estado a vigiar; o runtime chama `read` sobre cada um e os compara entre mutações), `throttle_ms` (opcional, por omissão 100), `root` (opcional, v2.6 -- um seletor CSS de um contêiner a observar em vez dos próprios nós espelho; ver a regra de falha fechada mais abaixo) |
| `synthetic-poll` | Evento: sintetizar um evento fazendo polling das fontes de estado. | `observe` (array de caminhos de estado), `interval_ms` (padrão 250) |
| `emitter-listen` | Evento (v2.6): escutar uma fonte de eventos REAL que não é postMessage -- um emissor de eventos JS exposto por uma biblioteca (`map.on('moveend')`, `video.addEventListener('timeupdate')`, o `pagechanging` do pdf.js, o `onresult` de um reconhecedor). | `event` (obrigatório -- o nome do evento da biblioteca), `handle` (opcional -- um handle de API registrado no qual escutar), `path` (opcional -- caminho com pontos até o emissor; resolvido contra o handle quando há um declarado, e contra o objeto global quando não há; omiti-lo significa que o próprio handle é o emissor), `method` / `off_method` (opcional -- os nomes dos métodos de inscrição / cancelamento; quando omitidos, o runtime detecta `on`/`off`, `addEventListener`/`removeEventListener` ou `addListener`/`removeListener`, nessa ordem), `extract` (DSL de extração opcional sobre a carga que a biblioteca entrega ao ouvinte), `observe` (arranjo opcional de caminhos de estado: em vez da carga crua, o runtime relê esses estados no momento do evento e o callback recebe esse retrato -- a forma útil para uma superfície contínua, onde o evento diz "mexeu" e o estado diz para onde) |

<!-- u c1e508051c97 | 87 15.4 Backend vocabulary | prose -->
Cada backend DEVE ser implementado pelo runtime como um despachante
autocontido (`dispatch(binding, args, context) -> Promise<value>`).
Acrescentar um tipo de backend novo à especificação exige saltar a
versão da especificação; runtimes que ignoram backends desconhecidos
DEVEM recusar manifestos que os declaram (sem pulo silencioso).
`emitter-listen` é a razão pela qual este documento é 2.6 e não 2.5.3.

<!-- u 0c57ed7d9d5d | 87 15.4 Backend vocabulary | prose -->
**Regra de falha fechada para um observador que não tem nada a
observar (v2.6).** `synthetic-mutation` resolve cada caminho de estado
observado para o elemento do DOM que seu binding `dom-mirror` primário
seleciona. Quando um seletor não casa com nenhum elemento,
`subscribe` DEVE recusar com `backend_target_missing` ---lançando,
porque é sincrônico (15.2)--- nomeando os caminhos de estado e os
seletores que não resolveram. NÃO DEVE devolver um handle: uma
assinatura que não observa nada resolve com sucesso e depois nunca
dispara, que é precisamente o dano silencioso que este protocolo existe
para remover ---e até a 2.5.2 é o que o runtime de referência fazia.

<!-- u dd34fa1bbdf2 | 87 15.4 Backend vocabulary | prose -->
Um manifesto cujo nó observado aparece e desaparece legitimamente -- a
linha de uma grade virtualizada, que existe só enquanto está rolada
para dentro da vista -- declara `root`: um contêiner que SOBREVIVE ao
nó. O runtime então observa esse contêiner com `subtree: true` e volta
a resolver os seletores a cada mutação, de modo que uma inscrição feita
enquanto o nó estava ausente dispara quando o nó monta. O próprio
`root` precisa resolver, pela mesma razão. Quando uma inscrição começa
sem nada legível e o estado observado depois passa a ser legível, essa
transição é em si mesma uma emissão: a passagem de desconhecido a
conhecido é a mudança que quem chama está esperando. Enquanto um estado
observado não pode ser lido nenhum evento é emitido, de modo que um
manifesto para o qual a AUSÊNCIA é significativa a declara como dado --
um extrator `present`, ou um binding de reserva na cadeia.

<!-- u 269f89fd3507 | 88 15.5 Extractor mini-DSL | heading -->
### 15.5 Mini-DSL de extração

<!-- u d4919abaffe4 | 88 15.5 Extractor mini-DSL | prose -->
Os backends de estado e o backend de evento `postmessage-listen` muitas
vezes precisam tirar um campo de um objeto maior. O runtime traz um DSL
declarativo minúsculo para que os manifestos continuem sendo só JSON:

<!-- u edfb3ecdcba7 | 88 15.5 Extractor mini-DSL | prose -->
| Sintaxe | Significado | Exemplo de entrada -> saída |
|--------|---------|-------------------------|
| `field.path.to.value` | Percurso de um caminho pontilhado. | `{a:{b:1}}` com `a.b` -> `1` |
| `attribute:NAME` | Só DOM: ler `el.getAttribute(NAME)`. | `<i data-x="hi">` com `attribute:data-x` -> `'hi'` |
| `text` | Só DOM: ler `el.textContent`. | `<span>hi</span>` com `text` -> `'hi'` |
| `classList.contains:CLASS` | Só DOM: `el.classList.contains(CLASS)` -> booleano. | `<button class="active">` com `classList.contains:active` -> `true` |
| `value` | Só DOM: ler `el.value`. | `<input value="x">` com `value` -> `'x'` |
| `present` | Só DOM: devolve `true` se o seletor resolveu um elemento, e `false` caso contrário. | o seletor casou -> `true` |

<!-- u c21d2cceb93f | 88 15.5 Extractor mini-DSL | prose -->
Na v2.5 não há suporte a composição; um extrator é exatamente uma das
linhas acima. Um manifesto que precise de transformação complexa
declara um `script-bridge` em vez disso.

<!-- u 8eaa22faba63 | 89 15.6 Fallback chain semantics for `state` | heading -->
### 15.6 Semântica da cadeia de alternativas de `state`

<!-- u c1e30df97123 | 89 15.6 Fallback chain semantics for `state` | prose -->
`state[path]` é um array de ligações. `NAC.read(plugin, path)` percorre
o array em ordem. Para cada ligação:

<!-- u 9b9d10966d70 | 89 15.6 Fallback chain semantics for `state` | prose -->
1. O runtime invoca o despachante do backend.
2. Se o despachante resolve com um valor (incluindo `false`, `0` e
   string vazia, mas NÃO `undefined`), o `read` devolve esse valor.
3. Se o despachante rejeita, ou resolve com `undefined`, o runtime
   avança para a ligação seguinte do array.
4. Se nenhuma ligação produziu um valor, o `read` rejeita com
   `NacError('state_unreadable', ...)`, cujo `err.attempts: [...]`
   carrega uma entrada por backend tentado, com `{backend, reason}`.

<!-- u 68f0476ca245 | 89 15.6 Fallback chain semantics for `state` | prose -->
Fundamento: a cadeia codifica a ordem de preferência de quem escreveu o
manifesto. A fonte mais rápida, mais barata e mais fresca é declarada
primeiro; as alternativas degradam com elegância. O runtime nunca
escolhe silenciosamente uma fonte pior primeiro.

<!-- u ffedb5b06a01 | 90 15.7 Provenance for synthetic actions | heading -->
### 15.7 Procedência das ações sintéticas

<!-- u bc6190f2e478 | 90 15.7 Provenance for synthetic actions | prose -->
Cada despacho de `NAC.call` emite um evento `nac:plugin:invoked` em
`document` depois de o backend devolver. A carga do detalhe:

<!-- u b527bd4cadd8 | 90 15.7 Provenance for synthetic actions | prose -->
A mesma forma vale para `nac:plugin:read` (depois de um `read`) e para
`nac:plugin:event` (a reemissão de um evento sintetizado). `source`
vale `'agent'` por padrão; hosts que envolvem o runtime numa interface
de usuário PODEM trocá-lo pelo mecanismo que já existe,
`NAC.set_source(...)` (seção 7).

<!-- u 07f550e23dcf | 91 15.8 Worked example -- Collabora Writer | heading -->
### 15.8 Exemplo trabalhado -- Collabora Writer

<!-- u cae1093b9441 | 91 15.8 Worked example -- Collabora Writer | prose -->
O agente chama `NAC.call('collabora.writer', 'uno.Bold')`; o runtime
roteia pelo backend `postmessage` e posta `Send_UNO_Command` no
iframe. Para confirmar que o efeito ocorreu (veja a seção 17), o agente
chama `await NAC.read('collabora.writer', 'selection.isBold')`; o
runtime tenta primeiro o espelho da barra de ferramentas (rápido, de
graça) e recorre à ponte de scripts Python se o espelho não estiver
disponível. O agente nunca sabe nem se importa com qual fonte
respondeu.

<!-- u 35fc88c5f8c4 | 92 15.9 Errors | heading -->
### 15.9 Erros

<!-- u 850b72f10944 | 92 15.9 Errors | prose -->
`NAC.call` e `NAC.read` rejeitam, e `subscribe` lança (15.2), com um
`NacError` cujo `code` é um de:

<!-- u 4e985b2669c3 | 92 15.9 Errors | prose -->
- `plugin_not_registered` -- o slug não tem manifesto v2.5.
- `verb_not_declared` -- o caminho do verbo não está no manifesto.
- `state_not_declared` -- o caminho do estado não está no manifesto.
- `event_not_declared` -- o caminho do evento não está no manifesto.
- `backend_unknown` -- o manifesto declara um backend que o runtime não
  implementa. O manifesto DEVE ser recusado no momento do registro;
  este erro só aparece se um runtime aceitar um formato de manifesto
  futuro que depois não consegue despachar.
- `backend_target_missing` -- o alvo do backend (iframe, caminho JS,
  seletor do DOM) não pode ser encontrado.
- `cross_origin_blocked` -- um `same-origin-window` foi tentado contra
  um iframe de origem cruzada.
- `state_unreadable` -- todas as ligações de uma cadeia de estado
  falharam; veja 15.6.
- `timeout` -- um backend não respondeu dentro do seu `timeout_ms`
  declarado. O padrão é **5000 para verbos e 5000 para leituras de
  estado**, e um binding define o seu com `timeout_ms`. Até a 2.6
  esta linha publicava “1000 para leituras de estado”, que nenhuma
  release jamais implementou: o único backend que pode dar timeout
  (`script-bridge`) lê `binding.timeout_ms || 5000` e nunca olha quem o
  chamou. O
  texto é corrigido, e não o código (D-16): cortar para 1000 o padrão
  de uma leitura faria um backend que responde em 1.4 s começar a dar
  timeout na atualização, sem nada mudado no código do próprio
  adotante, e uma leitura que falha mais devagar do que o anunciado
  custa latência onde a direção oposta custa correção.
- `invalid` -- a forma do argumento está errada (slug inválido,
  manifesto malformado no momento do registro, etc).
- `no_document` (v2.7) -- despachou-se um backend que alcança a sua
  superfície ATRAVÉS do documento onde não há documento: não há página,
  não há iframe, não há seletor a resolver. É levantado pelos seis
  backends de 15.4 que precisam do DOM e -- fora deste contrato -- pelos
  primitivos do DOM das seções 1 a 14, que até a 2.6 deixavam passar um
  `ReferenceError` cru. Veja 19.3.
- `provenance_unobservable` (v2.7) -- alcançou-se um plugin que declara
  `headless: true` onde a sua linha `nac:plugin:*` não pode chegar a
  lugar nenhum: não há documento NEM receptor de eventos. Recusa-se
  ANTES do efeito, porque uma ação que ninguém pode auditar é o dano
  silencioso que este protocolo existe para remover. Veja 19.4.

<!-- u 70f6361618ed | 92 15.9 Errors | prose -->
**O espaço de códigos de plugin (v2.6).** Os doze códigos acima são todo
o vocabulário do contrato, e são deliberadamente sobre o ROTEAMENTO:
dizem que o protocolo não conseguiu chegar, nunca por que a aplicação
disse não. Um plugin que precisa de um código próprio --
`row_not_materialized` como algo distinguível de "essa linha não
existe", um documento bloqueado, uma exportação ainda renderizando --
o levanta sob o prefixo reservado `plugin.`:

<!-- u e55e6c0fb293 | 92 15.9 Errors | prose -->
`NAC.call` e `NAC.subscribe` expõem esse código tal e qual em
`err.code`. Um código que NÃO é nenhum dos doze NEM está sob o prefixo
`plugin.` é recusado como `invalid`, com a cadeia recusada preservada
em `err.offending_code`: um código não declarado que viajou assim mesmo
é justamente como um vocabulário deixa de ser um vocabulário. O prefixo
é reservado -- os códigos do contrato nunca vão tomá-lo, de modo
que um código de plugin nunca pode colidir com um futuro.

<!-- u 15fbbc821ab2 | 93 15.10 Discovery of the registry (v2.6) | heading -->
### 15.10 Descoberta do registro (v2.6)

<!-- u a097aa2c62cf | 93 15.10 Discovery of the registry (v2.6) | prose -->
As seções 15.2 a 15.9 exigem todas que quem chama já conheça o slug e o
caminho. Até a 2.5.2 essa era a ÚNICA porta: o registro podia ser lido
por exatamente três funções (`call`, `read`, `subscribe`), de modo que
um agente que não tinha registrado o plugin ele mesmo não conseguia
saber que ele existe. Lia o manifesto do DOM (seção 5), encontrava o
chrome, e a superfície de canvas era invisível. Para uma superfície que
não declara DOM nenhum -- um plugin só de voz -- não havia
absolutamente nada a encontrar.

<!-- u 09e09762d2d1 | 93 15.10 Discovery of the registry (v2.6) | prose -->
Regras:

<!-- u 63aa5ffa5e9c | 93 15.10 Discovery of the registry (v2.6) | prose -->
1. As duas são SÍNCRONAS. Leem um objeto local; nada é despachado para
   superfície alguma, de modo que não há razão para um agente esperar
   uma ida e volta para saber o que há ali.
2. O descritor é uma **cópia**. Quem chama NÃO DEVE conseguir alcançar
   o registro vivo através dele e reescrever o roteamento de outro
   plugin.
3. Os verbos, os caminhos de estado e os eventos voltam ordenados por
   caminho, de modo que duas leituras do mesmo registro podem ser
   comparadas byte a byte.
4. Um `label` / `hint` / `params` não declarado é lido como `null`,
   nunca como uma chave faltante: quem lê não precisa distinguir
   "ausente" de "não declarado".
5. `describePlugin` sobre um slug não registrado rejeita com
   `plugin_not_registered` (sec. 15.9).

<!-- u b5e736795954 | 93 15.10 Discovery of the registry (v2.6) | prose -->
A descoberta é deliberadamente uma leitura do que o manifesto DECLARA,
não uma sondagem da superfície. Ela diz a um agente o que existe e como
nomeá-lo; se a superfície responde hoje é para isso que existem `call`
e `read`.

<!-- u b84b352e07b2 | 94 15.11 Self-description (v2.6) | heading -->
### 15.11 Autodescrição (v2.6)

<!-- u 6dc4462ec38a | 94 15.11 Self-description (v2.6) | prose -->
A metade DOM deste protocolo carrega um nome humano e uma lista de
campos tipada desde a v1 (`data-nac-label`, `data-nac-a11y-hint`,
`fields[]` com um tipo, seção 6). A metade de plugin não carregava
nenhum: um manifesto declarava ONDE um verbo roteia e nada sobre como
ele se chama nem o que recebe. Numa superfície contínua o acionável É o
argumento -- uma coordenada e um zoom, um instante numa linha do tempo,
uma página e um campo de formulário, uma pose em três dimensões -- e
nada declarava a sua forma, a sua unidade nem o seu intervalo. Um
executor de voz não conseguia sequer nomear o verbo em voz alta.

<!-- u 522e41246c77 | 94 15.11 Self-description (v2.6) | prose -->
`label`, `hint`, `params` (verbos), `label` / `hint` / `unit` (estado e
eventos) fecham isso. Todos opcionais; todos lidos de volta por 15.10.

<!-- u 2f2e60b59631 | 94 15.11 Self-description (v2.6) | prose -->
1. Um `label`, `hint` ou `unit` declarado DEVE ser uma cadeia não
   vazia; caso contrário o manifesto é rejeitado no momento do registro
   com `invalid`.
2. `params` DEVE ser um arranjo. Cada entrada DEVE carregar um `name`
   (único dentro do verbo) e um `type` de
   `string | number | boolean | object | array`. `required`, `unit`,
   `min`, `max`, `enum`, `label` e `hint` são opcionais, e têm o tipo
   verificado quando presentes. Qualquer outra coisa é `invalid`.
3. O rótulo de um CAMINHO de estado é o primeiro que a sua cadeia
   declara. Um caminho de estado é um valor com uma lista ordenada de
   fontes (sec. 15.6), de modo que é nomeado uma única vez, pela fonte
   que o nomear.
4. `params` declara a forma do objeto `args` que `NAC.call` recebe. O
   runtime NÃO valida os argumentos contra ele: a declaração existe
   para que um agente possa compor uma chamada e um executor de voz
   possa dizê-la, e uma superfície que precisa que os seus argumentos
   sejam exigidos os exige onde eles aterrissam.
5. Nada disto é traduzido pelo runtime. Um rótulo é escrito no idioma
   da aplicação; um host que fala outro localiza na sua própria camada
   (seção 4.3).

<!-- u a52fa1c39c18 | 95 15.12 Which surface enters by which door (v2.7) | heading -->
### 15.12 Que superfície entra por que porta (v2.7)

<!-- u 58d2df275836 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
As seções 15.1 a 15.11 dizem COMO um plugin alcança uma superfície.
Nunca disseram QUAIS superfícies se espera que um adotante traga, por
isso um avaliador que chegava com uma grade virtualizada, um mapa, um
reprodutor de vídeo, um PDF embutido ou uma cena WebXR não encontrava o
seu caso em nenhuma das duas listas -- nem no que o protocolo cobre,
nem no que ele declara fora de alcance -- e tinha de adivinhar.
Adivinhar a favor do protocolo é a direção cara: descobre-se depois da
migração, não antes.

<!-- u 89fb80dcb7f5 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Esta seção é a resposta, superfície por superfície. Não acrescenta
nenhuma primitiva, nenhum backend e nenhum campo de manifesto: um
manifesto escrito contra a v2.5 ou a v2.6 não precisa de mudanças. O
que acrescenta é uma porta para cada superfície, e a razão.

<!-- u bc236975a142 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
Há três portas e apenas três:

<!-- u aa7f88b00c42 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
- **DOM** (seções 1-14). O que é acionável é um nó; o nome resolve-se
  consultando o documento.
- **Este contrato de extensão** (seção 15). O que é acionável não é um
  nó, ou a ação não é um clique. Um plugin declara o roteamento e o
  runtime mantém-se agnóstico da aplicação.
- **Fora de alcance**, declarado. A superfície fica nomeada como um
  limite publicado e o protocolo recusa em vez de se degradar. Um
  limite declarado é uma virtude de um protocolo cuja afirmação inteira
  é que ele não causa dano em silêncio.

<!-- u 52a69f10082e | 95 15.12 Which surface enters by which door (v2.7) | prose -->
| Superfície | Porta | Onde |
|---|---|---|
| Coleções virtualizadas (react-window, TanStack Virtual, ag-grid) | contrato de extensão | 15.12.1 |
| Telas de mapa (Leaflet, Mapbox GL, Google Maps) | contrato de extensão | 15.12.3 |
| Reprodutores alcançáveis por script (Video.js, Plyr, a API do iframe do YouTube, um `<video>` ou `<audio>` nu) | contrato de extensão | 15.12.4 |
| A barra de controlos própria do navegador | fora de alcance | 15.12.4 |
| PDF embutido num visor baseado em DOM (pdf.js e parentes) | contrato de extensão | 15.12.5 |
| PDF embutido no visor interno do navegador | fora de alcance | 15.12.5 |
| Cenas XR e 3D (WebXR, Three.js, Babylon, Unity WebGL) | fora de alcance | 15.12.6 |
| Interfaces somente de voz sem documento (um IVR web, um assistente sem tela, um dispositivo de voz) | contrato de extensão, no perfil sem tela da seção 19 -- e o intermediário de 11.1 | 15.12.7 |
| Canvas de desenho e de cena (Excalidraw, Figma, Miro, Collabora, um gráfico pintado num `<canvas>`) | contrato de extensão | 15.12.8 |
| O raster de um canvas (ler o mapa de bits, OCR sobre ele, apontar por pixel) | fora de alcance | 15.12.8 |
<!-- u f311d8b01d82 | 95 15.12 Which surface enters by which door (v2.7) | prose -->
A linha de somente voz é a que esta tabela não conseguiu preencher
quando foi publicada, e a razão por que levou a sua própria decisão
está em 15.12.7: nunca foi uma pergunta de roteamento. As duas últimas
linhas chegaram com a v2.11 e são uma só superfície vista pelos seus
dois lados: os objetos de um canvas entram, os pixels de um canvas não
(15.12.8).
<!-- u 1b08735f2960 | 96 15.12.1 Virtualised collections | heading -->
#### 15.12.1 Coleções virtualizadas

<!-- u 89a7be5cbf1b | 96 15.12.1 Virtualised collections | prose -->
A superfície mais comum no software de negócio, e a que faz este
protocolo parecer-se mais com o seu próprio inimigo: as primeiras vinte
linhas respondem, a linha 4000 não, porque o virtualizador nunca a
montou. Um nome que funciona até o utilizador rolar é exatamente o dano
silencioso que o NAC3 existe para eliminar.

<!-- u 381211d999de | 96 15.12.1 Virtualised collections | prose -->
O roteamento não é a parte difícil -- um virtualizador tem uma API e
`sdk-call` alcança-a. A parte difícil é que numa coleção virtualizada A
IDENTIDADE SOBREVIVE AO NÓ, enquanto a seção 7 resolve os nomes
consultando o documento. As regras:

<!-- u a108628cc0c1 | 96 15.12.1 Virtualised collections | prose -->
1. O nome de uma linha deriva da sua chave nos DADOS -- uma chave
   primária, um ordinal estável -- e nunca da sua posição no ecrã. Um
   nome que significa "a terceira linha visível" não é endereçável:
   depois de uma rolagem aponta para outra linha.
2. As primitivas do DOM (seção 5) mantêm o seu significado exato. Com a
   linha desmontada, `NAC.find` não resolve nada e `NAC.click` falha
   fechado. Isso é correto, e um runtime NÃO DEVE contorná-lo rolando
   por conta própria: mover a janela do utilizador para satisfazer uma
   procura é um efeito colateral que ninguém pediu.
3. Alcançar uma linha que os DADOS têm e o DOM não é uma chamada de
   plugin, e o plugin DEVE distinguir as duas falhas com dois códigos
   próprios (15.9):
   - `plugin.row_not_materialized` -- a linha existe na coleção e não
     está montada. Pode tentar-se outra vez depois de a materializar.
   - `plugin.row_not_found` -- não existe tal linha. Tentar outra vez
     nunca vai funcionar.
   Um único código para as duas é o defeito que esta regra proíbe: com
   um código só, um agente não consegue distinguir "rola e tenta outra
   vez" de "para".
4. A materialização é um VERBO DECLARADO do plugin e o adotante é o seu
   dono, porque só o adotante sabe que contentor rola e que API traz uma
   linha. O verbo DEVE ser idempotente: pedir uma linha que já está no
   ecrã tem sucesso sem mover nada.
5. Uma subscrição com alcance a uma linha que não está montada é uma
   escolha declarada e nunca um acidente. Declarada SEM `root`, DEVE ser
   recusada com `backend_target_missing` (15.4): um handle que nunca
   dispara é uma falha silenciosa com a forma de um sucesso. Declarada
   COM `root` -- um contentor que sobrevive à linha -- é aceite e dispara
   quando a linha monta, e essa é a forma que uma coleção virtualizada
   deveria publicar.
6. Um nome tomado enquanto a linha estava no ecrã e usado depois de ela
   se desmontar comporta-se como dizem (2) e (3): o nome continua
   válido, o nó não, e a resposta diz qual das duas coisas aconteceu.

<!-- u 0126582ef59c | 96 15.12.1 Virtualised collections | prose -->
**`declareVirtual` e o caminho que existia antes desta porta, e continua
funcionando.** `NAC.declareVirtual(spec)` esta no modulo de extensoes desde a
2.0 -- um padrao de slug com `{i}`, uma contagem e um resolvedor -- e responde
a esta mesma superficie pela porta do DOM. Resolve uma linha em uma unica
chamada e devolve `null` para AS DUAS falhas: o padrao que nao casou com
nada, e o indice fora da colecao. Isso e um codigo para duas respostas, que e
justamente o que a regra 3 proibe. O dono abencoou ESTA porta (D-30,
2026-11-27): uma colecao virtualizada entra pelo contrato de extensao da
secao 15, e e isso que um novo adotante escreve. `declareVirtual` nao e
removido nem depreciado para um aviso -- a promessa 7 da secao 12 significa
que o codigo escrito contra ele na 2.0 continua rodando sem alteracao -- mas
ele nao satisfaz a regra 3, de modo que um agente que conduz uma colecao
atraves dele so pode tentar de novo as cegas. Os dois nao sao equivalentes, e
qual deles uma arvore usa nao e questao de gosto.

<!-- u e76018f0da87 | 96 15.12.1 Virtualised collections | prose -->
Plugin de referência e recibo: `demos/v27-virtual-grid/`, 10,000 linhas
sobre um virtualizador escrito à mão, conduzido por
`scripts/run-demo-v27-virtual-grid.mjs`.

<!-- u df82cffa9cd1 | 97 15.12.2 Positions, instants and areas are arguments, no | heading -->
#### 15.12.2 As posições, os instantes e as áreas são argumentos, não nomes

<!-- u e7815238fc61 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
Três superfícies da tabela -- os mapas, as linhas de tempo dos
reprodutores e as cenas 3D -- partilham um problema que nada tem a ver
com a forma de as alcançar: o que o utilizador quer acionar é UM PONTO
NUM ESPAÇO CONTÍNUO. "Centra em Berlim." "Vai ao minuto quatro."
"Seleciona tudo o que esteja dentro deste raio." Um nome não pode dizer
isso, e esses pontos são infinitos, por isso nenhum registo de nomes os
pode enumerar.

<!-- u 5d0b538d5da4 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
O NAC3 NÃO acrescenta um esquema de endereçamento contínuo. Isso é uma
decisão, não uma omissão. O vocabulário é o que 15.11 já publica:

<!-- u 6728245d35db | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
- O ELEMENTO é nomeado: o mapa, o reprodutor, a cena. Um id.
- A POSIÇÃO é um ARGUMENTO de um verbo declarado -- tipado, com a sua
  unidade e o seu intervalo em `params` (15.11). `view.set` toma graus;
  `media.seek` toma segundos; um raio toma metros.
- Um agente compõe a chamada a partir dessa declaração e nunca tem de
  adivinhar a unidade, que é toda a razão por que `unit` existe.

<!-- u e5aba4edecf5 | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
**Confirmar um efeito sobre um valor que se move.** As seções 6 e 18
confirmam uma ação observando uma mudança discreta. Um valor contínuo
derrota isso: quando uma leitura volta, o valor já se moveu, por isso a
igualdade sobre um valor amostrado não é uma confirmação -- é uma
corrida que o protocolo perderia a sessenta quadros por segundo. O
contrato:

<!-- u 717a747f285a | 97 15.12.2 Positions, instants and areas are arguments, no | prose -->
1. Se a superfície emite o seu próprio evento de assentamento --
   `moveend`, `seeked`, `ratechange` -- o plugin DEVE declará-lo
   (`emitter-listen`, 15.4) e ESSE evento é a confirmação. É a forma
   preferida, porque a própria superfície diz quando deixou de se
   mover.
2. Se não emite nenhum, o verbo do plugin NÃO DEVE resolver-se com um
   teste de igualdade. Resolve-se quando o seu backend observou o valor
   pedido dentro de uma TOLERÂNCIA que o plugin possui e declara na sua
   própria documentação -- um salto confirma-se dentro de um quadro, não
   ao microssegundo. A tolerância pertence ao plugin, nunca ao runtime:
   o runtime não pode saber o que significa "suficientemente perto"
   numa superfície da qual não sabe nada.
3. Um agente NÃO DEVE ler duas vezes um estado contínuo e inferir um
   efeito da diferença. Outra coisa pode tê-lo movido: o utilizador,
   uma animação, o relógio do meio.

<!-- u 3317dea36491 | 98 15.12.3 Map canvases | heading -->
#### 15.12.3 Telas de mapa

<!-- u f38573b32e79 | 98 15.12.3 Map canvases | prose -->
Um mapa real é MISTO, e o limite publicado de canvas lê-se como se não
o fosse. Os controlos -- os botões de zoom, o seletor de camadas, a
caixa de procura -- são DOM comum e estão cobertos pelas seções 1-14. Os
mosaicos são sempre imagens. Os marcadores são DOM no Leaflet e píxeis
no Mapbox GL ou no deck.gl. Por isso "um mapa é canvas, logo está
excluído" está errado nas duas direções, e um adotante do Leaflet que
leu o limite e concluiu que o seu mapa estava inteiramente coberto
também tinha a resposta errada.

<!-- u 7aefc4f180fe | 98 15.12.3 Map canvases | prose -->
A porta: os controlos por DOM, tudo o resto por este contrato. A vista
fixa-se com um verbo cujos `params` declaram graus e um nível de zoom
(15.11), lê-se de volta por um caminho de estado, e confirma-se com o
`moveend` próprio da biblioteca (15.12.2 regra 1). Os píxeis nunca são
lidos, e um marcador pintado dentro de uma tela só é alcançável se a
biblioteca o puder nomear na sua própria API -- o que é uma declaração
que cabe ao plugin, não uma promessa que este protocolo faça por ele.

<!-- u 251be4a9c6e3 | 98 15.12.3 Map canvases | prose -->
Plugin de referência e recibo: `demos/v26-leaflet-plugin/` contra o
Leaflet 1.9.4, conduzido por
`scripts/run-demo-v26-leaflet-plugin.mjs` -- uma biblioteca que este
projeto não controla e não pode ajustar se o contrato não lhe assentar.

<!-- u 40540a64315a | 99 15.12.4 Media players | heading -->
#### 15.12.4 Reprodutores de media

<!-- u f717ea5d46ff | 99 15.12.4 Media players | prose -->
O que é acionável num reprodutor é metade botões e metade um INSTANTE.
Os botões são DOM quando o reprodutor desenha os seus; o instante é
15.12.2. Dois casos, e a linha entre eles não está onde um adotante a
espera:

<!-- u 170d72d15e50 | 99 15.12.4 Media players | prose -->
- **Um reprodutor alcançável por script** -- Video.js, Plyr, a API do
  iframe do YouTube, ou um elemento `<video>` / `<audio>` nu -- entra
  por este contrato. Um elemento de media É uma API: `currentTime`,
  `playbackRate` e `textTracks` são programáveis, por isso até um
  reprodutor cujos CONTROLOS pertencem ao navegador é conduzível
  através do seu elemento.
- **A barra de controlos própria do navegador** -- o que
  `<video controls>` pinta -- fica fora de alcance, pela mesma razão que uma
  raiz de sombra fechada: é pintada pelo agente de utilizador, não pelo
  documento. Não expõe nenhum nó, não pode levar um atributo, e o NAC3
  não lê píxeis. Um agente que pede o botão de pausa da barra nativa
  não o obtém. Obtém `media.pause` sobre o elemento, que é o mesmo
  efeito por uma porta que existe.

<!-- u 7116480ea294 | 99 15.12.4 Media players | prose -->
Os verbos declaram as suas unidades: um salto toma segundos, uma
velocidade toma um multiplicador, uma faixa de legendas toma uma
etiqueta de idioma BCP 47. A confirmação usa os eventos próprios do
elemento -- `seeked`, `ratechange`, `cuechange` -- conforme 15.12.2
regra 1; um reprodutor que não emite nenhum cai na regra 2.

<!-- u 2965b9078c8a | 99 15.12.4 Media players | prose -->
Plugin de referência e recibo: `demos/v27-media-player/`, conduzido por
`scripts/run-demo-v27-media-player.mjs`.

<!-- u 34d6c2201305 | 100 15.12.5 Embedded PDF | heading -->
#### 15.12.5 PDF embutido

<!-- u e5a271c2c169 | 100 15.12.5 Embedded PDF | prose -->
A única superfície da tabela cuja resposta honesta depende do VISOR e
não do protocolo, por isso recebe as duas metades da resposta em vez de
um veredicto.

<!-- u 245dd2830a58 | 100 15.12.5 Embedded PDF | prose -->
- **O visor interno do navegador** -- o que dá um `<embed>` nu, ou um
  `<iframe>` apontado a um `.pdf` -- fica FORA DE ALCANCE. É uma
  superfície interna do agente de utilizador: sem nós, sem atributos,
  sem nada que um documento possa marcar, e lê-la significaria ler
  píxeis. Um agente que pede a "página 7" desse visor recebe uma
  recusa, não um palpite.
- **Um visor baseado em DOM** -- pdf.js e os seus parentes -- entra por
  este contrato. A página é um argumento com uma unidade (`page`), não
  um nome, conforme 15.12.2; a camada de texto é DOM a sério; os campos
  de um AcroForm vivem no documento e não na página, por isso só são
  alcançáveis através da API do visor e o plugin declara-os um por um
  ou não os declara.

<!-- u 442b8bbef951 | 100 15.12.5 Embedded PDF | prose -->
Nenhuma das duas metades promete OCR, inferência de disposição ou
leitura de píxeis. Um PDF que é a digitalização de um papel não leva
texto que se possa alcançar, e nenhuma porta deste protocolo muda isso.

<!-- u c74611798cf7 | 101 15.12.6 XR and 3D scenes | heading -->
#### 15.12.6 Cenas XR e 3D

<!-- u f088bbd44442 | 101 15.12.6 XR and 3D scenes | prose -->
Fora de alcance, pelo seu próprio nome, e NÃO como um caso especial de
canvas -- a razão é outra e um adotante merece a verdadeira. Uma cena
WebXR é pintada através de WebGL, por isso o limite de canvas acaba por
contê-la, mas não são os píxeis que a tornam inalcançável:

<!-- u c83f58d03992 | 101 15.12.6 XR and 3D scenes | prose -->
1. A unidade endereçável é uma entidade com uma pose e uma orientação
   em três dimensões, ocluída por outras entidades. Um nome não a
   localiza, e 15.12.2 declara que este protocolo não endereça um
   espaço contínuo.
2. Não há clique. A seleção é olhar, agarrar ou comando, e tem duração.
3. A cena é desenhada a 72 ou 90 quadros por segundo sem um evento
   discreto que diga que uma ação aconteceu, por isso a deteção de
   efeitos da seção 18 não tem onde se ancorar.

<!-- u 85ed56cedc5a | 101 15.12.6 XR and 3D scenes | prose -->
Também não há um padrão com forma de DOM para onde rotear: Three.js,
Babylon, A-Frame e Unity WebGL expõem cada um uma árvore de cena
diferente, e nenhuma delas é o documento.

<!-- u e908f4c118df | 101 15.12.6 XR and 3D scenes | prose -->
Se um adotante trouxer um caso real, a porta seria este contrato contra
a árvore de cena de um motor -- o A-Frame, cujas entidades são
elementos, é o alvo realista -- e essa é uma decisão futura, não uma
promessa feita aqui. Gastar o orçamento do protocolo na superfície mais
rara antes da mais comum (15.12.1) seria a ordem errada.

<!-- u 7e4772ec0fe0 | 102 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 Interfaces somente de voz, sem documento algum

<!-- u 046b8111eb32 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Uma interface somente de voz não tem nada a marcar: um IVR web, um
assistente embutido num dispositivo, um intérprete de voz sem nenhuma
página aberta. Até a 2.7 este protocolo era falado POR voz sobre um
documento -- a voz era o canal de entrada e a página continuava a ser a
superfície.

<!-- u eac9131cfcfc | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Esta era a única linha que a tabela 15.12 não pôde preencher quando foi
publicada, e não porque o roteamento fosse difícil. Ela pergunta se um
MANIFESTO por si só basta para operar uma aplicação, e as duas
respostas possíveis são duas definições do NAC3 que não podem ser
verdadeiras ao mesmo tempo: uma camada de marcação de documentos, ou um
contrato sobre capacidades cuja encarnação mais comum é um documento. A
decisão do dono D-26 (2026-11-25) escolheu a segunda e pediu que as
duas portas fossem construídas.

<!-- u 73024f87fc27 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Assim, esta superfície entra por duas portas ao mesmo tempo, o que
nenhuma outra linha da tabela faz:

<!-- u 20bb2b419dae | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **O lado da aplicação** entra por este contrato de extensão, no
  **perfil sem tela** da seção 19. O manifesto é a superfície; cada
  ligação a alcança sem documento; e a procedência que antes se
  dissipava onde não havia documento agora viaja por um canal que não é
  o DOM.
- **O lado do agente** entra pelo **intermediário** da seção 11.1. A
  instantânea de capacidades é o manifesto e não uma página, e o
  despachante chama `call` onde uma página teria chamado `click`.

<!-- u 342643dd45a4 | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
O que isto NÃO traz para dentro é a fala. Um reconhecedor e um
sintetizador estão fora desta especificação (seção 11) e lá ficam: um
protocolo que prometesse transcrever estaria prometendo algo que não
implementa, e a 15.12 existe para impedir exatamente isso.

<!-- u 30aae91278ec | 102 15.12.7 Voice-only interfaces, with no document at all | prose -->
Plugin de referência e recibo: `demos/v27-headless-voice/`, conduzido
por `scripts/run-demo-v27-headless-voice.mjs` -- sem navegador, sem
rede e sem microfone, porque a ausência de tela é a superfície em
teste.

<!-- u 9e6b621e842e | 103 15.12.8 Drawing and scene canvases (v2.11) | heading -->
#### 15.12.8 Canvas de desenho e de cena (v2.11)
<!-- u fff34013ca67 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
A superfície que dá o nome a esta secção, e a linha que esta tabela
não teve até à v2.11. Um editor de documentos, uma ferramenta de
design, um quadro branco, um painel de diagramas, um gráfico pintado
num `<canvas>`: o anfitrião é um nó, o seu interior é um grafo de
cena, e nada desse interior está no documento. A decisão do dono D-38
(2026-11-29) manda-a por este contrato.
<!-- u 0524f4bbea80 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Foi a última linha por uma razão que vale a pena escrever, porque não
é a que parece. **O roteamento nunca foi o difícil.** Um editor tem
uma API, `sdk-call` alcança-a, e desde a v2.6 `registerApiHandle`
alcança um objeto de API que nunca aterra em `window` --- que é a
forma de um editor em React. O que faltava era a **enumeração**.
`narrate`, `tree`, `context` e `snapshot` resolvem consultando o
documento (secções 16 e 17), portanto um quadro com quinhentos
objetos responde com nada, e um agente que pode chamar verbos sobre
objetos que não consegue listar está a operar às cegas. A 15.12.1
resolveu o caso vizinho declarando uma rota de estado por chave de
linha --- o que funciona para dez mil linhas conhecidas de antemão, e
não sobrevive a uma superfície onde cada traço cria um objeto que o
manifesto nunca nomeou.
<!-- u 3e7af17d72d6 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Portanto a porta é este contrato mais uma convenção: **o índice do
interior.**
<!-- u 8e892c82e36e | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**1. Ao interior chega-se por uma rota de estado.** Um plugin cuja
superfície tem interior declara `objects.index`, que responde com uma
entrada por objeto que a aplicação considera endereçável. Um
manifesto que marca um contentor como `canvas` (secção 1) e não
declara nenhum índice declarou uma superfície que ninguém pode
enumerar; é essa a condição que esta subsecção existe para eliminar.
<!-- u c232402c86a9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**2. O que uma entrada carrega.** `id`, `name` e `class` são
OBRIGATÓRIOS. `label` e uma geometria DEVERIAM estar presentes quando
a aplicação as tem: uma `box` no sistema de coordenadas PRÓPRIO da
aplicação, cuja unidade é declarada no manifesto segundo 15.11 ---
unidades de cena para um desenho, unidades de canvas para uma figura
---, mais qualquer propriedade que a aplicação considere parte do
objeto. Uma entrada PODE carregar `in_viewport` (ver a regra 5) e PODE
nomear relações entre objetos, como uma seta nomeia os seus dois
extremos.
<!-- u 7dcfd659e5e9 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**3. A identidade vem dos DADOS, nunca do ecrã.** Esta é a regra 1 de
15.12.1 aplicada a um objeto que nunca teve nó, e é a regra que
sustenta toda a convenção: um nome que significa "a terceira forma a
partir da esquerda" não é endereçável, porque a quarta forma passa a
ser a terceira assim que alguma coisa se move. A aplicação PODE
reconstruir um objeto --- um rótulo que já não cabe é remaquetado, e o
identificador próprio da biblioteca muda --- e o NOME que um agente
tem na mão TEM de sobreviver a isso. Um plugin que não consegue
oferecer um nome estável di-lo no seu hint em vez de oferecer um que
se desloca em silêncio.
<!-- u 3be607d2331d | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**4. As coordenadas viajam como argumentos, nunca como nomes**
(15.12.2). Um verbo recebe `x` e `y` em unidades declaradas; nada é
endereçado por onde está.
<!-- u 3d996774dd97 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**5. As duas recusas.** Um objeto que o índice não carrega é
`plugin.object_not_found`. Um objeto que ESTÁ no índice e está fora
daquilo que o utilizador consegue ver --- deslocado, passado de zoom,
numa camada escondida ou numa série escondida --- é
`plugin.object_offscreen`. São respostas diferentes pela mesma razão
que leva a 15.12.1 a separar uma linha que não existe de uma linha que
não está pintada: uma significa parar, a outra significa trazê-la à
vista e tentar de novo, e um agente que não as distingue vai fazer a
errada.
<!-- u 902213e69c32 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**6. O raster fica de fora, declarado.** Nenhum primitivo lê o mapa de
bits, nenhum verbo aponta por coordenada de pixel, nada disto faz OCR
sobre o que foi pintado. É essa a linha entre este protocolo e um
agente que trabalha a partir de capturas de ecrã, e um limite que está
escrito é uma qualidade de um protocolo cuja afirmação inteira é que
não danifica em silêncio. Uma aplicação cujo interior existe APENAS
como pixels --- uma imagem rasterizada, uma página digitalizada, um
fotograma de vídeo --- não tem índice para declarar e não entra por
esta porta.
<!-- u a49fd849550f | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**7. O que esta porta NÃO dá.** `narrate`, `tree`, `context` e
`snapshot` continuam cegos ao interior: resolvem contra o documento, o
interior não tem nós, e além disso exigem que haja um documento
(secção 19.3). Um agente enumera um canvas lendo `objects.index`. Isto
é declarado em vez de corrigido de propósito: ensinar três funções
publicadas a responder pelos interiores de um plugin mudaria o
comportamento de chamadas que hoje devolvem um vazio conhecido, e a
promessa 3 da secção 12 vale mais do que a conveniência.
<!-- u f32add3398d1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**8. Não acrescenta nenhum primitivo, nenhum backend nem nenhum campo
de manifesto.** Cada peça acima é uma convenção sobre o que 15.2 a
15.9 já definem; um manifesto escrito contra a v2.6 continua a
funcionar sem ser tocado. Isto importa para além da arrumação: a 15.4
declara que acrescentar um backend sobe a versão do mecanismo, e nada
disto o faz.
<!-- u a1c401319e19 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
**Os nomes de verbo que um plugin DEVERIA usar**, para que dois canvas
escritos por duas equipas pareçam o mesmo a um agente:
`object.create`, `object.connect`, `object.move`, `object.resize`,
`object.style`, `object.label`, `object.select`, `object.delete`,
`scene.clear`, `view.fit`, `view.scroll_to`. Uma superfície que só lê
declara apenas o índice e os verbos que realmente tem; declarar um
verbo que não está implementado é o dano silencioso, não omitir um.
<!-- u 47276f86f4b1 | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
Plugins de referência e recibos, ambos contra bibliotecas que este
projeto não controla:
<!-- u e501c20de79b | 103 15.12.8 Drawing and scene canvases (v2.11) | prose -->
- `demos/v29-excalidraw-canvas/`, conduzido por
  `scripts/run-demo-v29-excalidraw-canvas.mjs` --- um quadro
  Excalidraw real: o agente desenha um diagrama de doze objetos,
  enumera-o, e muda a cor, o tamanho, a posição, o rótulo e a seleção
  dos objetos que desenhou. Verificado em cada execução: enquanto há
  doze objetos no quadro, o editor contribui com zero nós endereçáveis
  para o DOM e `NAC.tree()` não encontra nenhum deles.
- `demos/v29-chartjs-canvas/`, conduzido por
  `scripts/run-demo-v29-chartjs-canvas.mjs` --- uma figura Chart.js
  real: um elemento `<canvas>` no documento, três séries e quinze
  pontos no índice, cada um com o número que o gráfico pintou. As suas
  classes são os papéis que a secção 1 já declara para os mesmos
  conceitos, `chart-series` e `chart-point`.
<!-- u f92a4c02f492 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | heading -->
## 16. Navegação em árvore (v2.5 -- PUBLICADO na 2.5.0-alpha.5 / RFC V25-02)

<!-- u 7a50acadcc20 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
Primitivas de navegação hierárquica de comandos, para fluxos assistivos
e executores de voz que precisam descrever o que podem fazer a partir
do foco atual.

<!-- u 726350183f41 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Superfície de API:**

<!-- u c57b2345c081 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Sobe de `document.activeElement` pelos elementos ancestrais que
  carregam `data-nac-id`, parando na raiz do plugin. Devolve uma trilha
  vazia se nada estiver com foco dentro do plugin. O `label` de cada
  item vem do `narrate` (seção 17).

<!-- u 9345bb2ecfe1 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Enumera os filhos endereçáveis IMEDIATOS de `rootId` (ou da raiz do
  plugin, se omitido). "Imediato" quer dizer que nenhum outro elemento
  com `data-nac-id` está entre o ponto de partida e o filho. Para cada
  entrada:
  - `label` resolvido pelo `narrate`
  - `opens` espelha o atributo `data-nac-opens` quando presente
  - `leaf` vale `true` quando `data-nac-leaf` está presente

<!-- u b19ace6221f6 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Atributos para quem escreve:**

<!-- u 8c4475faabe9 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
- `data-nac-opens="<target-nac-id>"`: declara que este nó abre /
  aprofunda para o elemento identificado pelo id alvo. Permite que
  agentes sigam a cadeia de navegação sem adivinhar nomes.
- `data-nac-leaf`: marcador terminal explícito; agentes posteriores
  sabem que não há mais como aprofundar.

<!-- u 6a2e330ae9a8 | 104 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5  | prose -->
**Erros:** o `tree` devolve `[]` para um rootId desconhecido (vazio
silencioso, não um erro). O `context` sempre devolve
`{ breadcrumb: [] }` para plugins desconhecidos.

<!-- u 7a9670811789 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 17. Rótulos assistivos (v2.5 -- PUBLICADO na 2.5.0-alpha.5 / RFC V25-03)

<!-- u e6e2f1eecf4e | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Resolução canônica de rótulos legíveis por pessoas. Uma única função
para leitores de tela, fala sintetizada, fluxos de voz, logs de
auditoria e superfícies assistivas móveis.

<!-- u 2ee6d3c1ba46 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  Devolve `null` se o plugin ou o nac_id não puderem ser encontrados.
  Caso contrário, o rótulo que segue esta ordem estrita de prioridade:

<!-- u d1332c239eaf | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  1. **`aria-label`** -- acessibilidade primeiro; respeitado a menos
     que seja só espaços.
  2. **o texto visível** -- o `textContent` do elemento, excluindo
     qualquer subárvore aninhada com `data-nac-id` (essas têm a sua
     própria resolução de narrate; são excluídas para que a saída
     falada fique delimitada).
  3. **`data-nac-label`** -- sobreposição explícita de quem escreve;
     útil quando o texto visível contém glifos de ícone ou chaves de
     i18n.
  4. **o `nac_id` como último recurso** -- o pior caso; sinaliza que
     "nenhum rótulo foi escrito".

<!-- u ca12e3704975 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Valores que são só espaços, em qualquer nível, caem para o nível
  seguinte.

<!-- u 05527df57e48 | 105 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Validação:** o `validate_global()` pode emitir avisos no grupo
`plugin_instance_violations` para nac_ids com forma ordinal (`btn-1`,
`btn-2`, ...) aos quais falta qualquer um dos rótulos dos níveis
superiores.

<!-- u 8352032c85cd | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | heading -->
## 18. Detecção do efeito (v2.5 -- PUBLICADO na 2.5.0-alpha.5 / RFC V25-04)

<!-- u 229a636ff25c | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
Fecha a lacuna do "dano silencioso": um agente confirma o EFEITO de uma
ação, não apenas que o comando foi emitido. As duas primitivas se
compõem com `NAC.read()`, então qualquer backend da V25-01 funciona
(postmessage, sdk-call, dom-mirror, ...).

<!-- u fbede61e05ec | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Faz polling de `NAC.read(plugin, statePath)` até o comparador
  devolver algo verdadeiro ou até o prazo vencer. Resolve com o valor
  resolvido; rejeita com `NacError('timeout', ...)` no vencimento.

<!-- u 2f8b051e6a19 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Falhas de leitura durante o polling são repetidas até o prazo
  (tratadas como "ainda não observável", não como erro duro).

<!-- u 31222acebd2a | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
  Opções:
  - `timeout_ms` (padrão `5000`)
  - `poll_ms` (padrão `100`)
  - `comparator` (padrão `(cur, want) => cur === want`)
    Recebe `(current, expected)` e devolve um booleano.

<!-- u bfe42d1abbb0 | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Lê o estado, aguarda `actionFn()`, lê o estado de novo. Devolve os
  dois retratos e um booleano `changed` calculado por comparação com
  JSON-stringify (então `undefined` contra um valor também é marcado
  como mudado). Falhas de leitura se colapsam para `undefined`.

<!-- u 261f5079717f | 106 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 | prose -->
**Notas de composição:** o `diff` captura apenas o retrato do INÍCIO e
o do FIM; ele NÃO observa os estados intermediários dentro da ação. Use
o `expect` se a sua preocupação é "o estado passa por algum valor
específico em algum momento".

<!-- u 88a0b938d8fe | 107 19. Headless profile -- the manifest as the surface (v | heading -->
## 19. Perfil sem tela -- o manifesto como superfície (v2.7)

<!-- u 928d9c18c8e6 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
As seções 1 a 14 endereçam nós. A seção 15 endereça uma superfície que
um nó não consegue alcançar. Nenhuma diz o que acontece quando não há
documento ALGUM, e a 15.12.7 manda esse caso para cá.

<!-- u b153ee5f21b3 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
Esta seção não acrescenta primitivo nenhum nem backend nenhum. O que
ela diz é que o contrato de extensão JÁ é uma interface de
capacidades: um plugin cujas ligações alcançam todas a sua superfície
sem documento é operável sem documento, e `plugins()` +
`describePlugin()` são a superfície de resolução, porque leem o
manifesto e nunca a página. O que faltava não era o roteamento. Era a
declaração, as recusas, e uma coisa que de fato não existia: um canal
de procedência que não seja o DOM.

<!-- u fbfc9a592553 | 107 19. Headless profile -- the manifest as the surface (v | prose -->
**O que isto decide sobre o protocolo**, porque as duas afirmações não
podem ser verdadeiras ao mesmo tempo: o NAC3 é um contrato sobre
CAPACIDADES. O documento é a sua encarnação mais comum, aquela que
todas as seções anteriores à 15 escrevem, e aquela a que um adotante
deve continuar a recorrer quando existe página -- mas não é a
definição. Um nome se resolve contra aquilo que o contrato disser: um
nó, onde há documento; uma rota declarada de verbo, estado ou evento,
onde não há.

<!-- u a674c817692d | 108 19.1 The profile is declared, and the predicate is mec | heading -->
### 19.1 O perfil é declarado, e o predicado é mecânico

<!-- u 469670229052 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Um manifesto entra no perfil declarando-o:

<!-- u b882bf1557cc | 108 19.1 The profile is declared, and the predicate is mec | prose -->
Dos nove backends de 15.4, três alcançam a sua superfície sem documento
e seis não. Isto é uma propriedade do que cada um faz, não uma
política:

<!-- u ec9fd021b8d2 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
| Backend | No perfil? | Por quê |
|---|---|---|
| `sdk-call` | sim | percorre uma rota com pontos sobre um handle de API registrado, ou sobre o objeto global |
| `emitter-listen` | sim | assina o emissor próprio da biblioteca |
| `synthetic-poll` | herda | relê as rotas de estado que observa; sem DOM exatamente quando todas o são |
| `postmessage` | não | posta ao `contentWindow` de um iframe que um seletor CSS encontrou |
| `postmessage-listen` | não | filtra `window.message` por esse mesmo iframe |
| `script-bridge` | não | posta ao `contentWindow` de um iframe que um seletor CSS encontrou |
| `dom-mirror` | não | lê um elemento do DOM que um seletor CSS encontrou |
| `same-origin-window` | não | lê dentro do `contentWindow` de um iframe |
| `synthetic-mutation` | não | observa mutações do DOM com um `MutationObserver` |

<!-- u 5b35c540a85e | 108 19.1 The profile is declared, and the predicate is mec | prose -->
As regras:

<!-- u 8a1e772fc399 | 108 19.1 The profile is declared, and the predicate is mec | prose -->
1. **O perfil nunca é inferido.** `headless` ausente significa fora
   dele, que é todo manifesto escrito antes da 2.7. Declarado, DEVE ser
   um booleano: a cadeia `"true"` é um erro de digitação que deixaria o
   plugin em silêncio fora do perfil em que quis entrar, então é
   recusada e não convertida.
2. **Um manifesto declarado é VERIFICADO no momento do registro.**
   `registerPlugin` DEVE recusar com `invalid` quando alguma ligação
   precisa de um documento, nomeando as ofensoras -- o runtime de
   referência também devolve a lista inteira em `err.dom_required`. O
   adotante descobre na bancada, não num dispositivo sem tela.
3. **Uma cadeia de estado é verificada INTEIRA, não no seu primeiro
   elo.** Uma cadeia cujo recurso é um `dom-mirror` funciona num
   navegador e se degrada a nada sem um. Fora do perfil essa é uma
   cadeia de recurso legítima (15.6); dentro, é um erro de declaração.
4. **`synthetic-poll` herda a pergunta** de cada rota de estado que
   observa, e uma rota observada que o manifesto não declara é recusada
   por si mesma: uma sondagem sobre um estado não declarado resolve e
   depois nunca dispara, que é a forma de falha que a 15.4 já recusa.
5. **`profile(slug)` responde para QUALQUER plugin registrado**,
   declarado ou não, e separa as duas perguntas: `declared_headless` é
   o que o manifesto afirmou; `headless` é o que as suas ligações
   medem. Divergem quando um manifesto funcionaria sem página e nunca o
   disse, o que é algo que a um agente serve descobrir.
6. **O descritor o leva.** `plugins()` e `describePlugin()` expõem
   `headless`, de modo que um agente que descobriu um plugin não
   precisa de uma segunda chamada para saber se ele precisa de página.

<!-- u ec19aff6b030 | 109 19.2 Resolution without a document | heading -->
### 19.2 Resolução sem documento

<!-- u daaf45759601 | 109 19.2 Resolution without a document | prose -->
O espaço de identificadores deste perfil são as rotas próprias do
manifesto -- verbos, estado, eventos. Não há atributos `data-nac-*`,
porque não há onde os pôr.

<!-- u e6e17a367429 | 109 19.2 Resolution without a document | prose -->
Um agente, então, resolve em três passos, e os três já existiam:
`plugins()` para descobrir, `describePlugin(slug)` para ler a forma
(as etiquetas, as dicas, os parâmetros e as unidades de 15.11 são o que
a torna falável), `call` / `read` / `subscribe` para agir. Não há
instantânea de `describe()`, porque não há nada a fotografar: o
manifesto É a instantânea, e ao contrário de uma página não muda
enquanto o agente a lê.

<!-- u 9933f1bcf7dd | 110 19.3 The DOM primitives fail closed | heading -->
### 19.3 Os primitivos do DOM recusam em fechado

<!-- u 825fa3a1083b | 110 19.3 The DOM primitives fail closed | prose -->
Sem documento, os primitivos das seções 1 a 14 DEVEM recusar com
`no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` e qualquer outro que resolva um
nome consultando o documento. A recusa nomeia a porta que de fato
existe (`call` / `read` / `subscribe`).

<!-- u 2634f287a6b2 | 110 19.3 The DOM primitives fail closed | prose -->
Duas notas, porque o comportamento anterior era pior do que inútil:

<!-- u e3670f12b4f6 | 110 19.3 The DOM primitives fail closed | prose -->
- Até a 2.6 esses primitivos lançavam um
  `ReferenceError: document is not defined` cru, a partir da linha que
  por acaso tocasse o documento primeiro. Isso não é um código contra o
  qual um chamador possa ramificar, e se lê como um defeito do runtime
  em vez de uma recusa.
- `validate_global()` devolvia `{ok: true}` para uma árvore que não
  existe. Um verde falso é pior do que um travamento: um passo de
  compilação podia reportar uma página conforme onde não havia página.

<!-- u 76d8e7cf4ac9 | 110 19.3 The DOM primitives fail closed | prose -->
O que isto NÃO muda: importar o runtime onde não há documento -- Node,
um worker, uma compilação SSR -- continua suportado e continua
silencioso, como desde a 2.2.1. Só CHAMAR um primitivo do DOM recusa, e
recusa pelo nome.

<!-- u 5b328b845ae6 | 111 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 Confirmação e procedência sem eventos do DOM

<!-- u 0d0942ab779e | 111 19.4 Confirmation and provenance without DOM events | prose -->
A família `nac:plugin:*` de 15.7 é despachada sobre `document`. Sem
documento, todos os lançamentos até a 2.6 a perdiam: o despacho estava
dentro de um `try/catch`, a chamada reportava sucesso, e em lugar
nenhum se dizia que uma linha tinha sido descartada. Uma ação não
auditável é o dano silencioso que a seção 7 existe para remover, e o
runtime estava a cometê-lo.

<!-- u 236c2060ddfe | 111 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` instala um canal que não é o DOM.** O receptor
  recebe `{type, detail}` com os MESMOS nomes de tipo e as MESMAS
  formas de detalhe da família do DOM: muda o canal, não o contrato. É
  ADITIVO -- onde há documento os eventos continuam a chegar a ele, de
  modo que instalar um receptor para juntar um registro de auditoria não
  retira nada de nenhum consumidor existente.
- **Um receptor NÃO DEVE lançar.** O efeito já aconteceu quando a linha
  é emitida, então um runtime NÃO DEVE desfazê-lo e NÃO DEVE tentar de
  novo. O que ele deve ao chamador é a contagem: uma linha perdida por
  um receptor que lança é informada em
  `provenanceStatus().sink_errors`.
- **Dentro do perfil, sem canal não há chamada.** Quando um plugin
  declara `headless: true` e não há nem documento nem receptor,
  `call` / `read` / `subscribe` DEVEM recusar com
  `provenance_unobservable` ANTES de despachar. A recusa nomeia
  `setEventSink` como a saída.
- **Fora do perfil, a perda é CONTADA.** Um manifesto que nunca
  declarou o perfil conserva exatamente o comportamento da 2.6 -- a
  chamada passa e a linha é descartada -- mas o descarte cai em
  `provenanceStatus().dropped`. Contar é o piso; recusar transformaria
  uma atualização numa mudança quebradora para todo adotante que hoje
  roda o runtime do lado do servidor.
- **A confirmação do efeito é outra vez a regra de 15.12.2.** O efeito
  de uma ação se confirma com o evento próprio da superfície, por
  `emitter-listen`, ou lendo estado declarado com `expect` / `diff`
  (seção 18). Nunca com um evento do DOM: não há nenhum.

<!-- u 8183dcfa95b6 | 112 19.5 What the profile does not promise | heading -->
### 19.5 O que o perfil não promete

<!-- u f07821c994ac | 112 19.5 What the profile does not promise | prose -->
- **Nada de fala.** O reconhecimento e a síntese estão fora desta
  especificação (seção 11) e este perfil não os traz para dentro.
- **Nada de transporte.** Um plugin sem tela não é automaticamente
  remoto. Como o agente e a aplicação se alcançam -- no mesmo processo,
  por um socket, através de uma fila -- é do adotante, exatamente como
  era para uma página.
- **Não é um sistema de permissões**, pela mesma razão por que o perfil
  do DOM não é: um verbo declarado é um sinal a nível de intenção e o
  servidor continua a autorizar cada chamada.
- **Não diz que uma aplicação de voz DEVA ser sem tela.** Uma página
  que existe e está marcada é o caso comum e o mais barato. Este perfil
  é para o caso em que não há página alguma.

<!-- u 270cdfa98570 | 112 19.5 What the profile does not promise | prose -->
Plugin de referência e recibo: `demos/v27-headless-voice/`, conduzido
por `scripts/run-demo-v27-headless-voice.mjs`. Ele agenda uma consulta
de ponta a ponta num processo sem `document` e sem `window`,
carregando o runtime a partir da entrada publicada do pacote; o recibo
de uma corrida sem tela é uma transcrição e uma trilha de auditoria,
não uma captura.

<!-- u c48006682db5 | 112 19.5 What the profile does not promise | prose -->
*Este documento é a especificação canônica do NAC3 v2.5. As seções 0-14
estão sem mudanças em relação à v2.4 estável. As seções 15-18 são
publicadas na v2.5; a seção 19, na v2.7. Edições neste arquivo constituem mudanças da
especificação e exigem um RFC; veja `CONTRIBUTING.md`.*
