<!-- nac3-translation-store
locale: pt
source: SPEC.md
source_version: 2.7.0
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 1 NAC3 -- Native Agent Contract | heading | heading -->
# NAC3 -- Native Agent Contract

<!-- u 68cad27de882 | 1 1 NAC3 -- Native Agent Contract | prose | prose -->
**Versão:** 2.7.0 (estável -- a superfície v2.5, os ganchos de extensão de plugin da v2.6 (descoberta, autodescrição, emitter-listen) e a superfície de autenticidade da v2.7: manifestos verificados com HMAC, procedência do despacho, o validador que sonda e as portas de superfície de 15.12)
**Status:** Versão estável. A dist-tag `latest` do npm aponta para cá; a seção 9.1 diz o que isso garante e o que uma pré-versão não garante. Este documento declara sua versão em exatamente um lugar, a linha acima. Os RFCs publicados e suas evidências de Camada 2 + Camada 3 estão listados em `README.md` e `runtime/CHANGELOG.md`.
**Licença:** Apache-2.0
**Editor:** Yujin (yujin.app)

<!-- u 0b1780790faf | 2 2 0. Purpose | heading | heading -->
## 0. Propósito

<!-- u 582895d698d2 | 2 2 0. Purpose | prose | prose -->
NAC3 é um contrato entre interfaces web e os agentes que as conduzem.
Entre os agentes estão executores de voz, intermediários LLM, bots de
RPA, ferramentas de acessibilidade e executores de testes end-to-end. O
contrato especifica:

<!-- u 7c6c7f420b83 | 2 2 0. Purpose | prose | prose -->
1. **Como os elementos são nomeados** -- para que um agente possa pedir
   "clique no botão salvar" e resolver isso para um único nó do DOM.
2. **Como os verbos se aplicam** -- para que um agente possa chamar
   `NAC.click(id)`, `NAC.fill(id, value)`, `NAC.tab(plugin, key)`, etc.,
   sem cola por aplicação.
3. **Como a conclusão é sinalizada** -- para que um agente saiba quando
   um passo terminou, com uma família de eventos determinística por papel.
4. **Como a procedência é preservada** -- para que um sistema posterior
   consiga distinguir um clique real do usuário de um sintetizado.

<!-- u 878edf1e669e | 2 2 0. Purpose | prose | prose -->
O NAC3 acrescenta uma camada fina sobre qualquer framework com que você
já renderize. Ele não substitui ARIA, React, Vue nem o seu design
system.

<!-- u c5107b92723f | 3 3 1. Roles | heading | heading -->
## 1. Papéis

<!-- u b4f9560e4b2f | 3 3 1. Roles | prose | prose -->
Todo elemento do DOM relevante para um agente carrega `data-nac-role`.
Os papéis canônicos são:

<!-- u dfae9890f1ae | 3 3 1. Roles | prose | prose -->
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

<!-- u b08cd46560d8 | 3 3 1. Roles | prose | prose -->
Os papéis fora desta lista ficam reservados para uso futuro. Um runtime
NAC-strict DEVERIA rejeitar papéis desconhecidos no momento do registro
(v2.2). Um runtime NAC-permissive PODE tratar papéis desconhecidos como
`action` por compatibilidade retroativa (o padrão em v1.9 e v2.0).

<!-- u 4252e24a246a | 3 3 1. Roles | prose | prose -->
Esta tabela é a lista normativa, e ela é publicada como dado: o catálogo
legível por máquina em `api/latest/contract.json` carrega todos os
papéis que o runtime de referência aceita, cada um marcado com
`declared_in_spec_table` para que as duas listas possam ser comparadas
sem ler prosa. Elas coincidem na v2.5. Qualquer divergência futura fica
visível nessa marca, em vez de escondida numa diferença de opinião entre
um documento e uma implementação.

<!-- u ae2acf06f5be | 4 4 2. Names | heading | heading -->
## 2. Nomes

<!-- u d732bc7953d1 | 4 4 2. Names | prose | prose -->
Todo elemento resolvível por um agente carrega `data-nac-id`. O id é:

<!-- u 4984c2cad541 | 4 4 2. Names | prose | prose -->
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

<!-- u 889014ee5ece | 4 4 2. Names | prose | prose -->
Prefixos de id reservados (desde 2.1):

<!-- u 1c4cc568753b | 4 4 2. Names | prose | prose -->
| Prefixo | Reservado para |
|--------|--------------|
| `tab.` | Botões de aba. O papel DEVE ser `tab`. |
| `modal.` | Elementos com escopo de modal. O papel é o do widget folha. |
| `field.` | Forma abreviada de campo de formulário. O papel DEVE ser `field` ou `option`. |
| `confirm.` | Diálogos de confirmação. |

<!-- u 2a54888e0697 | 5 5 3. Verbs | heading | heading -->
## 3. Verbos

<!-- u d70d8aad531c | 5 5 3. Verbs | prose | prose -->
Um elemento com `data-nac-role="action"` PODE carregar `data-nac-action="<verb>"`
nomeando o que ele faz. O verbo é um identificador livre em snake-case
acordado entre o host e o agente. Verbos comuns:

<!-- u 746c48370f66 | 5 5 3. Verbs | prose | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

<!-- u 956edf53a876 | 5 5 3. Verbs | prose | prose -->
`NAC.click_by_verb(plugin, verb)` resolve um verbo para a única ação sob
aquele plugin e clica nela. Várias ações compartilhando o mesmo verbo
sob um plugin é um erro de manifesto (lint: `duplicate_verb`).

<!-- u 28e680935920 | 6 6 4. Manifest | heading | heading -->
## 4. Manifesto

<!-- u 6b623deee5e0 | 6 6 4. Manifest | prose | prose -->
Todo plugin PODE registrar um manifesto via:

<!-- u d0d1394734ea | 6 6 4. Manifest | prose | prose -->
O manifesto é a fonte de verdade voltada ao agente. Um intermediário LLM
que decide "o usuário disse 'salvar'" consulta o manifesto do plugin,
encontra o verbo `save` e emite `NAC.click_by_verb('invoice', 'save')`.

<!-- u a6be4d566708 | 7 7 4.1 Required fields | heading | heading -->
### 4.1 Campos obrigatórios

<!-- u d190057894b0 | 7 7 4.1 Required fields | prose | prose -->
- `plugin_slug` -- casa com o `data-nac-plugin` do elemento hospedeiro.
- `nac_version` -- a versão do NAC3 com a qual este manifesto afirma
  estar conforme. O runtime rejeita manifestos que declaram uma versão
  superior à dele.

<!-- u 58cac67a09e6 | 8 8 4.2 Optional fields | heading | heading -->
### 4.2 Campos opcionais

<!-- u 87ea0145c2ce | 8 8 4.2 Optional fields | prose | prose -->
- `elements[]` -- o catálogo de widgets nomeados. Cada entrada DEVE ter
  `id` e `role`.
- `tabs[]` -- um array de primeiro nível separado, para abas. Equivale a
  entradas de `elements[]` com `role:'tab'`. As duas formas são válidas.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- subcoleções
  tipadas; a mesma semântica de `elements[]` filtrado por papel. As
  demos escolhem a forma que fica mais legível para pessoas.

<!-- u 861bb13de4fc | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | heading | heading -->
#### `undrivable_until` -- uma superfície com portão, declarada (2.7.0)

<!-- u 028323761f17 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
Uma entrada de `elements[]` PODE levar `undrivable_until: '<nac_id>'`:
o id do elemento que precisa ser operado antes deste. É a declaração
honesta de uma superfície que está pintada e declarada mas vive atrás
de um painel fechado, de uma gaveta recolhida ou de um passo ao qual
ainda não se chegou.

<!-- u 3b4fa5a36825 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
Disso seguem três coisas, e nenhuma delas afrouxa nada:

<!-- u f19302d0ce42 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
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

<!-- u 0256a2626323 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
Sem o campo nada muda, então cada manifesto publicado antes da 2.7.0
conserva o comportamento que tinha. O campo foi adicionado porque a
própria página inicial deste projeto não tinha como expressá-lo: a
sondagem reportou sete constatações corretas e inúteis para um painel
de chat que está fechado de propósito, e as únicas alternativas eram
deixar de declarar a superfície -- pior para o agente -- ou deixar de
pintá-la até que se abra, o que é reescrever um widget publicado
(auditoria N-39).

<!-- u 3a8b6f4f8129 | 10 10 4.3 i18n | heading | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 10 10 4.3 i18n | prose | prose -->
Todo `label_i18n` DEVE cobrir todas as 10 locales do NAC3:

<!-- u fa9df7559758 | 10 10 4.3 i18n | prose | prose -->
`i18n_strict: 'permissive'` em `NAC.autoRegister.watch()` permite
cobertura parcial durante uma migração brownfield; manifestos de
produção deveriam publicar as 10 locales.

<!-- u 8e091f9449e8 | 10 10 4.3 i18n | prose | prose -->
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

<!-- u 672b32007192 | 11 11 4.3.1 What the ten locales are a requirement ON | heading | heading -->
#### 4.3.1 Sobre o que recai a exigência das dez locales

<!-- u e01d2e357587 | 11 11 4.3.1 What the ten locales are a requirement ON | prose | prose -->
A exigência acima recai sobre o **manifesto de quem adota** -- o mapa
`label_i18n` que um agente lê para nomear um elemento no idioma do
usuário. Ela NÃO recai sobre o idioma deste documento, e nada no NAC3
obriga uma implementação a publicar a própria documentação em dez
idiomas.

<!-- u 6345c3141c02 | 12 12 4.3.2 Normative language of this specification | heading | heading -->
#### 4.3.2 Idioma normativo desta especificação

<!-- u 0496b01c0221 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
O texto normativo do NAC3 é o **inglês**: o `SPEC.md` na raiz do
repositório da especificação, renderizado em
`https://yujin.app/nac-spec/SPEC.html`.

<!-- u 5ac523ec3a00 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
A especificação também é publicada como traduções automáticas em
`i18n/<locale>/SPEC.md`. Essas traduções são **não normativas**. Cada
uma declara, num banner que o leitor vê e num frontmatter legível por
máquina, qual revisão do inglês ela traduz e quanto dela cobre; o banner
é obrigatório, e uma tradução publicada sem banner é um defeito da
publicação, não da tradução. Quando uma tradução e o texto em inglês
divergem, vale o texto em inglês, e uma afirmação de conformidade é uma
afirmação contra o texto em inglês.

<!-- u 22e3daff7a29 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
Uma tradução atrasada em relação ao inglês **nunca bloqueia a
publicação do inglês**. O texto normativo sai quando está pronto; uma
tradução velha é reportada, unidade por unidade, e a versão vai ao ar.
Nove artefatos automáticos não têm veto sobre o documento que traduzem.
Até a 2.5.1 as nove cobriam 34 das 83 seções e nada dizia isso;
agora elas são produzidas a partir de um repositório por idioma, e o
procedimento é `docs/TRANSLATION_PASS.md`.

<!-- u a168e1e445ba | 13 13 5. Public API | heading | heading -->
## 5. API pública

<!-- u e99a6820076b | 14 14 5.1 Imperative | heading | heading -->
### 5.1 Imperativa

<!-- u 935555476ddb | 15 15 5.1.1 Conformance helper (v2.2) | heading | heading -->
### 5.1.1 Auxiliar de conformidade (v2.2)

<!-- u 61773eab5781 | 15 15 5.1.1 Conformance helper (v2.2) | prose | prose -->
`NAC.bindAction(el, handler, ctx)` é a forma conforme à especificação de
ligar um handler de clique. Ele emite `nac:action:succeeded` (ou
`:failed`) automaticamente depois que o handler roda (síncrono, com
exceção ou Promise). Devolve um desvinculador. Use isso em vez de um
`addEventListener('click', ...)` cru sempre que o host suportar; código
brownfield pode continuar emitindo o evento manualmente como antes.

<!-- u f3cb221e90bf | 16 16 5.1.3 Field editor (v2.3) | heading | heading -->
### 5.1.3 Editor de campo (v2.3)

<!-- u d53a2b25eb60 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
`NAC.edit_field(nac_id)` abre um modal que permite a uma pessoa (ou a um
agente em seu nome) editar qualquer campo de texto com ferramentas no
estilo de um processador de texto:

<!-- u 7bdd9e99f71e | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
O modal se registra sob `plugin_slug='nac_editor'` com estes verbos
invocáveis pelo NAC3:

<!-- u 223097f9e322 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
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

<!-- u 9b5784a95c17 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
Esc fecha (cancela). Ctrl/Cmd+Enter salva. Um clique no fundo do overlay
cancela.

<!-- u 4a9ebc2b57dd | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
A seção 13 da especificação vai formalizar o contrato na v2.3; o runtime
v2.2 já publica uma implementação de referência funcionando para que
quem adota possa ligá-la hoje. Disponível em qualquer campo via:

<!-- u 8aff4d81ab57 | 17 17 5.1.4 Action payload + invoke (v2.3) | heading | heading -->
### 5.1.4 Carga da ação + invoke (v2.3)

<!-- u 8dbd703fb6af | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
As ações do NAC v2.2 são de clicar e pronto: um agente dispara
`NAC.click(id)` ou `NAC.click_by_verb(plugin, verb)` e o host faz o que
faz. Isso funciona para ações de verbo e estado (`save`, `cancel`,
`submit`, `delete`) mas desmorona quando uma ação precisa de **dados**
do agente -- `utter(text)`, `search(query)`, `send_message(body)`,
`upload(file)`, `schedule(date)`, `translate(text, target_lang)`. O host
não tem como receber a carga do agente por meio de um clique sintético.

<!-- u 121175aff245 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
A v2.3 fecha essa lacuna. O contrato é aditivo: os verbos no estilo
clique continuam funcionando sem mudança.

<!-- u 1e70a9ba51ec | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.invoke` despacha um `CustomEvent` `nac:action:requested` no
elemento hospedeiro (borbulha até document) com:

<!-- u af505024f97e | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
O host escuta `nac:action:requested`, processa a carga e emite
`nac:action:succeeded` (ou `nac:action:failed`) com o mesmo
`request_id` no detalhe. O runtime correlaciona por `request_id` e
resolve a Promise do agente.

<!-- u abc54909999b | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
O timeout padrão é de **30 segundos** (contra 5 s para o clique).
Pode ser trocado com `opts.timeout`. No vencimento, a Promise rejeita
com `NacError('timeout', ...)`. Como no clique, um timeout significa
falha real: quem chamou DEVE tratá-lo como tal, a menos que tenha
prova do efeito por outro canal.

<!-- u f20ea060f5a1 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.utter(id, opts)` é o atalho ergonômico para o verbo com carga
mais comum. Equivale a:

<!-- u 494cdb0b8183 | 18 18 Manifest declaration | heading | heading -->
#### Declaração no manifesto

<!-- u 237fe9674ed4 | 18 18 Manifest declaration | prose | prose -->
Uma ação que leva carga declara o esquema dessa carga na sua entrada
do manifesto, por rastreabilidade e pelas ferramentas:

<!-- u 6332c86c203d | 18 18 Manifest declaration | prose | prose -->
`payload_schema` é **informativo na v2.5**, e o runtime de referência
não o lê de forma alguma: o campo é aceito num manifesto, viaja em
`NAC.manifest()` e nunca é validado contra nada.
`NAC.STRICT_VALIDATION` -- cujo padrão de fato virou `true` na 2.3.0
-- cobre somente os achados de papel de manifesto e DOM; nunca cobriu
cargas. Então um agente NÃO DEVE supor que uma carga foi verificada
porque um esquema foi declarado: hoje a única validação que acontece é
a que o agente faz antes de enviar.

<!-- u 5f7dd2251b4c | 18 18 Manifest declaration | prose | prose -->
Os esquemas são deliberadamente simples (um subconjunto com forma de
JSON-Schema) para que um runtime consiga validar sem embarcar um
validador completo de JSON-Schema, e essa segue sendo a intenção de
projeto para quando a exigência entrar.

<!-- u ae2f311ea77f | 18 18 Manifest declaration | prose | prose -->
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

<!-- u a8a904fe4f7c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading | heading -->
#### Semântica do estado desabilitado (correção da v2.3 vinda da alpha.2)

<!-- u 1c4abe1b856c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
`NAC.invoke` NÃO rejeita quando o elemento alvo tem `disabled` ou
`aria-disabled='true'` definidos. O atributo HTML `disabled` é uma
guarda de clique da interface; `invoke` é um pedido lógico com carga,
não um clique sintético. Hosts que precisem recusar um invoke com base
no estado da interface DEVEM fazê-lo no seu listener de
`nac:action:requested` e emitir `nac:action:failed` com um código de
erro que signifique algo.

<!-- u 6840d6a4d6c1 | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
`NAC.click`, por outro lado, AINDA rejeita em elementos desabilitados
(a semântica do clique é preservada). Cobertura de testes:
`runtime/test/v23-invoke.mjs` T7/T8/T9.

<!-- u 81d52460e217 | 20 20 Conformance: hosts that support invoke MUST | heading | heading -->
#### Conformidade: hosts que suportam invoke DEVEM

<!-- u 55f1c3270fad | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
1. Declarar `actions[].payload_schema` na entrada do manifesto.
2. Escutar `nac:action:requested` (ou usar um listener genérico que
   filtre por `detail.action_id` + `detail.verb`).
3. Emitir `nac:action:succeeded` -- com `detail.request_id` devolvido
   igual -- depois de processar, ou `nac:action:failed` (com o código
   em `detail.error`) em caso de falha.
4. NUNCA emitir um evento `:succeeded` com um `request_id` que não
   receberam (evita cruzamento entre invocações concorrentes).

<!-- u baa88e13de62 | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
Hosts que NÃO suportam invoke seguem operando normalmente sob
`NAC.click()` e `NAC.click_by_verb()`. Agentes que chamam
`NAC.invoke()` contra um host sem uma entrada
`actions[].payload_schema` ainda vão receber um `request_id`, mas o
runtime não pode garantir a entrega; o timeout dispara aos 30 s.

<!-- u eeaad94068b6 | 21 21 Why this matters | heading | heading -->
#### Por que isso importa

<!-- u 282e3ea6a073 | 21 21 Why this matters | prose | prose -->
A superfície agêntica completa deixa de ser "uma lista de botões" e
passa a ser "uma lista de botões + entradas estruturadas". Um anúncio
de voz passa a ser invocável por NAC.invoke. Uma barra de busca passa a
ser invocável por NAC.invoke. Um upload de arquivo passa a ser
invocável por NAC.invoke. Mesmo protocolo, mesma procedência, mesma
semântica de confirmação.

<!-- u 828f3eb13a49 | 21 21 Why this matters | prose | prose -->
O primeiro adotante de referência é o **Atlas Pro**: seu elemento
`atlas_pro_ad.mic` declara tanto o verbo `listen` (só clique, o que já
existia) quanto `utter` (com carga). O mesmo laço conversacional de
`/parse` + `/tts` conduz nos dois casos; agentes que têm STT chamam
`listen`, e agentes que têm o próprio modelo de linguagem chamam
`utter`.

<!-- u 3e2476dc9b6d | 22 22 Forward modalities (anticipated, no spec change required) | heading | heading -->
#### Modalidades futuras (previstas, sem mudança de especificação)

<!-- u 96e747f48094 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
`invoke` é deliberadamente agnóstico de modalidade, para que famílias
de entrada futuras se encaixem sem quebrar o contrato:

<!-- u 7b40b2227261 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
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

<!-- u 93d49eb65964 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
Cada modalidade segue o mesmo protocolo de eventos
`nac:action:requested` -> `nac:action:succeeded` / `:failed`, a mesma
correlação por `request_id`, a mesma semântica de timeout. O runtime
continua pequeno; o vocabulário de verbos cresce por convenção entre
hosts e agentes. Atalhos ergonômicos (`NAC.utter`, `NAC.search`,
`NAC.watch`, etc.) podem ser acrescentados depois sem reespecificar
nada, porque cada um é um invólucro fino sobre `invoke`.

<!-- u 0b074c9e1737 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading | heading -->
### 5.1.5 Resolução em shadow DOM -- raízes abertas (v2.3)

<!-- u 1636464273f9 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose | prose -->
O runtime resolve referências `data-nac-id` através de raízes shadow
abertas, de forma recursiva. Uma página pode montar Web Components com
`attachShadow({mode:'open'})`, colocar atributos `data-nac-*` em
elementos dentro da árvore shadow, e qualquer chamador do NAC3
(`NAC.click`, `NAC.fill`, `NAC.invoke`, etc.) resolve o alvo de forma
transparente.

<!-- u b3a1385f2a5d | 24 24 Resolution algorithm | heading | heading -->
#### Algoritmo de resolução

<!-- u 9b00de664df3 | 24 24 Resolution algorithm | prose | prose -->
Para um seletor `S` (tipicamente `[data-nac-id="..."]`) contra uma raiz
`R` (tipicamente `document`):

<!-- u 5f20e7f1e3d3 | 24 24 Resolution algorithm | prose | prose -->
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

<!-- u bde7cd44c2f1 | 25 25 Event propagation | heading | heading -->
#### Propagação de eventos

<!-- u 872114c02287 | 25 25 Event propagation | prose | prose -->
Eventos emitidos por hosts dentro de raízes shadow DEVEM definir
`composed: true` para que listeners no nível de document os recebam. O
runtime do NAC3 já emite todos os seus próprios eventos com
`composed:true`; o código do host que emite eventos `nac:*` à mão é
responsável pelo mesmo. Sem `composed:true` o evento para na fronteira
do shadow e a maquinaria de correlação do runtime nunca o vê.

<!-- u 4fd85059ee08 | 26 26 Author responsibility | heading | heading -->
#### Responsabilidade de quem escreve o componente

<!-- u fa8b14bc2a42 | 26 26 Author responsibility | prose | prose -->
Quem escreve o componente precisa:

<!-- u 29626dc95548 | 26 26 Author responsibility | prose | prose -->
1. Colocar `data-nac-id`, `data-nac-role`, `data-nac-action` nos
   elementos operáveis dentro da raiz shadow.
2. Definir `composed:true` em qualquer evento próprio que o host emita
   para sinalizar um contrato do NAC3 (`nac:action:succeeded`,
   `nac:field:changed`, etc.).
3. Evitar `<slot>` para elementos que precisam ficar isolados no
   shadow -- nós colocados num slot vivem no light DOM e são resolvidos
   lá.

<!-- u 818fc31bb7f1 | 26 26 Author responsibility | prose | prose -->
Para raízes shadow abertas não é necessária nenhuma dica no manifesto
nem nenhuma ativação no runtime; a resolução é automática.

<!-- u 465f7ae635af | 27 27 Reference implementation | heading | heading -->
#### Implementação de referência

<!-- u 2a8c8ecad562 | 27 27 Reference implementation | prose | prose -->
O runtime de referência expõe dois auxiliares internos,
`_deepQuery(selector, root)` e `_deepQueryAll(selector, root)`, que
fazem a caminhada. Os auxiliares públicos `NAC.click`, `NAC.fill`,
`NAC.invoke`, `NAC.describe`, etc., passam todos pelas variantes
profundas.

<!-- u cce9bcee3ad4 | 28 28 Demos and tests | heading | heading -->
#### Demos e testes

<!-- u 3d3ef999b0ae | 28 28 Demos and tests | prose | prose -->
- `example-v23-shadow-open.php` -- demos de shadow aberto aninhado em
  1, 2 e 3 níveis.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- cobertura unitária,
  incluindo o limite de profundidade.

<!-- u 27cadaa47199 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | heading | heading -->
### 5.1.6 Resolução em shadow DOM -- raízes fechadas, exposição voluntária (v2.3)

<!-- u e1bdc1f1cb70 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | prose | prose -->
Raízes shadow fechadas (`attachShadow({mode:'closed'})`) são opacas de
fora do código de quem escreveu o componente: é uma fronteira de
segurança do navegador, não uma decisão do NAC3. O NAC3 não consegue
alcançar o interior a menos que quem escreveu o componente exponha
voluntariamente uma superfície consultável pelo contrato abaixo.

<!-- u cc5e4a5b830e | 30 30 The `el.nac3` interface contract | heading | heading -->
#### O contrato de interface `el.nac3`

<!-- u 76ac0cb03f1e | 30 30 The `el.nac3` interface contract | prose | prose -->
Um elemento customizado PODE expor um objeto de interface no seu
hospedeiro, por meio de um getter chamado `nac3`:

<!-- u 9d8b08a63d0f | 30 30 The `el.nac3` interface contract | prose | prose -->
Componentes aderem implementando o getter. Componentes que NÃO aderem
seguem inacessíveis para os chamadores do NAC3 (suas partes internas
permanecem privadas, como o navegador pretende).

<!-- u d267ac2618bd | 31 31 Resolution semantics | heading | heading -->
#### Semântica da resolução

<!-- u d5f238d3820d | 31 31 Resolution semantics | prose | prose -->
Durante `_deepQuery(selector)`, para cada elemento visitado `el` com
`el.shadowRoot === null`:

<!-- u 3955816b33aa | 31 31 Resolution semantics | prose | prose -->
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

<!-- u 75f86a587f3d | 32 32 Error event detail shapes | heading | heading -->
#### Forma do detalhe dos eventos de erro

<!-- u d89cbc6658d3 | 32 32 Error event detail shapes | prose | prose -->
Detalhe de `nac:shadow_blocked`:

<!-- u c01abbbc2bac | 32 32 Error event detail shapes | prose | prose -->
Detalhe de `nac:shadow_protocol_violation`:

<!-- u cdc7ee5d5dc1 | 32 32 Error event detail shapes | prose | prose -->
Os dois eventos borbulham (`bubbles: true`) e cruzam as fronteiras do
shadow (`composed: true`). A deduplicação é por hospedeiro, por meio de
um WeakSet mantido pelo runtime; um mesmo hospedeiro emite cada evento
**no máximo uma vez por carregamento de página**.

<!-- u 5fd63d2eb19d | 33 33 Why voluntary | heading | heading -->
#### Por que é voluntário

<!-- u 64413da3b9b6 | 33 33 Why voluntary | prose | prose -->
A opacidade do shadow fechado é imposta pelo navegador. Mesmo que o
NAC3 definisse um mecanismo não voluntário, o navegador o impediria. A
exposição voluntária deixa quem escreve o componente com controle total
de como a sua superfície pública se apresenta para os agentes.

<!-- u 374ef204681b | 33 33 Why voluntary | prose | prose -->
O custo é a adesão componente por componente; o benefício é que agentes
conformes ao NAC3 funcionam contra design systems com componentes de
shadow fechado (Salesforce Lightning, alguns componentes do GitHub
Primer, widgets sensíveis por segurança) sem código adaptador por
componente.

<!-- u 08aa8d40de06 | 34 34 Demos and tests | prose | prose -->
- `example-v23-shadow-closed.php` -- o caso positivo
  (`<todo-card-closed-exposed>`) e o negativo
  (`<todo-card-closed-blind>`) lado a lado, com painéis de veredito +
  log de eventos ao vivo.
- `runtime/test/v23-shadow.mjs` T4-T9 -- cobertura unitária de cada
  família de eventos de erro, mais a semântica de deduplicação.
- `guides/SHADOW_DOM_CLOSED.md` -- guia para quem escreve componentes.

<!-- u 230b5b4555fa | 35 35 5.1.7 Auth-aware capabilities (v2.3) | heading | heading -->
### 5.1.7 Capacidades cientes de autorização (v2.3)

<!-- u eb36568e63b4 | 35 35 5.1.7 Auth-aware capabilities (v2.3) | prose | prose -->
O NAC3 v2.3 permite que o manifesto declare, por ação, quais
capacidades são exigidas, e com isso trava `NAC.click` e `NAC.invoke`
antes do despacho. O agente recebe uma recusa rápida
(`code='capability_required'`) em vez de uma ida e volta que falha no
servidor.

<!-- u 3394e13a69f2 | 36 36 Manifest declaration | prose | prose -->
Uma exigência de capacidade se prende no nível do elemento ou no nível
do verbo. Se as duas estiverem presentes, vence a do verbo.

<!-- u ed181c92022d | 36 36 Manifest declaration | prose | prose -->
Para semântica de E lógico ("o usuário precisa de TODAS estas
capacidades"), declare cada uma por meio de ações travadas separadas,
ou componha no host, no listener de `nac:action:requested`.

<!-- u 41895cfbb955 | 37 37 Public API | heading | heading -->
#### API pública

<!-- u 5c22e765201e | 37 37 Public API | prose | prose -->
`setCapabilities` substitui o conjunto inteiro (use no login ou na
renovação de sessão). `grantCapability` / `revokeCapability` são
incrementais. `userCapabilities` devolve um array com um retrato do
estado. `setCapabilities(null)` limpa o conjunto.

<!-- u 519e43ca0c04 | 37 37 Public API | prose | prose -->
Os hosts chamam isso sempre que o papel do usuário muda. O conjunto
vive no runtime; nenhum recarregamento de manifesto é necessário.

<!-- u 4147b564fd7d | 38 38 Gate semantics | heading | heading -->
#### Semântica da trava

<!-- u b7a3a617e58d | 38 38 Gate semantics | prose | prose -->
Antes do despacho, `NAC.click(id)` e `NAC.invoke(id, payload)` buscam a
entrada correspondente do manifesto (elemento + verbo), leem
`requires_capability` e chamam `_hasCapability`:

<!-- u 55539817baee | 38 38 Gate semantics | prose | prose -->
- Nenhuma exigência declarada -> permite.
- Exigência declarada e o conjunto atual a satisfaz -> permite.
- Exigência declarada e o conjunto atual NÃO a satisfaz -> rejeita com
  `NacError('capability_required', ...)` E emite
  `nac:command:rejected` com `detail.reason='capability_required'`.

<!-- u 61bc21f3c289 | 38 38 Gate semantics | prose | prose -->
A trava roda DEPOIS das verificações de `not_found` / `disabled` /
`hidden` no `click`, para que a falha mais específica venha à
superfície. No `invoke`, a trava roda antes de o evento de pedido
disparar (o host nunca vê uma tentativa não autorizada).

<!-- u 03badbc3eb0d | 39 39 Why this matters | prose | prose -->
Sem a trava, um agente que chama `NAC.click('finance.delete')` ou tem
sucesso (nenhuma trava de autorização -> buraco de segurança) ou falha
no servidor com um 403 vários segundos depois. Com a trava, o agente
descobre de forma síncrona que lhe falta a capacidade e pode reagir
como convém (pedir outro fluxo, pedir elevação de permissão, mostrar a
restrição ao usuário).

<!-- u e2ef7786fa19 | 39 39 Why this matters | prose | prose -->
Isso complementa -- não substitui -- a autorização no servidor. Os
hosts DEVEM continuar aplicando as permissões no servidor. A trava do
cliente é uma otimização de experiência e um sinal no nível da
intenção, não uma fronteira de segurança.

<!-- u cda6b9e803c0 | 40 40 Demos and tests | prose | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 asserções cobrindo
  consultar e definir, conceder e revogar, a trava do clique, a trava
  do invoke, a resolução entre nível de verbo e nível de elemento, a
  semântica de OU lógico, a limpeza com null, a recusa de entradas
  inválidas e a regressão das ações sem trava.

<!-- u 79530c72b823 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | heading | heading -->
### 5.1.2 Flag de validação estrita (v2.2; padrão invertido na v2.3)

<!-- u 7206e583b3eb | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
`NAC.STRICT_VALIDATION` (booleano). Quando `true`, `NAC.register()`
lança um `Error` com `code='strict_validation'` e um array `findings`
em qualquer um destes casos:

<!-- u 1f68e4a109ee | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `manifest_role_unknown` -- o papel da entrada está fora do conjunto
  canônico.
- `tab_id_manifest_role_drift` -- o id casa com `^tab\.` mas o papel
  não é `'tab'`.
- `manifest_dom_role_mismatch` -- o `data-nac-role` do elemento montado
  no DOM difere do papel da entrada do manifesto.

<!-- u c981b4852469 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
**Valor padrão:**

<!-- u 1aa996774f91 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- **v2.2.x:** `false` (só avisa). Quem adotava precisava de uma janela
  de migração.
- **v2.3.x:** **`true`** (lança). A janela de migração fechou com a
  linha v2.2. Quem adota com manifestos cheios de desvios sai disso
  definindo `NAC.STRICT_VALIDATION = false` ANTES de qualquer chamada a
  `register()`.
- **v3.0:** a flag é removida (estrito é o único modo).

<!-- u cf1e1b799422 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
Veja `guides/MIGRATION_v2.2_to_v2.3.md` para o roteiro de limpeza dos
achados de desvio.

<!-- u cdd2e2a2034f | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
Todos os métodos assíncronos rejeitam com um `NacError` cujo `code` é
um destes:

<!-- u 7cdfcbe3b161 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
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

<!-- u d50c9290e353 | 42 42 5.2 Introspection | heading | heading -->
### 5.2 Introspecção

<!-- u 68e75bf70e68 | 43 43 5.3 Data tables (since 2.1) | heading | heading -->
### 5.3 Tabelas de dados (desde 2.1)

<!-- u e835e9440f25 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
As primitivas de tabela de dados NÃO fazem parte do runtime central
(`js/nac.js` / o `nac.mjs` do `@nac3/runtime`). Elas vêm no módulo de
extensões para brownfield `js/nac-v2-extensions.js` (publicado como
`@nac3/runtime/extensions`), que as prende ao mesmo objeto
`window.NAC` depois de carregar. Carregue o módulo de extensões depois
do runtime central para ter a superfície `dt_*`:

<!-- u 1702f2abb7ea | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
Os métodos abaixo só existem quando o módulo de extensões está
carregado; chamá-los num runtime só com o núcleo não faz nada / devolve
`undefined`.

<!-- u ebe9fa027ecd | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
Uma tabela de dados tem um `subkind`:

<!-- u 731086aa49b1 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
- `collection` -- linhas ordenadas, com confirmação transacional
  opcional. Usada para linhas de nota fiscal, itens de carrinho,
  entradas de log.
- `matrix` -- uma grade de linha x coluna em que cada célula carrega um
  valor. Usada para matrizes de permissão, grades de horário.
- `matrix-singletree` -- uma matriz em que cada linha se colapsa numa
  árvore (raro).

<!-- u bf57d7617b5a | 44 44 5.4 Strict resolution + disambiguation (v2.4) | heading | heading -->
### 5.4 Resolução estrita + desambiguação (v2.4)

<!-- u 5ce8d66447ea | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
O NAC3 v2.4 torna **estrita** a resolução de id, verbo, qualificador e
rótulo. Os verbos que resolvem um pedido para um único elemento do DOM
-- `click_by_verb`, `tab` (na forma de um argumento) e `tab_by_label`
-- não adivinham mais. Quando um pedido resolve para zero candidatos ou
para mais de um, o runtime lança um `NacError` carregando a lista de
candidatos E emite um evento `nac:disambiguation_requested`, em vez de
despachar silenciosamente para o primeiro parecido.

<!-- u 1360c72f2adf | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
Este é o invariante de **dano silencioso zero**. Ele existe para
software assistivo e para agentes, onde um despacho silencioso para o
elemento errado sem caminho de recuperação é um bloqueador de
segurança. O comportamento tolerante de antes da 2.4 -- um fallback com
`indexOf` por substring que resolvia para o primeiro parecido -- foi
removido.

<!-- u 61c212ab5c75 | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
> Compatibilidade retroativa: a v2.4 é uma mudança de
> *comportamento do contrato*. Caminhos de código que já passavam
> argumentos sem ambiguidade seguem funcionando igual. Caminhos de
> código que dependiam do fallback tolerante com `indexOf` para
> resolver para o primeiro parecido agora vão lançar exceção -- por
> projeto.

<!-- u 9ded25436c09 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | heading | heading -->
#### 5.4.1 Casamento estrito de qualificador (`click_by_verb`)

<!-- u 03e301b58109 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`click_by_verb(plugin, verb, opts?)` escolhe entre nós do DOM que
compartilham `data-nac-action="<verb>"`. Quando `opts.qualifier` (uma
string) é fornecido, um elemento casa **somente** se o seu
`data-nac-id` satisfizer:

<!-- u 3c202d4daa0e | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
Ou seja: igualdade exata do id, ou um sufixo ancorado depois de um
separador `__`. **Não há fallback por substring**. Um qualificador que
é apenas uma substring de um id (não igual, não um `__suffix`
ancorado) NÃO casa.

<!-- u a814e14491fc | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
- 0 casamentos -> lança `NacError('no_matching_instance', ...)`.
- exatamente 1 casamento -> resolve e clica.
- >1 casamentos -> lança `NacError('ambiguous_qualifier', ...)`.

<!-- u 4218e75d95da | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`opts.qualifier_ordinal` (um número) escolhe por posição entre todos os
elementos do DOM que compartilham o verbo, sem passar pelo casamento de
qualificador.

<!-- u d62dc6b56ca3 | 46 46 5.4.2 Strict id resolution (`tab`) | heading | heading -->
#### 5.4.2 Resolução estrita de id (`tab`)

<!-- u 1a464a4756f3 | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
Forma de um argumento de `tab(plugin, id)`: um casamento exato de
`data-nac-id` no DOM vence. Caso contrário, o runtime procura
instâncias cujo id comece com `id + "__"`:

<!-- u 2cae0a8b088f | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
- 0 instâncias qualificadas e nenhum id exato -> `no_matching_instance`.
- exatamente 1 -> resolve.
- >1 -> `ambiguous_tab` (passe o id qualificado completo).

<!-- u 9dd62e535c05 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | heading | heading -->
#### 5.4.3 Resolução estrita por rótulo (`tab_by_label`)

<!-- u 6bd19a3dd928 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | prose | prose -->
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

<!-- u 4da1ef43f342 | 48 48 5.4.4 Error codes | heading | heading -->
#### 5.4.4 Códigos de erro

<!-- u b30b09fb4fb9 | 48 48 5.4.4 Error codes | prose | prose -->
| `err.code` | Lançado por | Significado |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (qualificador), `tab` | nenhum elemento casa com o qualificador / id |
| `ambiguous_qualifier`  | `click_by_verb` | mais de 1 elemento casa com o qualificador |
| `ambiguous_tab`        | `tab`           | mais de 1 instância qualificada `id__` casa |
| `ambiguous_label`      | `tab_by_label`  | mais de 1 aba casa com o rótulo (em qualquer nível) |
| `not_found`            | `tab_by_label`  | nenhuma aba casa com o rótulo |

<!-- u 2eacef367ba7 | 49 49 5.4.5 The `err.candidates` shape | heading | heading -->
#### 5.4.5 A forma de `err.candidates`

<!-- u d9e50d2513fb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
Todo erro de desambiguação carrega um array `candidates`. Cada
candidato é exatamente:

<!-- u bc9f0faf0ccb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
`nac_id` é o `data-nac-id` do elemento. `label` é resolvido preferindo
`aria-label`, depois o `textContent` aparado (cortado em 120
caracteres), e por fim recorrendo ao `data-nac-id`. A lista é validada
contra o DOM: ela nomeia os elementos reais entre os quais quem chamou
pode escolher. `NacError` mescla `candidates` no `Error` lançado, então
`err.code`, `err.message` e `err.candidates` ficam todos preenchidos.

<!-- u 652f14fc6baa | 50 50 5.4.6 The `nac:disambiguation_requested` event | heading | heading -->
#### 5.4.6 O evento `nac:disambiguation_requested`

<!-- u 595fd49c77a0 | 50 50 5.4.6 The `nac:disambiguation_requested` event | prose | prose -->
Sempre que uma chamada de resolução estrita falha (nenhum casamento OU
casamentos demais), o runtime despacha um `CustomEvent`
`nac:disambiguation_requested` em `document` *além de* lançar a
exceção. A emissão é de melhor esforço: se o despacho falhar, o runtime
lança de todo modo.

<!-- u e258631d1e18 | 51 51 5.4.7 How a caller disambiguates | heading | heading -->
#### 5.4.7 Como quem chama desambigua

<!-- u 4277d2b1e5ff | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
Com a lista de candidatos em mãos (de `err.candidates` ou de
`event.detail.candidates`), quem chamou escolhe um e despacha de novo
por qualquer destes caminhos:

<!-- u 874e8bd6dc4a | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
1. **O `nac_id` completo** -- `NAC.click(candidate.nac_id)`. Este é o
   caminho canônico de recuperação: o candidato já carrega o id exato.
2. **O `__suffix` ancorado** -- passe para `click_by_verb` o sufixo
   exato da instância como qualificador.
3. **`opts.qualifier_ordinal`** -- seleção por posição entre os
   elementos que compartilham o verbo (na ordem do DOM).

<!-- u 830efd33c855 | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
A referência trabalhada é `example-v24-disambiguation.php`; o contrato
é coberto por `runtime/test/stage2-disambiguation.mjs` e
`runtime/test/stage7-strict-resolution.mjs`.

<!-- u 9a85added5a4 | 52 52 6. Events | heading | heading -->
## 6. Eventos

<!-- u 3a66eff18a73 | 52 52 6. Events | prose | prose -->
Toda ação emite um evento de conclusão determinístico. O `NAC.click()`
do runtime consulta esse evento e resolve quando ele dispara.

<!-- u 97fd131e3759 | 52 52 6. Events | prose | prose -->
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

<!-- u d6c1e7b3214b | 53 53 6.1 Event detail shape | heading | heading -->
### 6.1 Forma do detalhe do evento

<!-- u 963657156129 | 53 53 6.1 Event detail shape | prose | prose -->
O detalhe de todo evento carrega o campo canônico de id, mais `plugin`:

<!-- u 1c1a163a8447 | 54 54 6.2 Emitting from a host handler | heading | heading -->
### 6.2 Emitir de um handler do host

<!-- u e16fdbe62bd6 | 54 54 6.2 Emitting from a host handler | prose | prose -->
Um handler de clique DEVE emitir o evento de sucesso correspondente
depois do seu efeito síncrono:

<!-- u 495a09517d94 | 54 54 6.2 Emitting from a host handler | prose | prose -->
Se o trabalho for assíncrono, emita depois da resolução. Se o trabalho
falhar, emita `nac:action:failed` com `{detail: {plugin, action_id,
error: <message>}}`.

<!-- u 6edbabccfab8 | 54 54 6.2 Emitting from a host handler | prose | prose -->
O runtime v2.2 vai fornecer `NAC.bindAction(el, handler, ctx)`, que
envolve `addEventListener` e emite automaticamente.

<!-- u 7160fc51611b | 55 55 6.3 Why not use the click event itself? | heading | heading -->
### 6.3 Por que não usar o próprio evento de clique?

<!-- u 1baa670f9949 | 55 55 6.3 Why not use the click event itself? | prose | prose -->
Um evento `click` do DOM dispara antes de o handler rodar. O contrato
do NAC3 precisa saber quando o **efeito terminou**, não quando o
clique começou. Daí a família de eventos separada.

<!-- u 8c146906a8b5 | 56 56 7. Provenance | heading | heading -->
## 7. Procedência

<!-- u cda1f0fe1033 | 57 57 7.1 isTrusted | heading | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 57 57 7.1 isTrusted | prose | prose -->
`event.isTrusted` vale `true` para cliques iniciados por uma pessoa
(mouse real, tecla real, ativação por leitor de tela) e `false` para
cliques sintetizados (`element.click()`, o dispatchEvent de um
MouseEvent construído à mão, automação).

<!-- u a62b76a788d4 | 57 57 7.1 isTrusted | prose | prose -->
O NAC3 DEVE expor isso em `event.detail.is_trusted` dentro do evento de
sucesso. Hosts que executam ações sensíveis por segurança (pagamento,
exclusão) PODEM exigir `is_trusted === true` e recusar cliques
sintéticos. A demo de referência `example-v20-full.php` inclui um par
de botões (`v20_panel.istrusted_real` e `v20_panel.istrusted_fake`)
que demonstra a distinção.

<!-- u 99edfdf1816d | 58 58 7.2 HMAC-signed manifests | heading | heading -->
### 7.2 Manifestos assinados com HMAC

<!-- u eaddcc19c68b | 58 58 7.2 HMAC-signed manifests | prose | prose -->
Um manifesto PODE carregar um bloco `provenance`:

<!-- u a1e273bf09d9 | 58 58 7.2 HMAC-signed manifests | prose | prose -->
O runtime calcula o HMAC esperado sobre uma serialização estável do
manifesto (excluindo a própria assinatura) e recusa manifestos cuja
assinatura não casa. Usado por implantações multi-inquilino para
impedir que um inquilino falsifique o manifesto de outro.

<!-- u 42eadfcaf1d4 | 59 59 7.3 Threat model | heading | heading -->
### 7.3 Modelo de ameaças

<!-- u e7fda825444a | 59 59 7.3 Threat model | prose | prose -->
Veja `SECURITY.md` para o modelo de ameaças completo. A versão curta:

<!-- u e1934c89ce6b | 59 59 7.3 Threat model | prose | prose -->
- O NAC3 não autentica o **usuário**. Esse é o trabalho da sua camada
  de autenticação.
- O NAC3 autentica o **manifesto** (HMAC).
- O NAC3 distingue cliques reais de cliques sintetizados (isTrusted),
  para que um host possa recusar os últimos em verbos sensíveis.
- O NAC3 não protege contra um agente malicioso rodando com o acesso do
  usuário. Tal agente pode fazer tudo o que o usuário pode.

<!-- u 4f92477e8bbc | 60 60 8. Conformance levels | heading | heading -->
## 8. Níveis de conformidade

<!-- u f5b96249fe7b | 60 60 8. Conformance levels | prose | prose -->
Um nível se escreve **NAC3 Conformance Level 1**, **2** ou **3**. O
nome de um nível não é o nome do protocolo: um validador, um relatório
ou uma afirmação de conformidade DEVE citar um nível pelo identificador
`nac3-conformance-level-<1|2|3>` publicado em
`api/latest/levels.json`, nunca por um nome de exibição. A seção 8.1
registra os nomes que estes níveis carregavam antes da 2.5.0.

<!-- u d73a01bfbec7 | 60 60 8. Conformance levels | prose | prose -->
Uma página está em **NAC3 Conformance Level 1** se:

<!-- u c1930925a457 | 60 60 8. Conformance levels | prose | prose -->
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

<!-- u 8fea90259550 | 60 60 8. Conformance levels | prose | prose -->
Uma página está em **NAC3 Conformance Level 2** se, além disso:

<!-- u 5e795ab46846 | 60 60 8. Conformance levels | prose | prose -->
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

<!-- u f9a2abaf6fbe | 60 60 8. Conformance levels | prose | prose -->
Uma página está em **NAC3 Conformance Level 3** se, além disso:

<!-- u 31ae71ba8c81 | 60 60 8. Conformance levels | prose | prose -->
- Carrega manifestos assinados com HMAC.
- Distingue `isTrusted` para os verbos sensíveis por segurança.
- Passa `NAC.validate_global({probe: true})` com zero achados.

<!-- u c76a5cbd0d90 | 60 60 8. Conformance levels | prose | prose -->
A linha de comando do pacote NPM (`npx nac3 validate <url>`) informa o
nível mais alto que uma página alcança. (O pacote publica os binários
`nac3` e `nac`; os dois resolvem para a mesma linha de comando.)

<!-- u 45c18bc89776 | 61 61 8.1 Historical level names (v2.5) | heading | heading -->
### 8.1 Nomes históricos dos níveis (v2.5)

<!-- u e497f12e1675 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
Antes da 2.5.0 os três níveis se escreviam `NAC-1`, `NAC-2` e `NAC-3`.
Esses nomes estão a um hífen de distância do nome do protocolo, `NAC3`,
então "esta página é conforme NAC-3" não podia ser distinguido de "esta
página implementa NAC3", e um agente a quem se pedia informar um nível
não tinha nenhuma string sem ambiguidade para informar.

<!-- u 4da6a2838062 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
Os nomes antigos seguem legíveis como apelidos históricos:
`api/latest/levels.json` publica cada um como `legacy_display_name` ao
lado do nível a que pertencia, para que um documento escrito antes da
2.5.0 ainda possa ser mapeado para um nível. Eles NÃO são normativos.
Texto novo, saída de validador e afirmações de conformidade usam o
número do nível ou o identificador publicado.

<!-- u 25cf5f341851 | 62 62 9. Versioning | heading | heading -->
## 9. Versionamento

<!-- u f434370102cd | 62 62 9. Versioning | prose | prose -->
O NAC3 segue o semver:

<!-- u 21961e924493 | 62 62 9. Versioning | prose | prose -->
- Salto **maior**: mudança incompatível na API pública ou nos formatos
  de fio. Quem adota edita código.
- Salto **menor**: funcionalidades novas, compatíveis com o anterior. O
  código antigo continua funcionando.
- Salto de **correção**: correções de defeito, mudanças só de
  documentação.

<!-- u 354961fe88c7 | 62 62 9. Versioning | prose | prose -->
Política de obsolescência: uma funcionalidade marcada `@deprecated` na
versão `X.Y.0` não é removida antes de `(X+1).0.0`. As notas de cada
versão documentam toda remoção explicitamente.

<!-- u 6040a078d2c9 | 62 62 9. Versioning | prose | prose -->
A versão do pacote NPM espelha a versão da especificação:
`@nac3/runtime@X.Y.Z` implementa o NAC3 vX.Y, com Z revisões de
correção em cima. O exemplo está escrito com marcadores de propósito:
uma versão concreta nesta frase fica velha na versão seguinte, e este
documento carregava `2.1.3` muito depois de o pacote ter avançado.

<!-- u db4793e191d0 | 63 63 9.1 Prereleases and dist-tags | heading | heading -->
### 9.1 Pré-versões e dist-tags

<!-- u c525c183f446 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
Uma versão com cauda de pré-versão (`-alpha.N`, `-beta.N`, `-rc.N`)
**não** é uma versão publicada desta especificação. Ela existe para que
uma mudança possa ser exercitada antes de ser prometida.

<!-- u 06f01c7dd1c2 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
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

<!-- u 5ff3ab15b820 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
A versão autoritativa do runtime de referência é a constante
`NAC.version` em `js/nac.js`, e ela é publicada como dado:
`api/latest.json` carrega um ponteiro `stable` e um `prerelease`
separados (qualquer um dos dois pode ser `null`), e todo artefato
publicado carrega o seu próprio campo `channel`. Um consumidor que
exige um contrato estável lê um campo e recusa, sem nenhuma string de
versão para parsear e nenhuma tag em que confiar.

<!-- u 5f55983494b3 | 64 64 10. Validators | heading | heading -->
## 10. Validadores

<!-- u 2f3408ca1b03 | 65 65 10.1 Runtime: `NAC.validate_global()` | heading | heading -->
### 10.1 Runtime: `NAC.validate_global()`

<!-- u ace4de89e478 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
Percorre o DOM vivo + os manifestos registrados e devolve um **objeto
de grupos nomeados**: um grupo por condição, cada um um array de
achados. Desde a 2.5.0 cada achado de cada grupo carrega `code` e
`severity`, então uma integração de CI pode travar por um código sem
parsear uma mensagem:

<!-- u b70bb1413747 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
Os códigos, sua severidade e o que fazer com cada um são
publicados como dado em `api/latest/findings.json`, sob
`global_buckets`. Os códigos de constatação são estáveis entre
releases de correção; códigos novos só em saltos menores, e um código
nunca é reutilizado para outra condição (seção 12, promessa 4). Os
quatro últimos chegaram na 2.7.0 e só são reportados quando se pede
ao validador que sonde.

<!-- u 192d0942f2ba | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`gated` não é um balde de constatações.** Um elemento que declara o
que o abre está cumprindo o contrato, não o quebrando, então `gated`
fica fora de `ok`, de `has_errors` e do limiar de "zero
constatações" do nível de conformidade 3 (seção 8). É reportado
porque um agente que lê um relatório de validação é justamente quem
precisa saber que um id que ele vê exige que antes se abra um painel.

<!-- u ffa48b4fd1d1 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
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

<!-- u ab93934bfc7f | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**As versões anteriores à 2.5.0 não prendiam nenhum código a estes
grupos**, e esta seção descrevia um array plano de achados que o
runtime de referência nunca devolveu (auditoria N-14, N-34).

<!-- u 656369a32729 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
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

<!-- u 8cb460800177 | 66 66 10.2 CLI: `npx nac3 validate <target>` | heading | heading -->
### 10.2 CLI: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
Envolve o `validate_global` mais um lint estático de coerência entre
HTML e manifesto. Códigos de saída:

<!-- u 54affecdb5b9 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
- `0` -- nenhum achado de severidade >= ao limiar configurado.
- `1` -- há achados.
- `2` -- o próprio alvo não pôde ser carregado.

<!-- u 62c5dfe68407 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
Útil em CI: `npx nac3 validate ./dist/index.html --severity=error`. O
pacote expõe a CLI sob dois nomes de binário, `nac3` e `nac`; use o que
não colidir com outra ferramenta no seu PATH.

<!-- u 01fa36c8d26c | 67 67 11. The system around NAC3 | heading | heading -->
## 11. O sistema em torno do NAC3

<!-- u 7ad464281bfd | 67 67 11. The system around NAC3 | prose | prose -->
O NAC3 é uma camada de contrato. Para transformar uma página conforme
ao NAC3 num aplicativo conduzido por voz, você também precisa de:

<!-- u 10116f319016 | 67 67 11. The system around NAC3 | prose | prose -->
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

<!-- u 400f6554acb4 | 67 67 11. The system around NAC3 | prose | prose -->
O NAC3 padroniza apenas a forma de entrada e saída do passo 2 (o
retrato do `NAC.describe()` + a forma das ações). Os passos 1, 3 e 4
ficam fora da especificação; cada um compõe o que quiser.

<!-- u 8fdddb8efd47 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | heading -->
### 11.1 Um assistente sem tela se roteia pelo intermediário (v2.7)

<!-- u a1d3dbe29a30 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
Quem liga sem tela -- um IVR web, um assistente embutido num
dispositivo, um intérprete de voz sem nenhuma página aberta -- usa as
mesmas quatro peças. Mudam exatamente duas coisas, e nenhuma delas é um
primitivo novo:

<!-- u 53c30ad543d7 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
1. **A entrada do passo 2 é o MANIFESTO.** Não há página a
   fotografar, então a instantânea de capacidades é
   `NAC.describePlugin(slug)` mais o estado declarado lido com
   `NAC.read` -- não `NAC.describe()`. As etiquetas, as dicas, os
   parâmetros e as unidades de 15.11 são o que torna essa instantânea
   falável, e é por isso que existem.
2. **O despachante usa `NAC.call` / `read` / `subscribe`** onde uma
   página teria usado `click` / `fill` / `tab`. Muda o verbo; o
   contrato não.

<!-- u 039f62950e37 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
A SAÍDA do passo 2 não muda: a mesma forma de intenção estruturada. Os
passos 1 e 4 -- o reconhecedor e o sintetizador -- continuam fora desta
especificação, e esta seção não os traz para dentro.

<!-- u 2c54f0c053b4 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
A aplicação do outro lado tem de estar no perfil sem tela (seção 19)
para que a chamada seja auditável: sem documento e sem canal de eventos
não há ninguém para receber a linha de procedência, e 19.4 recusa em
vez de agir sem testemunha.

<!-- u 6e0906f8770c | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
Referência: `demos/v27-headless-voice/voice-broker.mjs`, cujo cabeçalho
diz qual das quatro peças um desdobramento substitui e qual ele
conserva. A decisão do dono D-26 (2026-11-25) escreveu esta porta; ela
existia antes, sem documentação.

<!-- u 9bd0d10006ac | 69 69 12. Stability guarantees | heading | heading -->
## 12. Garantias de estabilidade

<!-- u d448e3d3251d | 69 69 12. Stability guarantees | prose | prose -->
O que esta especificação promete:

<!-- u 299877632664 | 69 69 12. Stability guarantees | prose | prose -->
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

<!-- u 7401ca7e951e | 69 69 12. Stability guarantees | prose | prose -->
O que esta especificação NÃO promete:

<!-- u 0f44826d96f1 | 69 69 12. Stability guarantees | prose | prose -->
1. A redação exata das mensagens de erro (são strings do catálogo de
   i18n; as localizações podem mudar).
2. A estratégia de DOM para encontrar elementos (`querySelector` hoje;
   mais adiante pode virar um índice mais rápido).
3. O arranjo interno do cache de manifestos. Trate os manifestos como
   de escrita apenas do lado do host, e de leitura apenas do lado do
   agente.

<!-- u a6934dd2b815 | 70 70 13. Open questions | heading | heading -->
## 13. Perguntas abertas

<!-- u f9ce60b69c5c | 70 70 13. Open questions | prose | prose -->
Elas são registradas **aqui**, nesta seção. Uma revisão anterior
intitulava isto "Perguntas abertas (registradas separadamente)" e nunca
dizia onde ficava esse "separadamente"; não havia nenhum outro
registro. Uma pergunta que chega a uma decisão sai da tabela abaixo e
entra na seção que ela afeta. Uma pergunta que se torna uma proposta
concreta recebe um RFC, e esses estão indexados em
[`rfcs/README.md`](rfcs/README.md), com o processo em
[`CONTRIBUTING.md`](CONTRIBUTING.md).

<!-- u dcb4765e57ff | 70 70 13. Open questions | prose | prose -->
Cada linha carrega a versão em que foi avaliada por último, para que
quem lê consiga distinguir uma pergunta viva de uma abandonada.
**Nenhuma linha carrega uma versão-alvo**: uma promessa com data que
passa da data é pior do que uma sem data, que é o erro que a seção 5
cometia a respeito do `payload_schema`.

<!-- u 7ba7f85b6358 | 70 70 13. Open questions | prose | prose -->
| Pergunta | Estado | Última avaliação | Como está |
|----------|-------|---------------|-----------------|
| O `data-nac-role="navigation"` deveria resolver alguma vez para uma aba? | **DECIDIDO: não** | v2.5 | Decidido na 2.2.0 e exigido desde então: um id com prefixo `tab.` e papel `navigation` levanta `tab_id_manifest_role_drift`, e com `STRICT_VALIDATION` (padrão `true` desde a 2.3.0) o `NAC.register` lança. O `tab_by_label` resolve abas apenas a partir de `m.tabs[]` e `elements[role=='tab']`. `navigation` é uma região de referência, nunca um painel alternável. Veja as seções 1 e 10. |
| O `NAC.click()` deveria aceitar ids relativos (por exemplo `'./save'`)? | **ABERTA, não implementada** | v2.5 | O resolvedor casa `data-nac-id` de forma exata e delimita por plugin: o ativo, ou o de `opts.plugin`. Essa delimitação já cobre o caso que a pergunta pedia (`NAC.click('save', {plugin:'invoice'})`), então a pressão por uma sintaxe relativa é baixa e nada está em andamento. Decidi-la significaria acrescentar uma gramática de caminhos à seção 2, onde os ids são declarados opacos para o runtime. |
| Os manifestos deveriam suportar herança / extensão entre plugins (um manifesto base estendido por um inquilino)? | **ABERTA, candidata para a próxima maior** | v2.5 | Não implementada. **Não confundir com a seção 15**, o "contrato de extensão de plugin": aquilo foi publicado na v2.5 e é um mecanismo de roteamento para o backend (`registerPlugin` / `call` / `read` / `subscribe`), não herança de manifestos. A pergunta aqui é sobre um manifesto derivar de outro, o que toca as regras de unicidade de id da seção 2 e é por isso que fica reservada para uma maior. |
| A exigência de `payload_schema` deveria ser formalizada e ativada? | **DECIDIDO: não -- fica informativo** | v2.7.0 | Decidido na 2.7.0 (D-15), depois de três releases aberta e sem data. Três razões, por peso. (1) Um agente não consegue distinguir um host que valida de um que não valida, então um esquema que ALGUNS runtimes exigem é pior do que um que nenhum exige: o agente tem que validar antes de enviar nos dois casos, que é o que a seção 5 já lhe diz. (2) Ativar a exigência tornaria candidato à rejeição, na atualização, cada manifest que já está em campo: o campo foi aceito e nunca verificado desde a 2.3, então o esquema de ninguém precisou estar certo. (3) A gramática é um subconjunto com forma de JSON-Schema justamente para que um runtime não precise trazer um validador; formalizá-la desfaz isso. Um host que quer validar a carga faz isso no seu ouvinte de `nac:action:requested`, onde além disso tem o contexto da aplicação que o esquema não tem. |
| Os achados do `validate_global()` deveriam carregar um código do catálogo publicado? | **DECIDIDO: sim, publicado na 2.5.0** | v2.5 | Cada item de cada grupo carrega `code` + `severity`, então a promessa 4 da seção 12 agora cobre um conjunto real em vez de um vazio. Os cinco códigos são publicados sob `global_buckets` em `api/latest/findings.json`, e o gerador os LÊ de um caso de teste que provoca cada grupo, em vez de escrevê-los à mão: a versão anterior escrevia `code: null` para um grupo que carregava código desde a 2.5.0 e publicava as duas afirmações no mesmo arquivo. Construir esse caso de teste é também o que encontrou a auditoria N-33: o validador não conseguia ver um manifesto escrito na forma canônica. Veja 10.1. |

<!-- u 1ba12333695c | 71 71 13.5 Governance | heading | heading -->
## 13.5 Governança

<!-- u 091136995f4a | 71 71 13.5 Governance | prose | prose -->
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

<!-- u fd9fc738b52c | 71 71 13.5 Governance | prose | prose -->
Para quem adota: o licenciamento uniforme sob Apache-2.0 garante que a
especificação e o runtime sobrevivam a qualquer mudança na situação
societária da Yujin. Você pode bifurcar qualquer um dos dois, rodar
qualquer um dos dois e publicar qualquer um dos dois, hoje e depois que
não estivermos mais aqui. Este documento registra o compromisso para
que o caminho até essa sobrevivência seja explícito, não implícito.

<!-- u 4d62e1227df1 | 72 72 14. Reference implementation | heading | heading -->
## 14. Implementação de referência

<!-- u 52d4fad55b7e | 72 72 14. Reference implementation | prose | prose -->
A implementação canônica é o runtime de referência distribuído como o
pacote NPM `@nac3/runtime`. A fonte normativa da versão é a própria
constante `NAC.version` do runtime, publicada como dado em
`api/latest.json` (veja a seção 9.1). Esta seção deliberadamente não
repete um número de versão: ela carregava `2.5.0-alpha.5` quando o
pacote já havia se movido, o que é a mesma classe de defeito dos
exemplos velhos removidos das seções 5 e 9. Ela publica:

<!-- u 65f8174ff33b | 72 72 14. Reference implementation | prose | prose -->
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

<!-- u 3267a25cd9bb | 72 72 14. Reference implementation | prose | prose -->
O pacote também expõe uma CLI sob os nomes de binário `nac3` e `nac`
(`dist/cli.js`, seção 10.2).

<!-- u ada8333c036b | 72 72 14. Reference implementation | prose | prose -->
Outras implementações são bem-vindas (Python para executores de
automação nativos, Rust para agentes embarcados, etc). A autoridade é a
especificação, não o código JS.

<!-- u 7f5696ea67d1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | heading | heading -->
## 15. Contrato de extensão de plugin -- superfícies de canvas + API (v2.5, estendido na v2.6 e na v2.7)

<!-- u 7d116da9b14a | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
As seções 1-14 supõem que a superfície relevante para o agente é o
**DOM**. Todo elemento endereçável tem um atributo `data-nac-id`, todo
verbo dispara por `el.click()`, toda leitura de estado vem de
`el.getAttribute(...)`. Isso funciona para aplicativos cuja moldura E
conteúdo vivem em nós do DOM.

<!-- u 0551bce3d392 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
Não funciona para aplicativos em que parte da superfície é **canvas**
(LibreOffice / Collabora Online, Figma, Excalidraw, Miro, qualquer
editor WebGL próprio). A moldura pode continuar sendo DOM (barras de
ferramentas, diálogos), mas os comandos muitas vezes precisam fluir
pela própria API pública do aplicativo (postMessage, SDK de plugins,
ponte de script), e o estado pode não ser legível pelo DOM de forma
alguma.

<!-- u 72264fb0f469 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
A v2.5 acrescenta um conjunto pequeno de primitivas que permitem a um
plugin do NAC3 declarar o seu próprio contrato de roteamento para essas
superfícies. O runtime permanece agnóstico de qualquer aplicativo
específico: ele aprende a falar com um apenas lendo o manifesto do
plugin.

<!-- u a0c38306ba57 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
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

<!-- u eb9b5da3f8a1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
A v2.7 também não acrescenta nenhuma primitiva, nem nenhum campo de
manifesto. O que acrescenta é 15.12: QUAL superfície entra por qual das
três portas, e por quê -- para que um adotante que chega com uma grade
virtualizada, um mapa, um reprodutor, um PDF embutido ou uma cena 3D
encontre o seu próprio caso nomeado em vez de o inferir do silêncio.
Nada do que um manifesto v2.5 ou v2.6 faz muda.

<!-- u 6d9a90384f28 | 74 74 15.1 Why a new primitive set | heading | heading -->
### 15.1 Por que um conjunto novo de primitivas

<!-- u a7e9cf90c978 | 74 74 15.1 Why a new primitive set | prose | prose -->
O `NAC.click(id)` que só conhece DOM não consegue:

<!-- u 38b34f7795c3 | 74 74 15.1 Why a new primitive set | prose | prose -->
- Mandar um postMessage `Send_UNO_Command` para um iframe do Collabora
  em sandbox.
- Chamar `figma.currentPage.selection = [...]` dentro do sandbox de
  plugins do Figma.
- Invocar `excalidrawAPI.setElements(...)` numa ref do React.
- Ler se o Negrito está ativo na seleção atual do Collabora (a barra de
  ferramentas reflete isso; o canvas esconde).

<!-- u 7495e48dfe8c | 74 74 15.1 Why a new primitive set | prose | prose -->
A correção **não** é estender o `NAC.click` com heurísticas de detecção
de backend. A correção é acrescentar um verbo explícito e agnóstico que
tome um slug de plugin e um caminho de verbo, e que deixe o manifesto
do plugin declarar como esse verbo é roteado.

<!-- u d450f22a1934 | 75 75 15.2 The primitives | heading | heading -->
### 15.2 As primitivas

<!-- u 2eeaa810cab5 | 75 75 15.2 The primitives | prose | prose -->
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

<!-- u 7772ddc10dc0 | 75 75 15.2 The primitives | prose | prose -->
- `plugins()` devolve um descritor para cada plugin v2.5 registrado,
  ordenados por slug; `describePlugin(slug)` devolve um. As duas são de
  somente leitura: o descritor é uma CÓPIA, de modo que quem chama não
  consegue alcançar o registro vivo através dele (sec. 15.10).
- `registerApiHandle(name, obj)` publica um objeto de API sob um nome
  que um manifesto pode referenciar com `handle`. O objeto em si nunca
  entra no manifesto -- os manifestos continuam sendo JSON puro.

<!-- u 067147ad40b2 | 75 75 15.2 The primitives | prose -->
- `profile(slug)` responde se um plugin registrado precisa de um
  documento, MEDIDO a partir das suas ligações e não do que ele
  declarou (sec 19.1). `setEventSink(fn)` instala o único canal que
  não é o DOM, de modo que a família `nac:plugin:*` sobrevive onde não
  há documento; `provenanceStatus()` informa quais canais estão vivos
  e conta cada linha que não chegou a nenhum (sec 19.4). As quatro são
  SÍNCRONAS: leem ou escrevem estado local e não alcançam superfície
  alguma.

<!-- u 17248fa09724 | 75 75 15.2 The primitives | prose | prose -->
`call`, `read` e `subscribe` chegam a uma superfície e por isso são
assíncronas (devolvem uma Promise). `unsubscribe`, `plugins`,
`describePlugin` e o registro de handles só tocam estado local e são
síncronas; `unsubscribe` também é idempotente.

<!-- u 3a61a03890f1 | 76 76 15.3 Plugin manifest shape | heading | heading -->
### 15.3 Forma do manifesto de plugin

<!-- u 5420f520d0d4 | 76 76 15.3 Plugin manifest shape | prose | prose -->
Os manifestos são JSON puro (sem callbacks de JS). Forge, Sumi e
qualquer ferramenta futura os geram como dado; o runtime interpreta os
nomes de backend a partir de um vocabulário fixo.

<!-- u c81d6471a0ab | 76 76 15.3 Plugin manifest shape | prose | prose -->
Verbos e eventos têm **exatamente uma** ligação. O estado tem um
**array ordenado** de ligações: o runtime percorre a cadeia em ordem e
devolve a primeira fonte que resolveu com sucesso.

<!-- u 1d9c40764bd2 | 76 76 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) também é opcional, e declará-lo é a ÚNICA forma de
entrar no perfil da seção 19 -- nunca é inferido. Quando é declarado,
cada ligação é verificada contra o perfil no momento do registro
(19.1); quando está ausente, o manifesto se comporta exatamente como se
comportava em 2.5 e 2.6.

<!-- u 7144328b4a20 | 76 76 15.3 Plugin manifest shape | prose | prose -->
Todo campo marcado como `v2.6` é OPCIONAL: um manifesto escrito contra
a v2.5 continua válido sem mudanças. O que não é opcional é estar bem
formado QUANDO declarado -- uma `label` que não é uma cadeia, ou uma
entrada de `params` de um tipo fora do vocabulário acima, é rejeitada
no momento do registro com `invalid` (sec. 15.11).

<!-- u 673180462720 | 77 77 15.4 Backend vocabulary | heading | heading -->
### 15.4 Vocabulário de backends

<!-- u 0adb57d301bd | 77 77 15.4 Backend vocabulary | prose | prose -->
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

<!-- u c1e508051c97 | 77 77 15.4 Backend vocabulary | prose | prose -->
Cada backend DEVE ser implementado pelo runtime como um despachante
autocontido (`dispatch(binding, args, context) -> Promise<value>`).
Acrescentar um tipo de backend novo à especificação exige saltar a
versão da especificação; runtimes que ignoram backends desconhecidos
DEVEM recusar manifestos que os declaram (sem pulo silencioso).
`emitter-listen` é a razão pela qual este documento é 2.6 e não 2.5.3.

<!-- u 2e84755a3d23 | 77 77 15.4 Backend vocabulary | prose | prose -->
**Regra de falha fechada para um observador que não tem nada a observar (v2.6).**
`synthetic-mutation` resolve cada caminho de estado observado para o
elemento do DOM que o seu binding primário `dom-mirror` seleciona.
Quando um seletor não casa com nenhum elemento, `subscribe` DEVE
rejeitar com `backend_target_missing`, nomeando os caminhos de estado e
os seletores que não resolveram. NÃO DEVE devolver um handle: uma
inscrição que não observa nada se resolve com sucesso e depois nunca
dispara, que é exatamente o dano silencioso que este protocolo existe
para eliminar -- e até a 2.5.2 era isso que o runtime de referência
fazia.

<!-- u dd34fa1bbdf2 | 77 77 15.4 Backend vocabulary | prose | prose -->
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

<!-- u 269f89fd3507 | 78 78 15.5 Extractor mini-DSL | heading | heading -->
### 15.5 Mini-DSL de extração

<!-- u d4919abaffe4 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
Os backends de estado e o backend de evento `postmessage-listen` muitas
vezes precisam tirar um campo de um objeto maior. O runtime traz um DSL
declarativo minúsculo para que os manifestos continuem sendo só JSON:

<!-- u edfb3ecdcba7 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
| Sintaxe | Significado | Exemplo de entrada -> saída |
|--------|---------|-------------------------|
| `field.path.to.value` | Percurso de um caminho pontilhado. | `{a:{b:1}}` com `a.b` -> `1` |
| `attribute:NAME` | Só DOM: ler `el.getAttribute(NAME)`. | `<i data-x="hi">` com `attribute:data-x` -> `'hi'` |
| `text` | Só DOM: ler `el.textContent`. | `<span>hi</span>` com `text` -> `'hi'` |
| `classList.contains:CLASS` | Só DOM: `el.classList.contains(CLASS)` -> booleano. | `<button class="active">` com `classList.contains:active` -> `true` |
| `value` | Só DOM: ler `el.value`. | `<input value="x">` com `value` -> `'x'` |
| `present` | Só DOM: devolve `true` se o seletor resolveu um elemento, e `false` caso contrário. | o seletor casou -> `true` |

<!-- u c21d2cceb93f | 78 78 15.5 Extractor mini-DSL | prose | prose -->
Na v2.5 não há suporte a composição; um extrator é exatamente uma das
linhas acima. Um manifesto que precise de transformação complexa
declara um `script-bridge` em vez disso.

<!-- u 8eaa22faba63 | 79 79 15.6 Fallback chain semantics for `state` | heading | heading -->
### 15.6 Semântica da cadeia de alternativas de `state`

<!-- u c1e30df97123 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
`state[path]` é um array de ligações. `NAC.read(plugin, path)` percorre
o array em ordem. Para cada ligação:

<!-- u 9b9d10966d70 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
1. O runtime invoca o despachante do backend.
2. Se o despachante resolve com um valor (incluindo `false`, `0` e
   string vazia, mas NÃO `undefined`), o `read` devolve esse valor.
3. Se o despachante rejeita, ou resolve com `undefined`, o runtime
   avança para a ligação seguinte do array.
4. Se nenhuma ligação produziu um valor, o `read` rejeita com
   `NacError('state_unreadable', ...)`, cujo `err.attempts: [...]`
   carrega uma entrada por backend tentado, com `{backend, reason}`.

<!-- u 68f0476ca245 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
Fundamento: a cadeia codifica a ordem de preferência de quem escreveu o
manifesto. A fonte mais rápida, mais barata e mais fresca é declarada
primeiro; as alternativas degradam com elegância. O runtime nunca
escolhe silenciosamente uma fonte pior primeiro.

<!-- u ffedb5b06a01 | 80 80 15.7 Provenance for synthetic actions | heading | heading -->
### 15.7 Procedência das ações sintéticas

<!-- u bc6190f2e478 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
Cada despacho de `NAC.call` emite um evento `nac:plugin:invoked` em
`document` depois de o backend devolver. A carga do detalhe:

<!-- u b527bd4cadd8 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
A mesma forma vale para `nac:plugin:read` (depois de um `read`) e para
`nac:plugin:event` (a reemissão de um evento sintetizado). `source`
vale `'agent'` por padrão; hosts que envolvem o runtime numa interface
de usuário PODEM trocá-lo pelo mecanismo que já existe,
`NAC.set_source(...)` (seção 7).

<!-- u 07f550e23dcf | 81 81 15.8 Worked example -- Collabora Writer | heading | heading -->
### 15.8 Exemplo trabalhado -- Collabora Writer

<!-- u cae1093b9441 | 81 81 15.8 Worked example -- Collabora Writer | prose | prose -->
O agente chama `NAC.call('collabora.writer', 'uno.Bold')`; o runtime
roteia pelo backend `postmessage` e posta `Send_UNO_Command` no
iframe. Para confirmar que o efeito ocorreu (veja a seção 17), o agente
chama `await NAC.read('collabora.writer', 'selection.isBold')`; o
runtime tenta primeiro o espelho da barra de ferramentas (rápido, de
graça) e recorre à ponte de scripts Python se o espelho não estiver
disponível. O agente nunca sabe nem se importa com qual fonte
respondeu.

<!-- u 35fc88c5f8c4 | 82 82 15.9 Errors | heading | heading -->
### 15.9 Erros

<!-- u 5eda63397d51 | 82 82 15.9 Errors | prose | prose -->
`NAC.call` / `read` / `subscribe` rejeitam com um `NacError` cujo
`code` é um destes:

<!-- u 4e985b2669c3 | 82 82 15.9 Errors | prose -->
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

<!-- u 70f6361618ed | 82 82 15.9 Errors | prose -->
**O espaço de códigos de plugin (v2.6).** Os doze códigos acima são todo
o vocabulário do contrato, e são deliberadamente sobre o ROTEAMENTO:
dizem que o protocolo não conseguiu chegar, nunca por que a aplicação
disse não. Um plugin que precisa de um código próprio --
`row_not_materialized` como algo distinguível de "essa linha não
existe", um documento bloqueado, uma exportação ainda renderizando --
o levanta sob o prefixo reservado `plugin.`:

<!-- u e55e6c0fb293 | 82 82 15.9 Errors | prose -->
`NAC.call` e `NAC.subscribe` expõem esse código tal e qual em
`err.code`. Um código que NÃO é nenhum dos doze NEM está sob o prefixo
`plugin.` é recusado como `invalid`, com a cadeia recusada preservada
em `err.offending_code`: um código não declarado que viajou assim mesmo
é justamente como um vocabulário deixa de ser um vocabulário. O prefixo
é reservado -- os códigos do contrato nunca vão tomá-lo, de modo
que um código de plugin nunca pode colidir com um futuro.

<!-- u 15fbbc821ab2 | 83 83 15.10 Discovery of the registry (v2.6) | heading | heading -->
### 15.10 Descoberta do registro (v2.6)

<!-- u a097aa2c62cf | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
As seções 15.2 a 15.9 exigem todas que quem chama já conheça o slug e o
caminho. Até a 2.5.2 essa era a ÚNICA porta: o registro podia ser lido
por exatamente três funções (`call`, `read`, `subscribe`), de modo que
um agente que não tinha registrado o plugin ele mesmo não conseguia
saber que ele existe. Lia o manifesto do DOM (seção 5), encontrava o
chrome, e a superfície de canvas era invisível. Para uma superfície que
não declara DOM nenhum -- um plugin só de voz -- não havia
absolutamente nada a encontrar.

<!-- u 09e09762d2d1 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
Regras:

<!-- u 63aa5ffa5e9c | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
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

<!-- u b5e736795954 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
A descoberta é deliberadamente uma leitura do que o manifesto DECLARA,
não uma sondagem da superfície. Ela diz a um agente o que existe e como
nomeá-lo; se a superfície responde hoje é para isso que existem `call`
e `read`.

<!-- u b84b352e07b2 | 84 84 15.11 Self-description (v2.6) | heading | heading -->
### 15.11 Autodescrição (v2.6)

<!-- u 0a930197c2e8 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
A metade DOM deste protocolo carrega um nome humano e uma lista de
campos tipada desde a v1 (`data-nac-label`, `data-nac-hint`,
`fields[]` com um tipo, seção 6). A metade de plugin não carregava
nenhum: um manifesto declarava ONDE um verbo roteia e nada sobre como
ele se chama nem o que recebe. Numa superfície contínua o acionável É o
argumento -- uma coordenada e um zoom, um instante numa linha do tempo,
uma página e um campo de formulário, uma pose em três dimensões -- e
nada declarava a sua forma, a sua unidade nem o seu intervalo. Um
executor de voz não conseguia sequer nomear o verbo em voz alta.

<!-- u 522e41246c77 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
`label`, `hint`, `params` (verbos), `label` / `hint` / `unit` (estado e
eventos) fecham isso. Todos opcionais; todos lidos de volta por 15.10.

<!-- u 2f2e60b59631 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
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

<!-- u a52fa1c39c18 | 85 85 15.12 Which surface enters by which door (v2.7) | heading | heading -->
### 15.12 Que superfície entra por que porta (v2.7)

<!-- u 58d2df275836 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
As seções 15.1 a 15.11 dizem COMO um plugin alcança uma superfície.
Nunca disseram QUAIS superfícies se espera que um adotante traga, por
isso um avaliador que chegava com uma grade virtualizada, um mapa, um
reprodutor de vídeo, um PDF embutido ou uma cena WebXR não encontrava o
seu caso em nenhuma das duas listas -- nem no que o protocolo cobre,
nem no que ele declara fora de alcance -- e tinha de adivinhar.
Adivinhar a favor do protocolo é a direção cara: descobre-se depois da
migração, não antes.

<!-- u 89fb80dcb7f5 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
Esta seção é a resposta, superfície por superfície. Não acrescenta
nenhuma primitiva, nenhum backend e nenhum campo de manifesto: um
manifesto escrito contra a v2.5 ou a v2.6 não precisa de mudanças. O
que acrescenta é uma porta para cada superfície, e a razão.

<!-- u bc236975a142 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
Há três portas e apenas três:

<!-- u aa7f88b00c42 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
- **DOM** (seções 1-14). O que é acionável é um nó; o nome resolve-se
  consultando o documento.
- **Este contrato de extensão** (seção 15). O que é acionável não é um
  nó, ou a ação não é um clique. Um plugin declara o roteamento e o
  runtime mantém-se agnóstico da aplicação.
- **Fora de alcance**, declarado. A superfície fica nomeada como um
  limite publicado e o protocolo recusa em vez de se degradar. Um
  limite declarado é uma virtude de um protocolo cuja afirmação inteira
  é que ele não causa dano em silêncio.

<!-- u 9ed5cfbcc3dc | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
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

<!-- u 8870dba27490 | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
A última linha é a que esta tabela não pôde preencher quando foi
publicada, e a razão pela qual levou a sua própria decisão está em
15.12.7: nunca foi uma pergunta de roteamento.

<!-- u 1b08735f2960 | 86 86 15.12.1 Virtualised collections | heading | heading -->
#### 15.12.1 Coleções virtualizadas

<!-- u 89a7be5cbf1b | 86 86 15.12.1 Virtualised collections | prose | prose -->
A superfície mais comum no software de negócio, e a que faz este
protocolo parecer-se mais com o seu próprio inimigo: as primeiras vinte
linhas respondem, a linha 4000 não, porque o virtualizador nunca a
montou. Um nome que funciona até o utilizador rolar é exatamente o dano
silencioso que o NAC3 existe para eliminar.

<!-- u 381211d999de | 86 86 15.12.1 Virtualised collections | prose | prose -->
O roteamento não é a parte difícil -- um virtualizador tem uma API e
`sdk-call` alcança-a. A parte difícil é que numa coleção virtualizada A
IDENTIDADE SOBREVIVE AO NÓ, enquanto a seção 7 resolve os nomes
consultando o documento. As regras:

<!-- u a108628cc0c1 | 86 86 15.12.1 Virtualised collections | prose | prose -->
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

<!-- u e76018f0da87 | 86 86 15.12.1 Virtualised collections | prose | prose -->
Plugin de referência e recibo: `demos/v27-virtual-grid/`, 10,000 linhas
sobre um virtualizador escrito à mão, conduzido por
`scripts/run-demo-v27-virtual-grid.mjs`.

<!-- u df82cffa9cd1 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | heading | heading -->
#### 15.12.2 As posições, os instantes e as áreas são argumentos, não nomes

<!-- u e7815238fc61 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
Três superfícies da tabela -- os mapas, as linhas de tempo dos
reprodutores e as cenas 3D -- partilham um problema que nada tem a ver
com a forma de as alcançar: o que o utilizador quer acionar é UM PONTO
NUM ESPAÇO CONTÍNUO. "Centra em Berlim." "Vai ao minuto quatro."
"Seleciona tudo o que esteja dentro deste raio." Um nome não pode dizer
isso, e esses pontos são infinitos, por isso nenhum registo de nomes os
pode enumerar.

<!-- u 5d0b538d5da4 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
O NAC3 NÃO acrescenta um esquema de endereçamento contínuo. Isso é uma
decisão, não uma omissão. O vocabulário é o que 15.11 já publica:

<!-- u 6728245d35db | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
- O ELEMENTO é nomeado: o mapa, o reprodutor, a cena. Um id.
- A POSIÇÃO é um ARGUMENTO de um verbo declarado -- tipado, com a sua
  unidade e o seu intervalo em `params` (15.11). `view.set` toma graus;
  `media.seek` toma segundos; um raio toma metros.
- Um agente compõe a chamada a partir dessa declaração e nunca tem de
  adivinhar a unidade, que é toda a razão por que `unit` existe.

<!-- u e5aba4edecf5 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
**Confirmar um efeito sobre um valor que se move.** As seções 6 e 18
confirmam uma ação observando uma mudança discreta. Um valor contínuo
derrota isso: quando uma leitura volta, o valor já se moveu, por isso a
igualdade sobre um valor amostrado não é uma confirmação -- é uma
corrida que o protocolo perderia a sessenta quadros por segundo. O
contrato:

<!-- u 717a747f285a | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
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

<!-- u 3317dea36491 | 88 88 15.12.3 Map canvases | heading | heading -->
#### 15.12.3 Telas de mapa

<!-- u f38573b32e79 | 88 88 15.12.3 Map canvases | prose | prose -->
Um mapa real é MISTO, e o limite publicado de canvas lê-se como se não
o fosse. Os controlos -- os botões de zoom, o seletor de camadas, a
caixa de procura -- são DOM comum e estão cobertos pelas seções 1-14. Os
mosaicos são sempre imagens. Os marcadores são DOM no Leaflet e píxeis
no Mapbox GL ou no deck.gl. Por isso "um mapa é canvas, logo está
excluído" está errado nas duas direções, e um adotante do Leaflet que
leu o limite e concluiu que o seu mapa estava inteiramente coberto
também tinha a resposta errada.

<!-- u 7aefc4f180fe | 88 88 15.12.3 Map canvases | prose | prose -->
A porta: os controlos por DOM, tudo o resto por este contrato. A vista
fixa-se com um verbo cujos `params` declaram graus e um nível de zoom
(15.11), lê-se de volta por um caminho de estado, e confirma-se com o
`moveend` próprio da biblioteca (15.12.2 regra 1). Os píxeis nunca são
lidos, e um marcador pintado dentro de uma tela só é alcançável se a
biblioteca o puder nomear na sua própria API -- o que é uma declaração
que cabe ao plugin, não uma promessa que este protocolo faça por ele.

<!-- u 251be4a9c6e3 | 88 88 15.12.3 Map canvases | prose | prose -->
Plugin de referência e recibo: `demos/v26-leaflet-plugin/` contra o
Leaflet 1.9.4, conduzido por
`scripts/run-demo-v26-leaflet-plugin.mjs` -- uma biblioteca que este
projeto não controla e não pode ajustar se o contrato não lhe assentar.

<!-- u 40540a64315a | 89 89 15.12.4 Media players | heading | heading -->
#### 15.12.4 Reprodutores de media

<!-- u f717ea5d46ff | 89 89 15.12.4 Media players | prose | prose -->
O que é acionável num reprodutor é metade botões e metade um INSTANTE.
Os botões são DOM quando o reprodutor desenha os seus; o instante é
15.12.2. Dois casos, e a linha entre eles não está onde um adotante a
espera:

<!-- u 170d72d15e50 | 89 89 15.12.4 Media players | prose | prose -->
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

<!-- u 7116480ea294 | 89 89 15.12.4 Media players | prose | prose -->
Os verbos declaram as suas unidades: um salto toma segundos, uma
velocidade toma um multiplicador, uma faixa de legendas toma uma
etiqueta de idioma BCP 47. A confirmação usa os eventos próprios do
elemento -- `seeked`, `ratechange`, `cuechange` -- conforme 15.12.2
regra 1; um reprodutor que não emite nenhum cai na regra 2.

<!-- u 2965b9078c8a | 89 89 15.12.4 Media players | prose | prose -->
Plugin de referência e recibo: `demos/v27-media-player/`, conduzido por
`scripts/run-demo-v27-media-player.mjs`.

<!-- u 34d6c2201305 | 90 90 15.12.5 Embedded PDF | heading | heading -->
#### 15.12.5 PDF embutido

<!-- u e5a271c2c169 | 90 90 15.12.5 Embedded PDF | prose | prose -->
A única superfície da tabela cuja resposta honesta depende do VISOR e
não do protocolo, por isso recebe as duas metades da resposta em vez de
um veredicto.

<!-- u 245dd2830a58 | 90 90 15.12.5 Embedded PDF | prose | prose -->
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

<!-- u 442b8bbef951 | 90 90 15.12.5 Embedded PDF | prose | prose -->
Nenhuma das duas metades promete OCR, inferência de disposição ou
leitura de píxeis. Um PDF que é a digitalização de um papel não leva
texto que se possa alcançar, e nenhuma porta deste protocolo muda isso.

<!-- u c74611798cf7 | 91 91 15.12.6 XR and 3D scenes | heading | heading -->
#### 15.12.6 Cenas XR e 3D

<!-- u f088bbd44442 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
Fora de alcance, pelo seu próprio nome, e NÃO como um caso especial de
canvas -- a razão é outra e um adotante merece a verdadeira. Uma cena
WebXR é pintada através de WebGL, por isso o limite de canvas acaba por
contê-la, mas não são os píxeis que a tornam inalcançável:

<!-- u c83f58d03992 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
1. A unidade endereçável é uma entidade com uma pose e uma orientação
   em três dimensões, ocluída por outras entidades. Um nome não a
   localiza, e 15.12.2 declara que este protocolo não endereça um
   espaço contínuo.
2. Não há clique. A seleção é olhar, agarrar ou comando, e tem duração.
3. A cena é desenhada a 72 ou 90 quadros por segundo sem um evento
   discreto que diga que uma ação aconteceu, por isso a deteção de
   efeitos da seção 18 não tem onde se ancorar.

<!-- u 85ed56cedc5a | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
Também não há um padrão com forma de DOM para onde rotear: Three.js,
Babylon, A-Frame e Unity WebGL expõem cada um uma árvore de cena
diferente, e nenhuma delas é o documento.

<!-- u e908f4c118df | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
Se um adotante trouxer um caso real, a porta seria este contrato contra
a árvore de cena de um motor -- o A-Frame, cujas entidades são
elementos, é o alvo realista -- e essa é uma decisão futura, não uma
promessa feita aqui. Gastar o orçamento do protocolo na superfície mais
rara antes da mais comum (15.12.1) seria a ordem errada.

<!-- u 7e4772ec0fe0 | 92 92 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 Interfaces somente de voz, sem documento algum

<!-- u 046b8111eb32 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Uma interface somente de voz não tem nada a marcar: um IVR web, um
assistente embutido num dispositivo, um intérprete de voz sem nenhuma
página aberta. Até a 2.7 este protocolo era falado POR voz sobre um
documento -- a voz era o canal de entrada e a página continuava a ser a
superfície.

<!-- u eac9131cfcfc | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Esta era a única linha que a tabela 15.12 não pôde preencher quando foi
publicada, e não porque o roteamento fosse difícil. Ela pergunta se um
MANIFESTO por si só basta para operar uma aplicação, e as duas
respostas possíveis são duas definições do NAC3 que não podem ser
verdadeiras ao mesmo tempo: uma camada de marcação de documentos, ou um
contrato sobre capacidades cuja encarnação mais comum é um documento. A
decisão do dono D-26 (2026-11-25) escolheu a segunda e pediu que as
duas portas fossem construídas.

<!-- u 73024f87fc27 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Assim, esta superfície entra por duas portas ao mesmo tempo, o que
nenhuma outra linha da tabela faz:

<!-- u 20bb2b419dae | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **O lado da aplicação** entra por este contrato de extensão, no
  **perfil sem tela** da seção 19. O manifesto é a superfície; cada
  ligação a alcança sem documento; e a procedência que antes se
  dissipava onde não havia documento agora viaja por um canal que não é
  o DOM.
- **O lado do agente** entra pelo **intermediário** da seção 11.1. A
  instantânea de capacidades é o manifesto e não uma página, e o
  despachante chama `call` onde uma página teria chamado `click`.

<!-- u 342643dd45a4 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
O que isto NÃO traz para dentro é a fala. Um reconhecedor e um
sintetizador estão fora desta especificação (seção 11) e lá ficam: um
protocolo que prometesse transcrever estaria prometendo algo que não
implementa, e a 15.12 existe para impedir exatamente isso.

<!-- u 30aae91278ec | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Plugin de referência e recibo: `demos/v27-headless-voice/`, conduzido
por `scripts/run-demo-v27-headless-voice.mjs` -- sem navegador, sem
rede e sem microfone, porque a ausência de tela é a superfície em
teste.

<!-- u f92a4c02f492 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | heading | heading -->
## 16. Navegação em árvore (v2.5 -- PUBLICADO na 2.5.0-alpha.5 / RFC V25-02)

<!-- u 7a50acadcc20 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
Primitivas de navegação hierárquica de comandos, para fluxos assistivos
e executores de voz que precisam descrever o que podem fazer a partir
do foco atual.

<!-- u 726350183f41 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**Superfície de API:**

<!-- u c57b2345c081 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Sobe de `document.activeElement` pelos elementos ancestrais que
  carregam `data-nac-id`, parando na raiz do plugin. Devolve uma trilha
  vazia se nada estiver com foco dentro do plugin. O `label` de cada
  item vem do `narrate` (seção 17).

<!-- u 9345bb2ecfe1 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Enumera os filhos endereçáveis IMEDIATOS de `rootId` (ou da raiz do
  plugin, se omitido). "Imediato" quer dizer que nenhum outro elemento
  com `data-nac-id` está entre o ponto de partida e o filho. Para cada
  entrada:
  - `label` resolvido pelo `narrate`
  - `opens` espelha o atributo `data-nac-opens` quando presente
  - `leaf` vale `true` quando `data-nac-leaf` está presente

<!-- u b19ace6221f6 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**Atributos para quem escreve:**

<!-- u 8c4475faabe9 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `data-nac-opens="<target-nac-id>"`: declara que este nó abre /
  aprofunda para o elemento identificado pelo id alvo. Permite que
  agentes sigam a cadeia de navegação sem adivinhar nomes.
- `data-nac-leaf`: marcador terminal explícito; agentes posteriores
  sabem que não há mais como aprofundar.

<!-- u 6a2e330ae9a8 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**Erros:** o `tree` devolve `[]` para um rootId desconhecido (vazio
silencioso, não um erro). O `context` sempre devolve
`{ breadcrumb: [] }` para plugins desconhecidos.

<!-- u 7a9670811789 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | heading | heading -->
## 17. Rótulos assistivos (v2.5 -- PUBLICADO na 2.5.0-alpha.5 / RFC V25-03)

<!-- u e6e2f1eecf4e | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
Resolução canônica de rótulos legíveis por pessoas. Uma única função
para leitores de tela, fala sintetizada, fluxos de voz, logs de
auditoria e superfícies assistivas móveis.

<!-- u 2ee6d3c1ba46 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  Devolve `null` se o plugin ou o nac_id não puderem ser encontrados.
  Caso contrário, o rótulo que segue esta ordem estrita de prioridade:

<!-- u d1332c239eaf | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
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

<!-- u ca12e3704975 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  Valores que são só espaços, em qualquer nível, caem para o nível
  seguinte.

<!-- u 05527df57e48 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
**Validação:** o `validate_global()` pode emitir avisos no grupo
`plugin_instance_violations` para nac_ids com forma ordinal (`btn-1`,
`btn-2`, ...) aos quais falta qualquer um dos rótulos dos níveis
superiores.

<!-- u 8352032c85cd | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | heading | heading -->
## 18. Detecção do efeito (v2.5 -- PUBLICADO na 2.5.0-alpha.5 / RFC V25-04)

<!-- u 229a636ff25c | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
Fecha a lacuna do "dano silencioso": um agente confirma o EFEITO de uma
ação, não apenas que o comando foi emitido. As duas primitivas se
compõem com `NAC.read()`, então qualquer backend da V25-01 funciona
(postmessage, sdk-call, dom-mirror, ...).

<!-- u fbede61e05ec | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Faz polling de `NAC.read(plugin, statePath)` até o comparador
  devolver algo verdadeiro ou até o prazo vencer. Resolve com o valor
  resolvido; rejeita com `NacError('timeout', ...)` no vencimento.

<!-- u 2f8b051e6a19 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  Falhas de leitura durante o polling são repetidas até o prazo
  (tratadas como "ainda não observável", não como erro duro).

<!-- u 31222acebd2a | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  Opções:
  - `timeout_ms` (padrão `5000`)
  - `poll_ms` (padrão `100`)
  - `comparator` (padrão `(cur, want) => cur === want`)
    Recebe `(current, expected)` e devolve um booleano.

<!-- u bfe42d1abbb0 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Lê o estado, aguarda `actionFn()`, lê o estado de novo. Devolve os
  dois retratos e um booleano `changed` calculado por comparação com
  JSON-stringify (então `undefined` contra um valor também é marcado
  como mudado). Falhas de leitura se colapsam para `undefined`.

<!-- u 261f5079717f | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
**Notas de composição:** o `diff` captura apenas o retrato do INÍCIO e
o do FIM; ele NÃO observa os estados intermediários dentro da ação. Use
o `expect` se a sua preocupação é "o estado passa por algum valor
específico em algum momento".

<!-- u 88a0b938d8fe | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | heading -->
## 19. Perfil sem tela -- o manifesto como superfície (v2.7)

<!-- u 928d9c18c8e6 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
As seções 1 a 14 endereçam nós. A seção 15 endereça uma superfície que
um nó não consegue alcançar. Nenhuma diz o que acontece quando não há
documento ALGUM, e a 15.12.7 manda esse caso para cá.

<!-- u b153ee5f21b3 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
Esta seção não acrescenta primitivo nenhum nem backend nenhum. O que
ela diz é que o contrato de extensão JÁ é uma interface de
capacidades: um plugin cujas ligações alcançam todas a sua superfície
sem documento é operável sem documento, e `plugins()` +
`describePlugin()` são a superfície de resolução, porque leem o
manifesto e nunca a página. O que faltava não era o roteamento. Era a
declaração, as recusas, e uma coisa que de fato não existia: um canal
de procedência que não seja o DOM.

<!-- u fbfc9a592553 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
**O que isto decide sobre o protocolo**, porque as duas afirmações não
podem ser verdadeiras ao mesmo tempo: o NAC3 é um contrato sobre
CAPACIDADES. O documento é a sua encarnação mais comum, aquela que
todas as seções anteriores à 15 escrevem, e aquela a que um adotante
deve continuar a recorrer quando existe página -- mas não é a
definição. Um nome se resolve contra aquilo que o contrato disser: um
nó, onde há documento; uma rota declarada de verbo, estado ou evento,
onde não há.

<!-- u a674c817692d | 97 97 19.1 The profile is declared, and the predicate is mechanical | heading -->
### 19.1 O perfil é declarado, e o predicado é mecânico

<!-- u 469670229052 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
Um manifesto entra no perfil declarando-o:

<!-- u b882bf1557cc | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
Dos nove backends de 15.4, três alcançam a sua superfície sem documento
e seis não. Isto é uma propriedade do que cada um faz, não uma
política:

<!-- u ec9fd021b8d2 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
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

<!-- u 5b35c540a85e | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
As regras:

<!-- u 8a1e772fc399 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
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

<!-- u ec19aff6b030 | 98 98 19.2 Resolution without a document | heading -->
### 19.2 Resolução sem documento

<!-- u daaf45759601 | 98 98 19.2 Resolution without a document | prose -->
O espaço de identificadores deste perfil são as rotas próprias do
manifesto -- verbos, estado, eventos. Não há atributos `data-nac-*`,
porque não há onde os pôr.

<!-- u e6e17a367429 | 98 98 19.2 Resolution without a document | prose -->
Um agente, então, resolve em três passos, e os três já existiam:
`plugins()` para descobrir, `describePlugin(slug)` para ler a forma
(as etiquetas, as dicas, os parâmetros e as unidades de 15.11 são o que
a torna falável), `call` / `read` / `subscribe` para agir. Não há
instantânea de `describe()`, porque não há nada a fotografar: o
manifesto É a instantânea, e ao contrário de uma página não muda
enquanto o agente a lê.

<!-- u 9933f1bcf7dd | 99 99 19.3 The DOM primitives fail closed | heading -->
### 19.3 Os primitivos do DOM recusam em fechado

<!-- u 825fa3a1083b | 99 99 19.3 The DOM primitives fail closed | prose -->
Sem documento, os primitivos das seções 1 a 14 DEVEM recusar com
`no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` e qualquer outro que resolva um
nome consultando o documento. A recusa nomeia a porta que de fato
existe (`call` / `read` / `subscribe`).

<!-- u 2634f287a6b2 | 99 99 19.3 The DOM primitives fail closed | prose -->
Duas notas, porque o comportamento anterior era pior do que inútil:

<!-- u e3670f12b4f6 | 99 99 19.3 The DOM primitives fail closed | prose -->
- Até a 2.6 esses primitivos lançavam um
  `ReferenceError: document is not defined` cru, a partir da linha que
  por acaso tocasse o documento primeiro. Isso não é um código contra o
  qual um chamador possa ramificar, e se lê como um defeito do runtime
  em vez de uma recusa.
- `validate_global()` devolvia `{ok: true}` para uma árvore que não
  existe. Um verde falso é pior do que um travamento: um passo de
  compilação podia reportar uma página conforme onde não havia página.

<!-- u 76d8e7cf4ac9 | 99 99 19.3 The DOM primitives fail closed | prose -->
O que isto NÃO muda: importar o runtime onde não há documento -- Node,
um worker, uma compilação SSR -- continua suportado e continua
silencioso, como desde a 2.2.1. Só CHAMAR um primitivo do DOM recusa, e
recusa pelo nome.

<!-- u 5b328b845ae6 | 100 100 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 Confirmação e procedência sem eventos do DOM

<!-- u 0d0942ab779e | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
A família `nac:plugin:*` de 15.7 é despachada sobre `document`. Sem
documento, todos os lançamentos até a 2.6 a perdiam: o despacho estava
dentro de um `try/catch`, a chamada reportava sucesso, e em lugar
nenhum se dizia que uma linha tinha sido descartada. Uma ação não
auditável é o dano silencioso que a seção 7 existe para remover, e o
runtime estava a cometê-lo.

<!-- u 236c2060ddfe | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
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

<!-- u 8183dcfa95b6 | 101 101 19.5 What the profile does not promise | heading -->
### 19.5 O que o perfil não promete

<!-- u f07821c994ac | 101 101 19.5 What the profile does not promise | prose -->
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

<!-- u 270cdfa98570 | 101 101 19.5 What the profile does not promise | prose -->
Plugin de referência e recibo: `demos/v27-headless-voice/`, conduzido
por `scripts/run-demo-v27-headless-voice.mjs`. Ele agenda uma consulta
de ponta a ponta num processo sem `document` e sem `window`,
carregando o runtime a partir da entrada publicada do pacote; o recibo
de uma corrida sem tela é uma transcrição e uma trilha de auditoria,
não uma captura.

<!-- u c48006682db5 | 101 101 19.5 What the profile does not promise | prose -->
*Este documento é a especificação canônica do NAC3 v2.5. As seções 0-14
estão sem mudanças em relação à v2.4 estável. As seções 15-18 são
publicadas na v2.5; a seção 19, na v2.7. Edições neste arquivo constituem mudanças da
especificação e exigem um RFC; veja `CONTRIBUTING.md`.*
