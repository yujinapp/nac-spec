<!-- nac3-translation-store
locale: es
source: SPEC.md
source_version: 2.7.0
pass_date: 2026-10-27
engine: anthropic/claude-opus-5 (Yujin Forge)
-->

<!-- u 5e3e86e7f989 | 1 1 NAC3 -- Native Agent Contract | heading | heading -->
# NAC3 -- Native Agent Contract

<!-- u 68cad27de882 | 1 1 NAC3 -- Native Agent Contract | prose | prose -->
**Versión:** 2.7.0 (estable -- la superficie v2.5, los enganches de extensión de plugin de la v2.6 (descubrimiento, autodescripción, emitter-listen) y la superficie de autenticidad de la v2.7: manifiestos verificados con HMAC, procedencia del despacho, el validador que sondea y las puertas de superficie de 15.12)
**Estado:** Versión estable. La etiqueta de distribución `latest` de npm apunta aquí; la sección 9.1 dice qué garantiza eso y qué no garantiza una preversión. Este documento declara su versión en exactamente un lugar, la línea de arriba. Los RFC publicados y su evidencia de Capa 2 + Capa 3 están listados en `README.md` y `runtime/CHANGELOG.md`.
**Licencia:** Apache-2.0
**Editor:** Yujin (yujin.app)

<!-- u 0b1780790faf | 2 2 0. Purpose | heading | heading -->
## 0. Propósito

<!-- u 582895d698d2 | 2 2 0. Purpose | prose | prose -->
NAC3 es un contrato entre interfaces web y los agentes que las
manejan. Entre los agentes están los ejecutores de voz, los
intermediarios LLM, los bots de RPA, las herramientas de
accesibilidad y los ejecutores de pruebas end-to-end. El contrato
especifica:

<!-- u 7c6c7f420b83 | 2 2 0. Purpose | prose | prose -->
1. **Cómo se nombran los elementos** -- para que un agente pueda pedir
   "hacé clic en el botón guardar" y resolverlo a un único nodo del DOM.
2. **Cómo se aplican los verbos** -- para que un agente pueda llamar a
   `NAC.click(id)`, `NAC.fill(id, value)`, `NAC.tab(plugin, key)`, etc.,
   sin pegamento por aplicación.
3. **Cómo se señaliza la finalización** -- para que un agente sepa cuándo
   terminó un paso, con una familia de eventos determinista por rol.
4. **Cómo se preserva la procedencia** -- para que un sistema posterior
   pueda distinguir un clic real del usuario de uno sintetizado.

<!-- u 878edf1e669e | 2 2 0. Purpose | prose | prose -->
NAC3 agrega una capa delgada encima del framework con el que ya
renderizás. No reemplaza a ARIA, ni a React, ni a Vue, ni a tu sistema
de diseño.

<!-- u c5107b92723f | 3 3 1. Roles | heading | heading -->
## 1. Roles

<!-- u b4f9560e4b2f | 3 3 1. Roles | prose | prose -->
Todo elemento del DOM que sea relevante para un agente lleva
`data-nac-role`. Los roles canónicos son:

<!-- u dfae9890f1ae | 3 3 1. Roles | prose | prose -->
| Rol | Significado | Ejemplo |
|------|---------|---------|
| `plugin` | Un módulo de interfaz autocontenido (una página, un panel, un conjunto de widgets). | `<article data-nac-plugin="invoice">` |
| `section` | Un punto de referencia dentro de un plugin (encabezado, cuerpo, pie, barra lateral). | `<section data-nac-role="section">` |
| `region` | Un área nombrable dentro de una sección (un grupo de tarjetas, una lista de resultados). | `<div data-nac-role="region">` |
| `action` | Un widget clicable que dispara un verbo (botón, enlace usado como botón). | `<button data-nac-role="action" data-nac-action="save">` |
| `field` | Una entrada que el usuario escribe o conmuta (texto, número, casilla, radio, fecha, archivo). | `<input data-nac-role="field">` |
| `option` | Una opción seleccionable dentro de un campo (hijo de un combobox / select / grupo de radios). | `<li data-nac-role="option">` |
| `tab` | Un selector de panel conmutable. **Obligatorio cuando `data-nac-id` coincide con `^tab\.`** | `<button data-nac-role="tab" data-nac-id="tab.lines">` |
| `breadcrumb-item` | Un salto de la ruta de migas. | `<a data-nac-role="breadcrumb-item">` |
| `accordion-toggle` | Un control de expandir/colapsar. | `<button data-nac-role="accordion-toggle">` |
| `step` | Un indicador de paso de un asistente. | `<li data-nac-role="step">` |
| `pagination-item` | Un control de salto de página en una lista paginada. | `<button data-nac-role="pagination-item">` |
| `confirm-button` | Un botón de confirmar/cancelar dentro de un diálogo de confirmación. | `<button data-nac-role="confirm-button">` |
| `sort-control` | Un encabezado de columna que ordena. | `<th data-nac-role="sort-control">` |
| `filter-control` | Un disparador de filtro de columna. | `<button data-nac-role="filter-control">` |
| `data-table` | El anfitrión de una tabla de datos (desde 2.1). | `<table data-nac-role="data-table">` |
| `navigation` | Una región de navegación de referencia. **No es una pestaña.** | `<nav data-nac-role="navigation">` |
| `confirm-dialog` | El modal de un pedido de confirmación. | `<div data-nac-role="confirm-dialog">` |
| `draggable` | Un elemento que el usuario puede levantar y mover (desde 1.6.2). | `<li data-nac-role="draggable">` |
| `drop-target` | Un lugar donde se puede soltar un `draggable` (desde 1.6.2). | `<ul data-nac-role="drop-target">` |
| `button` | **Tolerado, no recomendado.** Un botón heredado que sólo necesita ser clicable, sin contrato de acción. El runtime lo trata como `action`. Preferí `action` con un `data-nac-action` explícito. | `<button data-nac-role="button">` |

<!-- u b08cd46560d8 | 3 3 1. Roles | prose | prose -->
Los roles que no están en esta lista quedan reservados para uso futuro.
Un runtime NAC-strict DEBERÍA rechazar los roles desconocidos en el
momento del registro (v2.2). Un runtime NAC-permissive PUEDE tratar los
roles desconocidos como `action` por compatibilidad hacia atrás (el
comportamiento por omisión en v1.9 y v2.0).

<!-- u 4252e24a246a | 3 3 1. Roles | prose | prose -->
Esta tabla es la lista normativa, y se publica como dato: el catálogo
legible por máquina que está en `api/latest/contract.json` lleva todos
los roles que acepta el runtime de referencia, cada uno marcado con
`declared_in_spec_table` para que las dos listas se puedan comparar sin
leer prosa. Coinciden a la fecha de v2.5. Cualquier divergencia futura
queda visible en esa marca, en lugar de quedar escondida en una
diferencia de opinión entre un documento y una implementación.

<!-- u ae2acf06f5be | 4 4 2. Names | heading | heading -->
## 2. Nombres

<!-- u d732bc7953d1 | 4 4 2. Names | prose | prose -->
Todo elemento que un agente pueda resolver lleva `data-nac-id`. El id es:

<!-- u 4984c2cad541 | 4 4 2. Names | prose | prose -->
- **Una ruta con puntos** (por ejemplo `deals.list.row.42.actions.delete`).
  Los puntos separan niveles semánticos; el runtime no los interpreta,
  pero las personas y los LLM sí.
- **Único a nivel global dentro del alcance de un `data-nac-plugin`.** Dos
  plugins distintos PUEDEN compartir un id; el runtime resuelve por el
  par `(plugin, id)`.
- **Estable entre re-renderizados.** Los frameworks que producen un id
  nuevo por renderizado (hashes aleatorios, contadores de instancia)
  rompen el contrato.
- **Estable entre rediseños de la interfaz.** Un botón pasa de la barra
  de herramientas a un desplegable; su id DEBE seguir siendo el mismo.

<!-- u 889014ee5ece | 4 4 2. Names | prose | prose -->
Prefijos de id reservados (desde 2.1):

<!-- u 1c4cc568753b | 4 4 2. Names | prose | prose -->
| Prefijo | Reservado para |
|--------|--------------|
| `tab.` | Botones de pestaña. El rol DEBE ser `tab`. |
| `modal.` | Elementos con alcance de modal. El rol es el del widget hoja. |
| `field.` | Forma abreviada de un campo de formulario. El rol DEBE ser `field` u `option`. |
| `confirm.` | Diálogos de confirmación. |

<!-- u 2a54888e0697 | 5 5 3. Verbs | heading | heading -->
## 3. Verbos

<!-- u d70d8aad531c | 5 5 3. Verbs | prose | prose -->
Un elemento con `data-nac-role="action"` PUEDE llevar `data-nac-action="<verb>"`
nombrando lo que hace. El verbo es un identificador libre en snake-case
acordado entre el host y el agente. Verbos habituales:

<!-- u 746c48370f66 | 5 5 3. Verbs | prose | prose -->
`save`, `cancel`, `submit`, `delete`, `edit`, `view`, `create`,
`approve`, `reject`, `send`, `download`, `upload`, `refresh`,
`expand`, `collapse`, `open`, `close`, `add_row`, `remove_row`.

<!-- u 956edf53a876 | 5 5 3. Verbs | prose | prose -->
`NAC.click_by_verb(plugin, verb)` resuelve un verbo al único elemento de
acción que hay bajo ese plugin y le hace clic. Que varias acciones
compartan el mismo verbo bajo un mismo plugin es un error de manifiesto
(lint: `duplicate_verb`).

<!-- u 28e680935920 | 6 6 4. Manifest | heading | heading -->
## 4. Manifiesto

<!-- u 6b623deee5e0 | 6 6 4. Manifest | prose | prose -->
Todo plugin PUEDE registrar un manifiesto mediante:

<!-- u d0d1394734ea | 6 6 4. Manifest | prose | prose -->
El manifiesto es la fuente de verdad que mira el agente. Un
intermediario LLM que decide "el usuario dijo 'guardar'" busca el
manifiesto del plugin, encuentra el verbo `save` y emite
`NAC.click_by_verb('invoice', 'save')`.

<!-- u a6be4d566708 | 7 7 4.1 Required fields | heading | heading -->
### 4.1 Campos obligatorios

<!-- u d190057894b0 | 7 7 4.1 Required fields | prose | prose -->
- `plugin_slug` -- coincide con el `data-nac-plugin` del elemento
  anfitrión.
- `nac_version` -- la versión de NAC3 con la que este manifiesto dice
  cumplir. El runtime rechaza los manifiestos que declaran una versión
  más alta que la suya.

<!-- u 58cac67a09e6 | 8 8 4.2 Optional fields | heading | heading -->
### 4.2 Campos opcionales

<!-- u 87ea0145c2ce | 8 8 4.2 Optional fields | prose | prose -->
- `elements[]` -- el catálogo de widgets con nombre. Cada entrada DEBE
  tener `id` y `role`.
- `tabs[]` -- un arreglo de primer nivel aparte, para las pestañas.
  Equivale a entradas de `elements[]` con `role:'tab'`. Las dos formas
  son válidas.
- `fields[]`, `actions[]`, `kpis[]`, `data_tables[]` -- subcolecciones
  tipadas; la misma semántica que `elements[]` filtrado por rol. Las
  demos eligen la forma que se lee mejor para una persona.

<!-- u 861bb13de4fc | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | heading | heading -->
#### `undrivable_until` -- una superficie con compuerta, declarada (2.7.0)

<!-- u 028323761f17 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
Una entrada de `elements[]` PUEDE llevar `undrivable_until: '<nac_id>'`:
el id del elemento que hay que operar antes de poder operar este. Es
la declaración honesta de una superficie que está pintada y declarada
pero vive detrás de un panel cerrado, de un cajón plegado o de un
paso al que todavía no se llegó.

<!-- u 3b4fa5a36825 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
De eso se siguen tres cosas, y ninguna afloja nada:

<!-- u f19302d0ce42 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
- `NAC.click()` sigue **rechazando** el elemento mientras está oculto.
  De verdad es inalcanzable, y fingir lo contrario es el daño
  silencioso que este protocolo existe para eliminar. Lo que cambia es
  el rechazo: `NacError('hidden')` ahora lleva `.gate` y un mensaje
  que nombra el id que hay que operar primero, y
  `nac:command:rejected` lleva lo mismo en `detail.gate`.
- `NAC.validate_global({probe: true})` deja de reportarlo como
  `nac_id_declared_not_reachable` y lo reporta en el canasto `gated`
  como `nac_id_undrivable_until_gate` (severidad `info`), que no es un
  hallazgo (sección 10.1).
- la declaración se **verifica**. Si `undrivable_until` nombra un id
  que no es una entrada usable -- ningún manifiesto lo declara, no
  está montado, está en dos nodos y entonces `find()` elige por orden
  del documento, o es él mismo inalcanzable -- el validador reporta
  `nac_id_undrivable_gate_unusable` con severidad **error**, y
  `gate_problem` dice cuál de las cuatro es. Es un hallazgo más duro
  que la advertencia que reemplazó. Una entrada prometida que no abre
  es peor que no prometer nada, porque un agente se va a quedar
  esperándola.

<!-- u 0256a2626323 | 9 9 `undrivable_until` -- a gated surface, declared (2.7.0) | prose | prose -->
Sin el campo nada cambia, así que cada manifiesto publicado antes de
la 2.7.0 conserva el comportamiento que tenía. El campo se agregó
porque la propia portada de este proyecto no tenía manera de
expresarlo: el sondeo reportó siete hallazgos correctos e inútiles
para un panel de chat que está cerrado a propósito, y las únicas
alternativas eran dejar de declarar la superficie -- peor para el
agente -- o dejar de pintarla hasta que se abra, que es reescribir un
widget publicado (auditoría N-39).

<!-- u 3a8b6f4f8129 | 10 10 4.3 i18n | heading | heading -->
### 4.3 i18n

<!-- u 6a665e6998c7 | 10 10 4.3 i18n | prose | prose -->
Todo `label_i18n` DEBE cubrir las 10 locales de NAC3:

<!-- u fa9df7559758 | 10 10 4.3 i18n | prose | prose -->
`i18n_strict: 'permissive'` en `NAC.autoRegister.watch()` admite
cobertura parcial durante una migración brownfield; los manifiestos de
producción deberían publicar las 10 locales.

<!-- u 8e091f9449e8 | 10 10 4.3 i18n | prose | prose -->
**La cadena de respaldo, cuando la cobertura es parcial (normativa
desde 2.7.0).** Un manifest que cubre los 10 locales nunca llega a
esta regla; uno que no los cubre, sí. Cuando se le pide una etiqueta
en un locale que el mapa no trae, el runtime responde en este orden:
**el locale pedido, después `es`, después `en`, después el primer
locale que el mapa traiga**, y sólo entonces la clave misma. El orden
no es alfabético y no pone el inglés primero: es el orden que el
runtime de referencia resuelve desde la 2.0, escrito acá porque
durante dos años vivió sólo en el código, y un orden de resolución
sin documentar es una moneda al aire que un adoptante descubre en
producción (decisión D-14). No contradice la sección 4.3.2: esa
sección habla del idioma de ESTE DOCUMENTO, no de qué cadena sirve el
catálogo propio de un host.

<!-- u 672b32007192 | 11 11 4.3.1 What the ten locales are a requirement ON | heading | heading -->
#### 4.3.1 Sobre qué recae la exigencia de las diez locales

<!-- u e01d2e357587 | 11 11 4.3.1 What the ten locales are a requirement ON | prose | prose -->
La exigencia de arriba recae sobre el **manifiesto de quien adopta**: el
mapa `label_i18n` que lee un agente para nombrar un elemento en el
idioma del usuario. NO recae sobre el idioma de este documento, y nada
en NAC3 obliga a una implementación a publicar su propia documentación
en diez idiomas.

<!-- u 6345c3141c02 | 12 12 4.3.2 Normative language of this specification | heading | heading -->
#### 4.3.2 Idioma normativo de esta especificación

<!-- u 0496b01c0221 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
El texto normativo de NAC3 es el **inglés**: el `SPEC.md` que está en la
raíz del repositorio de la especificación, renderizado en
`https://yujin.app/nac-spec/SPEC.html`.

<!-- u 5ac523ec3a00 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
La especificación también se publica como traducciones automáticas bajo
`i18n/<locale>/SPEC.md`. Esas traducciones son **no normativas**. Cada
una declara, en un cartel que un lector ve y en un encabezado legible
por máquina, qué revisión del inglés traduce y cuánto de ella cubre; el
cartel es obligatorio, y una traducción publicada que no lleve cartel es
un defecto de la publicación, no de la traducción. Cuando una traducción
y el texto en inglés no coinciden, manda el texto en inglés, y una
afirmación de conformidad es una afirmación contra el texto en inglés.

<!-- u 22e3daff7a29 | 12 12 4.3.2 Normative language of this specification | prose | prose -->
Una traducción que está atrasada respecto del inglés **nunca bloquea la
publicación del inglés**. El texto normativo sale cuando está listo; una
traducción vieja se reporta, unidad por unidad, y la versión se publica.
Nueve artefactos automáticos no tienen veto sobre el documento que
traducen. Hasta la 2.5.1 las nueve cubrían 34 de las 83 secciones y nada
lo decía; ahora se producen desde un almacén por idioma, y el
procedimiento es `docs/TRANSLATION_PASS.md`.

<!-- u a168e1e445ba | 13 13 5. Public API | heading | heading -->
## 5. API pública

<!-- u e99a6820076b | 14 14 5.1 Imperative | heading | heading -->
### 5.1 Imperativa

<!-- u 935555476ddb | 15 15 5.1.1 Conformance helper (v2.2) | heading | heading -->
### 5.1.1 Ayudante de conformidad (v2.2)

<!-- u 61773eab5781 | 15 15 5.1.1 Conformance helper (v2.2) | prose | prose -->
`NAC.bindAction(el, handler, ctx)` es la forma conforme a la
especificación de conectar un manejador de clic. Emite
`nac:action:succeeded` (o `:failed`) de manera automática después de que
el manejador se ejecuta (síncrono, con excepción o Promise). Devuelve un
desvinculador. Usá esto en lugar de un `addEventListener('click', ...)`
pelado siempre que el host lo soporte; el código brownfield puede seguir
emitiendo el evento a mano, como antes.

<!-- u f3cb221e90bf | 16 16 5.1.3 Field editor (v2.3) | heading | heading -->
### 5.1.3 Editor de campo (v2.3)

<!-- u d53a2b25eb60 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
`NAC.edit_field(nac_id)` abre un modal que permite a una persona (o a un
agente en su nombre) editar cualquier campo de texto con herramientas al
estilo de un procesador de textos:

<!-- u 7bdd9e99f71e | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
El modal se registra bajo `plugin_slug='nac_editor'` con estos verbos
invocables desde NAC3:

<!-- u 223097f9e322 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
| Verbo | Efecto |
|------|--------|
| `select_word` | seleccionar la palabra donde está el cursor |
| `select_sentence` | seleccionar la oración donde está el cursor |
| `select_all` | ctrl-A dentro del editor |
| `replace` | reemplazar la selección por el texto dado |
| `delete_selection` | quitar la selección actual |
| `ai_correct_syntax` | hacer POST del valor actual al intermediario LLM con el prompt de sistema "fix grammar + spelling, return only fixed text"; reemplazar el valor por la respuesta |
| `save` | escribir de vuelta en el campo de origen, despachar los eventos input y change, cerrar |
| `cancel` | descartar, cerrar |

<!-- u 9b5784a95c17 | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
Esc cierra (cancela). Ctrl/Cmd+Enter guarda. Un clic en el fondo del
overlay cancela.

<!-- u 4a9ebc2b57dd | 16 16 5.1.3 Field editor (v2.3) | prose | prose -->
La sección 13 de la especificación formalizará el contrato en v2.3; el
runtime v2.2 publica una implementación de referencia funcionando para
que quien adopte lo pueda conectar hoy. Disponible en cualquier campo
mediante:

<!-- u 8aff4d81ab57 | 17 17 5.1.4 Action payload + invoke (v2.3) | heading | heading -->
### 5.1.4 Carga útil de acción + invoke (v2.3)

<!-- u 8dbd703fb6af | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
Las acciones de NAC v2.2 son de clic y listo: un agente dispara
`NAC.click(id)` o `NAC.click_by_verb(plugin, verb)` y el host hace lo
que hace. Esto sirve para las acciones de verbo y estado (`save`,
`cancel`, `submit`, `delete`) pero se derrumba cuando una acción
necesita **datos** del agente -- `utter(text)`, `search(query)`,
`send_message(body)`, `upload(file)`, `schedule(date)`,
`translate(text, target_lang)`. El host no tiene manera de recibir la
carga útil del agente a través de un clic sintético.

<!-- u 121175aff245 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
v2.3 cierra esa brecha. El contrato es aditivo: los verbos al estilo
clic siguen funcionando igual.

<!-- u 1e70a9ba51ec | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.invoke` despacha un `CustomEvent` `nac:action:requested` sobre el
elemento anfitrión (burbujea hasta document) con:

<!-- u af505024f97e | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
El host escucha `nac:action:requested`, procesa la carga útil y emite
`nac:action:succeeded` (o `nac:action:failed`) con el mismo
`request_id` en el detalle. El runtime correlaciona por `request_id` y
resuelve la Promise del agente.

<!-- u abc54909999b | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
El tiempo de espera por omisión es de **30 segundos** (contra 5 s para
el clic). Se cambia con `opts.timeout`. Al vencer, la Promise se
rechaza con `NacError('timeout', ...)`. Igual que con el clic, un
vencimiento significa una falla real: quien llama DEBE tratarlo como
tal, salvo que tenga prueba del efecto por otro canal.

<!-- u f20ea060f5a1 | 17 17 5.1.4 Action payload + invoke (v2.3) | prose | prose -->
`NAC.utter(id, opts)` es el atajo ergonómico para el verbo con carga
útil más común. Equivale a:

<!-- u 494cdb0b8183 | 18 18 Manifest declaration | heading | heading -->
#### Declaración en el manifiesto

<!-- u 237fe9674ed4 | 18 18 Manifest declaration | prose | prose -->
Una acción que lleva carga útil declara el esquema de esa carga en su
entrada del manifiesto, por trazabilidad y por las herramientas:

<!-- u 6332c86c203d | 18 18 Manifest declaration | prose | prose -->
`payload_schema` es **informativo a la fecha de v2.5**, y el runtime de
referencia no lo lee en absoluto: el campo se acepta en un manifiesto,
viaja en `NAC.manifest()` y nunca se valida contra nada.
`NAC.STRICT_VALIDATION` -- cuyo valor por omisión sí pasó a `true` en
2.3.0 -- cubre únicamente los hallazgos de rol de manifiesto y DOM;
nunca cubrió las cargas útiles. Así que un agente NO DEBE suponer que
una carga fue revisada porque se declaró un esquema: hoy la única
validación que ocurre es la que hace el agente antes de enviar.

<!-- u 5f7dd2251b4c | 18 18 Manifest declaration | prose | prose -->
Los esquemas son deliberadamente simples (un subconjunto con forma de
JSON-Schema) para que un runtime pueda validar sin tener que incluir un
validador completo de JSON-Schema, y ésa sigue siendo la intención de
diseño para cuando se exija.

<!-- u ae2f311ea77f | 18 18 Manifest declaration | prose | prose -->
Una revisión anterior de esta sección prometía, para la release 2.4,
formalizar la gramática del esquema y hacer que exigirlo fuera el
comportamiento por omisión. **Eso no pasó en la 2.4 y no pasó hasta
la 2.5.** La frase se quita en lugar de refecharse: una promesa con
un número de versión colgado, que queda en pie pasada esa versión, un
agente la lee como una capacidad con la que puede contar. **Desde la
2.7.0 la pregunta está cerrada, no abierta**: `payload_schema` queda
informativo, exigirlo no es parte del protocolo, y la fila de la
sección 13 registra la decisión y sus razones. Un agente lee el campo
como DOCUMENTACIÓN de lo que un host espera, nunca como garantía de
que alguien lo verificó.

<!-- u a8a904fe4f7c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | heading | heading -->
#### Semántica del estado deshabilitado (parche de v2.3 desde alpha.2)

<!-- u 1c4abe1b856c | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
`NAC.invoke` NO rechaza cuando el elemento destino tiene puesto
`disabled` o `aria-disabled='true'`. El atributo HTML `disabled` es una
guarda de clic de la interfaz; `invoke` es un pedido lógico con carga
útil, no un clic sintético. Los hosts que necesiten rechazar un invoke
en función del estado de la interfaz DEBEN hacerlo en su escucha de
`nac:action:requested` y emitir `nac:action:failed` con un código de
error que signifique algo.

<!-- u 6840d6a4d6c1 | 19 19 Disabled-state semantics (v2.3 hotfix from alpha.2) | prose | prose -->
`NAC.click`, en cambio, SIGUE rechazando sobre elementos
deshabilitados (se preserva la semántica del clic). Cobertura de
pruebas: `runtime/test/v23-invoke.mjs` T7/T8/T9.

<!-- u 81d52460e217 | 20 20 Conformance: hosts that support invoke MUST | heading | heading -->
#### Conformidad: los hosts que soportan invoke DEBEN

<!-- u 55f1c3270fad | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
1. Declarar `actions[].payload_schema` en la entrada del manifiesto.
2. Escuchar `nac:action:requested` (o usar una escucha genérica que
   filtre por `detail.action_id` + `detail.verb`).
3. Emitir `nac:action:succeeded` -- con `detail.request_id` devuelto
   igual -- después de procesar, o `nac:action:failed` (con el código
   en `detail.error`) si falla.
4. NUNCA emitir un evento `:succeeded` con un `request_id` que no
   recibieron (evita el cruce entre invocaciones concurrentes).

<!-- u baa88e13de62 | 20 20 Conformance: hosts that support invoke MUST | prose | prose -->
Los hosts que NO soportan invoke siguen operando con normalidad bajo
`NAC.click()` y `NAC.click_by_verb()`. Los agentes que llamen a
`NAC.invoke()` contra un host que no tenga una entrada
`actions[].payload_schema` van a recibir igual un `request_id`, pero el
runtime no puede garantizar la entrega; el tiempo de espera vence a los
30 s.

<!-- u eeaad94068b6 | 21 21 Why this matters | heading | heading -->
#### Por qué esto importa

<!-- u 282e3ea6a073 | 21 21 Why this matters | prose | prose -->
La superficie agéntica completa deja de ser "una lista de botones" y
pasa a ser "una lista de botones + entradas estructuradas". Un aviso de
voz se vuelve invocable con NAC.invoke. Una barra de búsqueda se vuelve
invocable con NAC.invoke. Una subida de archivo se vuelve invocable con
NAC.invoke. El mismo protocolo, la misma procedencia, la misma
semántica de acuse.

<!-- u 828f3eb13a49 | 21 21 Why this matters | prose | prose -->
El primer adoptante de referencia es **Atlas Pro**: su elemento
`atlas_pro_ad.mic` declara tanto el verbo `listen` (sólo clic, el que
ya existía) como `utter` (con carga útil). El mismo bucle
conversacional de `/parse` + `/tts` conduce en los dos casos; los
agentes que tienen STT llaman a `listen`, y los agentes que tienen su
propio modelo de lenguaje llaman a `utter`.

<!-- u 3e2476dc9b6d | 22 22 Forward modalities (anticipated, no spec change required) | heading | heading -->
#### Modalidades futuras (previstas, sin cambio de especificación)

<!-- u 96e747f48094 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
`invoke` es deliberadamente agnóstico de la modalidad, para que las
familias de entrada que vengan se enchufen sin romper el contrato:

<!-- u 7b40b2227261 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
| Modalidad | Verbo (boceto)        | Carga útil (boceto)                              |
|----------|-----------------------|--------------------------------------------------|
| Texto    | `utter`               | `{text, lang?}`                                  |
| Búsqueda | `search`              | `{query, scope?, limit?}`                        |
| Archivo  | `upload`              | `{filename, mime, data_url \| stream_id}`        |
| Imagen   | `analyze_image`       | `{image_url \| data_url, prompt?}`               |
| Video    | `analyze_stream`      | `{stream_url, frame_window_ms?, return?}`        |
| Agenda   | `schedule`            | `{datetime, duration_min, attendees?}`           |
| Código   | `apply_diff`          | `{file_path, unified_diff}`                      |
| Voz      | `transcribe`          | `{audio_url \| data_url, lang?}`                 |

<!-- u 93d49eb65964 | 22 22 Forward modalities (anticipated, no spec change required) | prose | prose -->
Cada modalidad sigue el mismo protocolo de eventos
`nac:action:requested` -> `nac:action:succeeded` / `:failed`, la misma
correlación por `request_id`, la misma semántica de tiempo de espera.
El runtime se mantiene chico; el vocabulario de verbos crece por
convención entre hosts y agentes. Los atajos ergonómicos (`NAC.utter`,
`NAC.search`, `NAC.watch`, etc.) se pueden agregar más adelante sin
volver a especificar nada, porque cada uno es una envoltura delgada
sobre `invoke`.

<!-- u 0b074c9e1737 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | heading | heading -->
### 5.1.5 Resolución en shadow DOM -- raíces abiertas (v2.3)

<!-- u 1636464273f9 | 23 23 5.1.5 Shadow DOM resolution -- open roots (v2.3) | prose | prose -->
El runtime resuelve las referencias `data-nac-id` a través de las
raíces shadow abiertas, de manera recursiva. Una página puede montar
Web Components con `attachShadow({mode:'open'})`, poner atributos
`data-nac-*` en elementos de adentro del árbol shadow, y cualquier
llamador de NAC3 (`NAC.click`, `NAC.fill`, `NAC.invoke`, etc.) resuelve
el destino de manera transparente.

<!-- u b3a1385f2a5d | 24 24 Resolution algorithm | heading | heading -->
#### Algoritmo de resolución

<!-- u 9b00de664df3 | 24 24 Resolution algorithm | prose | prose -->
Para un selector `S` (típicamente `[data-nac-id="..."]`) contra una
raíz `R` (típicamente `document`):

<!-- u 5f20e7f1e3d3 | 24 24 Resolution algorithm | prose | prose -->
1. `R.querySelector(S)` -> si no es nulo, devolver de inmediato.
2. Para cada descendiente `el` de `R`:
   - Si `el.shadowRoot` no es nulo (o sea, raíz shadow abierta):
     recurrir con `R := el.shadowRoot`, profundidad +1.
   - Si no, y `el.nac3` es un objeto que expone un método `query`,
     delegar (ver la sección 5.1.6).
3. La recursión está **limitada a 10 niveles de profundidad**. Los
   destinos más profundos que 10 son inalcanzables; quien llama recibe
   `code='not_found'`. El límite existe para evitar recorridos
   patológicos; en la práctica ninguna base de código en producción
   anida más de 3-4 niveles shadow.
4. El recorrido va en orden del DOM a lo ancho: primero los hermanos,
   después los shadow anidados. Gana la primera coincidencia.

<!-- u bde7cd44c2f1 | 25 25 Event propagation | heading | heading -->
#### Propagación de eventos

<!-- u 872114c02287 | 25 25 Event propagation | prose | prose -->
Los eventos que emiten los hosts desde adentro de una raíz shadow
DEBEN poner `composed: true` para que las escuchas a nivel de document
los reciban. El runtime de NAC3 ya emite todos sus propios eventos con
`composed:true`; el código del host que emite eventos `nac:*` a mano es
responsable de lo mismo. Sin `composed:true` el evento se detiene en el
borde del shadow y la maquinaria de correlación del runtime nunca lo
ve.

<!-- u 4fd85059ee08 | 26 26 Author responsibility | heading | heading -->
#### Responsabilidad de quien escribe el componente

<!-- u fa8b14bc2a42 | 26 26 Author responsibility | prose | prose -->
Quien escribe el componente tiene que:

<!-- u 29626dc95548 | 26 26 Author responsibility | prose | prose -->
1. Poner `data-nac-id`, `data-nac-role`, `data-nac-action` en los
   elementos operables de adentro de la raíz shadow.
2. Poner `composed:true` en cualquier evento propio que emita el host
   para señalizar un contrato de NAC3 (`nac:action:succeeded`,
   `nac:field:changed`, etc.).
3. Evitar `<slot>` para los elementos que necesitan quedar aislados en
   el shadow: los nodos puestos en un slot viven en el light DOM y se
   resuelven ahí.

<!-- u 818fc31bb7f1 | 26 26 Author responsibility | prose | prose -->
Para las raíces shadow abiertas no hace falta ninguna pista en el
manifiesto ni activar nada en el runtime; la resolución es automática.

<!-- u 465f7ae635af | 27 27 Reference implementation | heading | heading -->
#### Implementación de referencia

<!-- u 2a8c8ecad562 | 27 27 Reference implementation | prose | prose -->
El runtime de referencia expone dos ayudantes internos,
`_deepQuery(selector, root)` y `_deepQueryAll(selector, root)`, que
hacen el recorrido. Los ayudantes públicos `NAC.click`, `NAC.fill`,
`NAC.invoke`, `NAC.describe`, etc., pasan todos por las variantes
profundas.

<!-- u cce9bcee3ad4 | 28 28 Demos and tests | heading | heading -->
#### Demos y pruebas

<!-- u 3d3ef999b0ae | 28 28 Demos and tests | prose | prose -->
- `example-v23-shadow-open.php` -- demos de shadow abierto anidado a 1,
  2 y 3 niveles.
- `runtime/test/v23-shadow.mjs` T1-T3, T10 -- cobertura unitaria,
  incluido el límite de profundidad.

<!-- u 27cadaa47199 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | heading | heading -->
### 5.1.6 Resolución en shadow DOM -- raíces cerradas, exposición voluntaria (v2.3)

<!-- u e1bdc1f1cb70 | 29 29 5.1.6 Shadow DOM resolution -- closed roots, voluntary exposure (v2.3) | prose | prose -->
Las raíces shadow cerradas (`attachShadow({mode:'closed'})`) son
opacas desde afuera del código de quien escribió el componente: es un
límite de seguridad del navegador, no una decisión de NAC3. NAC3 no
puede llegar adentro salvo que quien escribió el componente exponga
voluntariamente una superficie consultable mediante el contrato de
abajo.

<!-- u cc5e4a5b830e | 30 30 The `el.nac3` interface contract | heading | heading -->
#### El contrato de interfaz `el.nac3`

<!-- u 76ac0cb03f1e | 30 30 The `el.nac3` interface contract | prose | prose -->
Un elemento personalizado PUEDE exponer un objeto de interfaz en su
anfitrión, mediante un getter llamado `nac3`:

<!-- u 9d8b08a63d0f | 30 30 The `el.nac3` interface contract | prose | prose -->
Los componentes se suman implementando el getter. Los componentes que
NO se suman quedan inaccesibles para los llamadores de NAC3 (sus
internals siguen privados, como el navegador pretende).

<!-- u d267ac2618bd | 31 31 Resolution semantics | heading | heading -->
#### Semántica de la resolución

<!-- u d5f238d3820d | 31 31 Resolution semantics | prose | prose -->
Durante `_deepQuery(selector)`, para cada elemento visitado `el` con
`el.shadowRoot === null`:

<!-- u 3955816b33aa | 31 31 Resolution semantics | prose | prose -->
1. Si `typeof el.nac3 === 'object'` y `el.nac3.query` es una función,
   el runtime llama a `el.nac3.query(selector)`:
   - El valor devuelto es un Element -> resuelto.
   - El valor devuelto es `null` -> no hay coincidencia en este shadow.
   - El valor devuelto es cualquier otra cosa -> se emite
     `nac:shadow_protocol_violation` (una vez por anfitrión) y se
     saltea.
   - Lanza una excepción -> se emite `nac:shadow_blocked` (motivo
     `'exposure_threw'`, una vez por anfitrión) y se saltea.
2. Si no, y `el.hasAttribute('data-nac-shadow') === true` y el valor
   del atributo es `'closed'` Y no hay ninguna interfaz `nac3`
   presente, el runtime emite `nac:shadow_blocked` (motivo
   `'not_exposed'`, una vez por anfitrión). Es la forma en que quien
   escribe el componente se suma a la señal de depuración "soy un
   componente deliberadamente cerrado".
3. Si no: el elemento se trata como un elemento normal del light DOM,
   sin raíz shadow.

<!-- u 75f86a587f3d | 32 32 Error event detail shapes | heading | heading -->
#### Forma del detalle de los eventos de error

<!-- u d89cbc6658d3 | 32 32 Error event detail shapes | prose | prose -->
Detalle de `nac:shadow_blocked`:

<!-- u c01abbbc2bac | 32 32 Error event detail shapes | prose | prose -->
Detalle de `nac:shadow_protocol_violation`:

<!-- u cdc7ee5d5dc1 | 32 32 Error event detail shapes | prose | prose -->
Los dos eventos burbujean (`bubbles: true`) y cruzan los bordes del
shadow (`composed: true`). La deduplicación es por anfitrión, mediante
un WeakSet que mantiene el runtime; un mismo anfitrión emite cada
evento **a lo sumo una vez por carga de página**.

<!-- u 5fd63d2eb19d | 33 33 Why voluntary | heading | heading -->
#### Por qué es voluntario

<!-- u 64413da3b9b6 | 33 33 Why voluntary | prose | prose -->
La opacidad del shadow cerrado la impone el navegador. Incluso si NAC3
definiera un mecanismo no voluntario, el navegador lo impediría. La
exposición voluntaria le deja a quien escribe el componente el control
completo de cómo se ve su superficie pública para los agentes.

<!-- u 374ef204681b | 33 33 Why voluntary | prose | prose -->
El costo es que cada componente tiene que sumarse; el beneficio es que
los agentes conformes con NAC3 funcionan contra sistemas de diseño con
componentes de shadow cerrado (Salesforce Lightning, algunos
componentes de GitHub Primer, widgets sensibles por seguridad) sin
código adaptador por componente.

<!-- u 08aa8d40de06 | 34 34 Demos and tests | prose | prose -->
- `example-v23-shadow-closed.php` -- el caso positivo
  (`<todo-card-closed-exposed>`) y el negativo
  (`<todo-card-closed-blind>`) uno al lado del otro, con paneles de
  veredicto + registro de eventos en vivo.
- `runtime/test/v23-shadow.mjs` T4-T9 -- cobertura unitaria de cada
  familia de eventos de error, más la semántica de deduplicación.
- `guides/SHADOW_DOM_CLOSED.md` -- guía para quien escribe componentes.

<!-- u 230b5b4555fa | 35 35 5.1.7 Auth-aware capabilities (v2.3) | heading | heading -->
### 5.1.7 Capacidades con conciencia de autorización (v2.3)

<!-- u eb36568e63b4 | 35 35 5.1.7 Auth-aware capabilities (v2.3) | prose | prose -->
NAC3 v2.3 permite que el manifiesto declare, por acción, qué
capacidades hacen falta, y con eso frena `NAC.click` y `NAC.invoke`
antes de despachar. El agente recibe un rechazo rápido
(`code='capability_required'`) en lugar de una ida y vuelta que falla
del lado del servidor.

<!-- u 3394e13a69f2 | 36 36 Manifest declaration | prose | prose -->
Una exigencia de capacidad se adosa a nivel del elemento o a nivel del
verbo. Si están las dos, gana la del verbo.

<!-- u ed181c92022d | 36 36 Manifest declaration | prose | prose -->
Para una semántica de Y lógico ("el usuario necesita TODAS estas
capacidades"), declará cada una mediante acciones frenadas por separado,
o componé del lado del host en la escucha de `nac:action:requested`.

<!-- u 41895cfbb955 | 37 37 Public API | heading | heading -->
#### API pública

<!-- u 5c22e765201e | 37 37 Public API | prose | prose -->
`setCapabilities` reemplaza el conjunto completo (usalo para el inicio
de sesión o la renovación de sesión). `grantCapability` /
`revokeCapability` son incrementales. `userCapabilities` devuelve un
arreglo con una foto del estado. `setCapabilities(null)` vacía el
conjunto.

<!-- u 519e43ca0c04 | 37 37 Public API | prose | prose -->
Los hosts llaman a esto cada vez que cambia el rol del usuario. El
conjunto vive en el runtime; no hace falta recargar ningún manifiesto.

<!-- u 4147b564fd7d | 38 38 Gate semantics | heading | heading -->
#### Semántica del freno

<!-- u b7a3a617e58d | 38 38 Gate semantics | prose | prose -->
Antes de despachar, `NAC.click(id)` y `NAC.invoke(id, payload)` buscan
la entrada del manifiesto que corresponde (elemento + verbo), leen
`requires_capability` y llaman a `_hasCapability`:

<!-- u 55539817baee | 38 38 Gate semantics | prose | prose -->
- No hay exigencia declarada -> se permite.
- Hay exigencia declarada y el conjunto actual la satisface -> se
  permite.
- Hay exigencia declarada y el conjunto actual NO la satisface -> se
  rechaza con `NacError('capability_required', ...)` Y se emite
  `nac:command:rejected` con `detail.reason='capability_required'`.

<!-- u 61bc21f3c289 | 38 38 Gate semantics | prose | prose -->
El freno corre DESPUÉS de las comprobaciones de `not_found` /
`disabled` / `hidden` en `click`, para que aflore la falla más
específica. En `invoke`, el freno corre antes de que se dispare el
evento de pedido (el host nunca ve un intento no autorizado).

<!-- u 03badbc3eb0d | 39 39 Why this matters | prose | prose -->
Sin el freno, un agente que llama a `NAC.click('finance.delete')` o
tiene éxito (no hay ningún freno de autorización -> agujero de
seguridad) o falla del lado del servidor con un 403 varios segundos
después. Con el freno, el agente se entera de manera síncrona de que le
falta la capacidad y puede reaccionar como corresponde (pedir otro
flujo, pedir una elevación de permisos, mostrarle la restricción al
usuario).

<!-- u e2ef7786fa19 | 39 39 Why this matters | prose | prose -->
Esto complementa -- no reemplaza -- la autorización del lado del
servidor. Los hosts DEBEN seguir haciendo valer los permisos en el
servidor. El freno del cliente es una optimización de experiencia y una
señal a nivel de intención, no un límite de seguridad.

<!-- u cda6b9e803c0 | 40 40 Demos and tests | prose | prose -->
- `runtime/test/v23-capabilities.mjs` -- 17 aserciones que cubren
  consultar y fijar, otorgar y revocar, el freno del clic, el freno del
  invoke, la resolución entre nivel de verbo y nivel de elemento, la
  semántica de O lógico, el vaciado con null, el rechazo de entradas
  inválidas, y la regresión de las acciones sin freno.

<!-- u 79530c72b823 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | heading | heading -->
### 5.1.2 Bandera de validación estricta (v2.2; valor por omisión invertido en v2.3)

<!-- u 7206e583b3eb | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
`NAC.STRICT_VALIDATION` (booleana). Cuando está en `true`,
`NAC.register()` lanza un `Error` con `code='strict_validation'` y un
arreglo `findings` ante cualquiera de estos casos:

<!-- u 1f68e4a109ee | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `manifest_role_unknown` -- el rol de la entrada está fuera del
  conjunto canónico.
- `tab_id_manifest_role_drift` -- el id coincide con `^tab\.` pero el
  rol no es `'tab'`.
- `manifest_dom_role_mismatch` -- el `data-nac-role` del elemento del
  DOM montado difiere del rol de la entrada del manifiesto.

<!-- u c981b4852469 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
**Valor por omisión:**

<!-- u 1aa996774f91 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- **v2.2.x:** `false` (sólo avisa). Quienes adoptaban necesitaban una
  ventana de migración.
- **v2.3.x:** **`true`** (lanza). La ventana de migración se cerró con
  la línea v2.2. Quienes adoptan con manifiestos cargados de
  desviaciones se bajan poniendo `NAC.STRICT_VALIDATION = false` ANTES
  de cualquier llamada a `register()`.
- **v3.0:** la bandera se quita (estricto es el único modo).

<!-- u cf1e1b799422 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
Mirá `guides/MIGRATION_v2.2_to_v2.3.md` para el libreto de cómo limpiar
los hallazgos de desviación.

<!-- u cdd2e2a2034f | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
Todos los métodos asíncronos rechazan con un `NacError` cuyo `code` es
uno de éstos:

<!-- u 7cdfcbe3b161 | 41 41 5.1.2 Strict validation flag (v2.2; default-flipped in v2.3) | prose | prose -->
- `not_found` -- el elemento, rol o verbo nombrado no está en el DOM.
- `invalid` -- la forma del argumento está mal.
- `disabled` -- el elemento tiene `disabled` o `aria-disabled='true'`
  (sólo `NAC.click`; `NAC.invoke` ya no lo comprueba desde el parche de
  v2.3, ver la sección 5.1.4).
- `hidden` -- el elemento está fuera de la pantalla, o con
  `aria-hidden='true'`, o de dimensión cero.
- `capability_required` -- el manifiesto declaró
  `requires_capability` y el conjunto actual de
  `NAC.userCapabilities()` no lo satisface (v2.3, ver la sección
  5.1.7).
- `timeout` -- el efecto se despachó pero el evento de acuse de
  conformidad no llegó en 5 segundos (30 segundos para `invoke`). **Un
  vencimiento significa una falla real**: el manejador puede haberse
  colgado, el acuse puede no haberse conectado nunca, puede haber
  habido una carrera de red. Quien llama DEBE tratar el vencimiento
  como una falla, salvo que tenga prueba del efecto por otro canal.

<!-- u d50c9290e353 | 42 42 5.2 Introspection | heading | heading -->
### 5.2 Introspección

<!-- u 68e75bf70e68 | 43 43 5.3 Data tables (since 2.1) | heading | heading -->
### 5.3 Tablas de datos (desde 2.1)

<!-- u e835e9440f25 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
Las primitivas de tabla de datos NO son parte del runtime central
(`js/nac.js` / el `nac.mjs` de `@nac3/runtime`). Vienen en el módulo de
extensiones para brownfield `js/nac-v2-extensions.js` (publicado como
`@nac3/runtime/extensions`), que las engancha al mismo objeto
`window.NAC` después de cargarse. Cargá el módulo de extensiones
después del runtime central para tener la superficie `dt_*`:

<!-- u 1702f2abb7ea | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
Los métodos de abajo sólo están presentes cuando el módulo de
extensiones está cargado; llamarlos sobre un runtime que sólo tiene el
núcleo no hace nada / devuelve `undefined`.

<!-- u ebe9fa027ecd | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
Una tabla de datos tiene un `subkind`:

<!-- u 731086aa49b1 | 43 43 5.3 Data tables (since 2.1) | prose | prose -->
- `collection` -- filas ordenadas, con confirmación transaccional
  opcional. Se usa para las líneas de una factura, los ítems de un
  carrito, las entradas de un registro.
- `matrix` -- una grilla de fila x columna donde cada celda lleva un
  valor. Se usa para matrices de permisos, grillas de horarios.
- `matrix-singletree` -- una matriz donde cada fila se colapsa en un
  árbol (poco frecuente).

<!-- u bf57d7617b5a | 44 44 5.4 Strict resolution + disambiguation (v2.4) | heading | heading -->
### 5.4 Resolución estricta + desambiguación (v2.4)

<!-- u 5ce8d66447ea | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
NAC3 v2.4 vuelve **estricta** la resolución de id, verbo, calificador y
etiqueta. Los verbos que resuelven un pedido a un único elemento del
DOM -- `click_by_verb`, `tab` (en su forma de un solo argumento) y
`tab_by_label` -- ya no adivinan. Cuando un pedido resuelve a cero
candidatos o a más de uno, el runtime lanza un `NacError` que lleva la
lista de candidatos Y emite un evento `nac:disambiguation_requested`,
en lugar de despachar en silencio al primer parecido.

<!-- u 1360c72f2adf | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
Éste es el invariante de **cero daño silencioso**. Existe para el
software de asistencia y para los agentes, donde un despacho silencioso
al elemento equivocado sin camino de recuperación es un bloqueante de
seguridad. El comportamiento indulgente de antes de 2.4 -- una
alternativa con `indexOf` por subcadena que resolvía al primer parecido
-- queda eliminado.

<!-- u 61c212ab5c75 | 44 44 5.4 Strict resolution + disambiguation (v2.4) | prose | prose -->
> Compatibilidad hacia atrás: v2.4 es un cambio en el
> *comportamiento del contrato*. Los caminos de código que ya pasaban
> argumentos sin ambigüedad siguen funcionando igual. Los caminos de
> código que dependían de la alternativa indulgente con `indexOf` para
> resolver al primer parecido ahora van a lanzar una excepción: está
> hecho a propósito.

<!-- u 9ded25436c09 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | heading | heading -->
#### 5.4.1 Coincidencia estricta de calificador (`click_by_verb`)

<!-- u 03e301b58109 | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`click_by_verb(plugin, verb, opts?)` elige entre los nodos del DOM que
comparten `data-nac-action="<verb>"`. Cuando se pasa `opts.qualifier`
(una cadena), un elemento coincide **sólo** si su `data-nac-id`
satisface:

<!-- u 3c202d4daa0e | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
O sea: igualdad exacta del id, o un sufijo anclado después de un
separador `__`. **No hay alternativa por subcadena**. Un calificador
que es apenas una subcadena de un id (no igual, no un `__suffix`
anclado) NO coincide.

<!-- u a814e14491fc | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
- 0 coincidencias -> lanza `NacError('no_matching_instance', ...)`.
- exactamente 1 coincidencia -> resuelve y hace clic.
- >1 coincidencias -> lanza `NacError('ambiguous_qualifier', ...)`.

<!-- u 4218e75d95da | 45 45 5.4.1 Strict qualifier matching (`click_by_verb`) | prose | prose -->
`opts.qualifier_ordinal` (un número) elige por posición entre todos los
elementos del DOM que comparten el verbo, sin pasar por la coincidencia
de calificador.

<!-- u d62dc6b56ca3 | 46 46 5.4.2 Strict id resolution (`tab`) | heading | heading -->
#### 5.4.2 Resolución estricta de id (`tab`)

<!-- u 1a464a4756f3 | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
Forma de un solo argumento de `tab(plugin, id)`: gana una coincidencia
exacta de `data-nac-id` en el DOM. Si no, el runtime busca las
instancias cuyo id empiece con `id + "__"`:

<!-- u 2cae0a8b088f | 46 46 5.4.2 Strict id resolution (`tab`) | prose | prose -->
- 0 instancias calificadas y ningún id exacto -> `no_matching_instance`.
- exactamente 1 -> resuelve.
- >1 -> `ambiguous_tab` (pasá el id calificado completo).

<!-- u 9dd62e535c05 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | heading | heading -->
#### 5.4.3 Resolución estricta por etiqueta (`tab_by_label`)

<!-- u 6bd19a3dd928 | 47 47 5.4.3 Strict label resolution (`tab_by_label`) | prose | prose -->
`tab_by_label(plugin, label)` resuelve una etiqueta legible por una
persona a una pestaña, probando, en este orden: coincidencia exacta con
la etiqueta del manifiesto, coincidencia difusa o por subcadena en el
manifiesto, coincidencia exacta con el texto del DOM, coincidencia
difusa con el texto del DOM. Si cualquiera de esos niveles da más de
una coincidencia, lanza `NacError('ambiguous_label', ...)`; si ningún
nivel coincide, lanza `NacError('not_found', ...)`. El campo `reason`
del evento emitido registra cuál fue el nivel ambiguo
(`ambiguous_label_exact`, `ambiguous_label_fuzzy`,
`ambiguous_label_exact_dom`, `ambiguous_label_fuzzy_dom` o
`no_matching_label`).

<!-- u 4da1ef43f342 | 48 48 5.4.4 Error codes | heading | heading -->
#### 5.4.4 Códigos de error

<!-- u b30b09fb4fb9 | 48 48 5.4.4 Error codes | prose | prose -->
| `err.code` | Lo lanza | Significado |
|------------|-----------|---------|
| `no_matching_instance` | `click_by_verb` (calificador), `tab` | ningún elemento coincide con el calificador / id |
| `ambiguous_qualifier`  | `click_by_verb` | más de 1 elemento coincide con el calificador |
| `ambiguous_tab`        | `tab`           | más de 1 instancia calificada `id__` coincide |
| `ambiguous_label`      | `tab_by_label`  | más de 1 pestaña coincide con la etiqueta (en cualquier nivel) |
| `not_found`            | `tab_by_label`  | ninguna pestaña coincide con la etiqueta |

<!-- u 2eacef367ba7 | 49 49 5.4.5 The `err.candidates` shape | heading | heading -->
#### 5.4.5 La forma de `err.candidates`

<!-- u d9e50d2513fb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
Todo error de desambiguación lleva un arreglo `candidates`. Cada
candidato es exactamente:

<!-- u bc9f0faf0ccb | 49 49 5.4.5 The `err.candidates` shape | prose | prose -->
`nac_id` es el `data-nac-id` del elemento. `label` se resuelve
prefiriendo `aria-label`, después el `textContent` recortado (cortado a
120 caracteres), y si no, cayendo en el `data-nac-id`. La lista está
validada contra el DOM: nombra los elementos reales entre los que puede
elegir quien llama. `NacError` fusiona `candidates` dentro del `Error`
lanzado, así que `err.code`, `err.message` y `err.candidates` quedan
los tres cargados.

<!-- u 652f14fc6baa | 50 50 5.4.6 The `nac:disambiguation_requested` event | heading | heading -->
#### 5.4.6 El evento `nac:disambiguation_requested`

<!-- u 595fd49c77a0 | 50 50 5.4.6 The `nac:disambiguation_requested` event | prose | prose -->
Cada vez que una llamada de resolución estricta falla (ninguna
coincidencia O demasiadas), el runtime despacha un `CustomEvent`
`nac:disambiguation_requested` sobre `document` *además de* lanzar la
excepción. La emisión es de mejor esfuerzo: si el despacho falla, el
runtime lanza igual.

<!-- u e258631d1e18 | 51 51 5.4.7 How a caller disambiguates | heading | heading -->
#### 5.4.7 Cómo desambigua quien llama

<!-- u 4277d2b1e5ff | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
Con la lista de candidatos en mano (de `err.candidates` o de
`event.detail.candidates`), quien llama elige uno y vuelve a despachar
por cualquiera de estas vías:

<!-- u 874e8bd6dc4a | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
1. **El `nac_id` completo** -- `NAC.click(candidate.nac_id)`. Éste es
   el camino canónico de recuperación: el candidato ya lleva el id
   exacto.
2. **El `__suffix` anclado** -- pasale a `click_by_verb` el sufijo
   exacto de la instancia como calificador.
3. **`opts.qualifier_ordinal`** -- selección por posición entre los
   elementos que comparten el verbo (en orden del DOM).

<!-- u 830efd33c855 | 51 51 5.4.7 How a caller disambiguates | prose | prose -->
La referencia trabajada es `example-v24-disambiguation.php`; el
contrato está cubierto por `runtime/test/stage2-disambiguation.mjs` y
`runtime/test/stage7-strict-resolution.mjs`.

<!-- u 9a85added5a4 | 52 52 6. Events | heading | heading -->
## 6. Eventos

<!-- u 3a66eff18a73 | 52 52 6. Events | prose | prose -->
Toda acción emite un evento de finalización determinista. El
`NAC.click()` del runtime consulta ese evento y resuelve cuando se
dispara.

<!-- u 97fd131e3759 | 52 52 6. Events | prose | prose -->
| Rol | Evento de éxito | Evento de falla |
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
### 6.1 Forma del detalle del evento

<!-- u 963657156129 | 53 53 6.1 Event detail shape | prose | prose -->
El detalle de todo evento lleva el campo canónico de id, más `plugin`:

<!-- u 1c1a163a8447 | 54 54 6.2 Emitting from a host handler | heading | heading -->
### 6.2 Emitir desde un manejador del host

<!-- u e16fdbe62bd6 | 54 54 6.2 Emitting from a host handler | prose | prose -->
Un manejador de clic DEBE emitir el evento de éxito correspondiente
después de su efecto síncrono:

<!-- u 495a09517d94 | 54 54 6.2 Emitting from a host handler | prose | prose -->
Si el trabajo es asíncrono, emitir después de que resuelva. Si el
trabajo falla, emitir `nac:action:failed` con `{detail: {plugin,
action_id, error: <message>}}`.

<!-- u 6edbabccfab8 | 54 54 6.2 Emitting from a host handler | prose | prose -->
El runtime v2.2 va a proveer `NAC.bindAction(el, handler, ctx)`, que
envuelve a `addEventListener` y emite de manera automática.

<!-- u 7160fc51611b | 55 55 6.3 Why not use the click event itself? | heading | heading -->
### 6.3 ¿Por qué no usar el propio evento de clic?

<!-- u 1baa670f9949 | 55 55 6.3 Why not use the click event itself? | prose | prose -->
Un evento `click` del DOM se dispara antes de que corra el manejador.
El contrato de NAC3 necesita saber cuándo **terminó el efecto**, no
cuándo empezó el clic. De ahí la familia de eventos aparte.

<!-- u 8c146906a8b5 | 56 56 7. Provenance | heading | heading -->
## 7. Procedencia

<!-- u cda1f0fe1033 | 57 57 7.1 isTrusted | heading | heading -->
### 7.1 isTrusted

<!-- u ef353b56420d | 57 57 7.1 isTrusted | prose | prose -->
`event.isTrusted` vale `true` para los clics que inicia una persona
(mouse real, tecla real, activación desde un lector de pantalla) y
`false` para los clics sintetizados (`element.click()`, el
dispatchEvent de un MouseEvent construido a mano, automatización).

<!-- u a62b76a788d4 | 57 57 7.1 isTrusted | prose | prose -->
NAC3 DEBE exponer esto en `event.detail.is_trusted` dentro del evento
de éxito. Los hosts que ejecutan acciones sensibles por seguridad
(pagos, borrados) PUEDEN exigir `is_trusted === true` y rechazar los
clics sintéticos. La demo de referencia `example-v20-full.php` incluye
un par de botones (`v20_panel.istrusted_real` y
`v20_panel.istrusted_fake`) que demuestra la distinción.

<!-- u 99edfdf1816d | 58 58 7.2 HMAC-signed manifests | heading | heading -->
### 7.2 Manifiestos firmados con HMAC

<!-- u eaddcc19c68b | 58 58 7.2 HMAC-signed manifests | prose | prose -->
Un manifiesto PUEDE llevar un bloque `provenance`:

<!-- u a1e273bf09d9 | 58 58 7.2 HMAC-signed manifests | prose | prose -->
El runtime calcula el HMAC esperado sobre una serialización estable del
manifiesto (excluyendo la propia firma) y rechaza los manifiestos cuya
firma no coincide. Lo usan los despliegues multiinquilino para evitar
que un inquilino falsifique el manifiesto de otro.

<!-- u 42eadfcaf1d4 | 59 59 7.3 Threat model | heading | heading -->
### 7.3 Modelo de amenazas

<!-- u e7fda825444a | 59 59 7.3 Threat model | prose | prose -->
Mirá `SECURITY.md` para el modelo de amenazas completo. La versión
corta:

<!-- u e1934c89ce6b | 59 59 7.3 Threat model | prose | prose -->
- NAC3 no autentica al **usuario**. Ése es el trabajo de tu capa de
  autenticación.
- NAC3 autentica el **manifiesto** (HMAC).
- NAC3 distingue los clics reales de los sintetizados (isTrusted),
  así un host puede rechazar los segundos para los verbos sensibles.
- NAC3 no protege contra un agente malicioso que corre con el acceso
  del usuario. Ese agente puede hacer todo lo que puede hacer el
  usuario.

<!-- u 4f92477e8bbc | 60 60 8. Conformance levels | heading | heading -->
## 8. Niveles de conformidad

<!-- u f5b96249fe7b | 60 60 8. Conformance levels | prose | prose -->
Un nivel se escribe **NAC3 Conformance Level 1**, **2** o **3**. El
nombre de un nivel no es el nombre del protocolo: un validador, un
reporte o una afirmación de conformidad DEBE citar un nivel por el
identificador `nac3-conformance-level-<1|2|3>` publicado en
`api/latest/levels.json`, nunca por un nombre para mostrar. La sección
8.1 registra los nombres que estos niveles llevaban antes de 2.5.0.

<!-- u d73a01bfbec7 | 60 60 8. Conformance levels | prose | prose -->
Una página está en **NAC3 Conformance Level 1** si:

<!-- u c1930925a457 | 60 60 8. Conformance levels | prose | prose -->
- Todo widget clicable que un agente debería poder operar lleva
  `data-nac-id` y `data-nac-role`.
- Todo elemento con `data-nac-role="action"` dispara
  `nac:action:succeeded` después de su efecto -- **salvo cuando ese
  efecto es una navegación que descarga el documento**, donde no hay
  «después»: no queda nadie para emitir el evento ni nadie para
  escucharlo. Un elemento así PUEDE emitir ANTES de navegar, que es lo
  que le permite a un agente esperar una confirmación, y un validador
  DEBE reportar a los que no lo hacen como navegantes y no como
  fallidos. (Hasta la 2.6 este punto no traía la excepción, así que una
  página cuyas acciones son enlaces `<a href>` planos no podía
  alcanzar el nivel 1 en absoluto -- 31 de las 39 acciones de la
  portada de este mismo proyecto son esos enlaces. El validador de
  referencia ya los separaba y contestaba `unverified`; lo que faltaba
  era la frase. Auditoría N-38, cerrada en la 2.7.0.)
- La página registra al menos un manifiesto de plugin mediante
  `NAC.register()`.
- `NAC.click(id)` funciona para cada id anunciado.

<!-- u 8fea90259550 | 60 60 8. Conformance levels | prose | prose -->
Una página está en **NAC3 Conformance Level 2** si además:

<!-- u 5e795ab46846 | 60 60 8. Conformance levels | prose | prose -->
- Declara su superficie EXPLÍCITAMENTE en el manifiesto en vez de
  dejar que se infiera del DOM, en cualquiera de las dos formas
  publicadas: `elements[]` con un `role` en cada entrada, que es la
  forma canónica de la sección 4, o los arreglos heredados `tabs[]` /
  `fields[]` / `actions[]`. (Hasta la 2.6 este punto nombraba sólo los
  tres arreglos heredados, así que una página escrita como documenta la
  sección 4 fallaba el nivel 2 tal como estaba redactado -- incluida la
  portada de este mismo proyecto, cuyos dos manifiestos usan
  `elements[]`. Auditoría N-37, cerrada en la 2.7.0.)
- Provee `label_i18n` cubriendo las 10 locales de NAC3 para cada
  etiqueta que ve el usuario.
- Implementa las primitivas brownfield de v2.0: árbol de alcance,
  captura efímera, autoRegister.watch.
- Pasa `NAC.validate_global({probe: false})` con cero hallazgos de
  severidad `error`.

<!-- u f9a2abaf6fbe | 60 60 8. Conformance levels | prose | prose -->
Una página está en **NAC3 Conformance Level 3** si además:

<!-- u 31ae71ba8c81 | 60 60 8. Conformance levels | prose | prose -->
- Lleva manifiestos firmados con HMAC.
- Distingue `isTrusted` para los verbos sensibles por seguridad.
- Pasa `NAC.validate_global({probe: true})` con cero hallazgos.

<!-- u c76a5cbd0d90 | 60 60 8. Conformance levels | prose | prose -->
La línea de comandos del paquete NPM (`npx nac3 validate <url>`)
reporta el nivel más alto que alcanza una página. (El paquete publica
los binarios `nac3` y `nac`; los dos resuelven a la misma línea de
comandos.)

<!-- u 45c18bc89776 | 61 61 8.1 Historical level names (v2.5) | heading | heading -->
### 8.1 Nombres históricos de los niveles (v2.5)

<!-- u e497f12e1675 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
Antes de 2.5.0 los tres niveles se escribían `NAC-1`, `NAC-2` y
`NAC-3`. Esos nombres están a un guión de distancia del nombre del
protocolo, `NAC3`, así que "esta página es conforme a NAC-3" no se
podía distinguir de "esta página implementa NAC3", y un agente al que
le pedían reportar un nivel no tenía ninguna cadena sin ambigüedad para
reportar.

<!-- u 4da6a2838062 | 61 61 8.1 Historical level names (v2.5) | prose | prose -->
Los nombres viejos quedan legibles como alias históricos:
`api/latest/levels.json` publica cada uno como `legacy_display_name`
al lado del nivel al que pertenecía, así un documento escrito antes de
2.5.0 todavía se puede mapear a un nivel. NO son normativos. El texto
nuevo, la salida de los validadores y las afirmaciones de conformidad
usan el número de nivel o el identificador publicado.

<!-- u 25cf5f341851 | 62 62 9. Versioning | heading | heading -->
## 9. Versionado

<!-- u f434370102cd | 62 62 9. Versioning | prose | prose -->
NAC3 sigue semver:

<!-- u 21961e924493 | 62 62 9. Versioning | prose | prose -->
- Salto **mayor**: cambio incompatible en la API pública o en los
  formatos de cable. Quienes adoptan tienen que editar código.
- Salto **menor**: funcionalidad nueva, compatible hacia atrás. El
  código viejo sigue funcionando.
- Salto de **parche**: corrección de defectos, cambios sólo de
  documentación.

<!-- u 354961fe88c7 | 62 62 9. Versioning | prose | prose -->
Política de obsolescencia: una funcionalidad marcada `@deprecated` en
la versión `X.Y.0` no se quita antes de `(X+1).0.0`. Las notas de cada
versión documentan toda remoción de manera explícita.

<!-- u 6040a078d2c9 | 62 62 9. Versioning | prose | prose -->
La versión del paquete NPM espeja la versión de la especificación:
`@nac3/runtime@X.Y.Z` implementa NAC3 vX.Y, con Z revisiones de parche
encima. El ejemplo está escrito con marcadores a propósito: una versión
concreta en esta frase queda vieja en la versión siguiente, y este
documento llevaba `2.1.3` mucho después de que el paquete hubiera
avanzado.

<!-- u db4793e191d0 | 63 63 9.1 Prereleases and dist-tags | heading | heading -->
### 9.1 Preversiones y etiquetas de distribución

<!-- u c525c183f446 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
Una versión con cola de preversión (`-alpha.N`, `-beta.N`, `-rc.N`)
**no** es una versión publicada de esta especificación. Existe para
que un cambio se pueda ejercitar antes de prometerlo.

<!-- u 06f01c7dd1c2 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
- **`latest` apunta siempre y únicamente a una versión estable.** Un
  `npm install @nac3/runtime` sin etiqueta DEBE resolver a una versión
  sin cola de preversión. Quien adopta e instala lo que viene por
  omisión nunca recibe una preversión por accidente.
- **Las preversiones se publican bajo su propia etiqueta de
  distribución** (`alpha`, `beta`, `rc`). Sumarse es explícito: `npm
  install @nac3/runtime@alpha`.
- **Nada de lo que hay en una preversión es una promesa.** Cualquier
  superficie que aparezca en una puede cambiar o desaparecer antes de
  la versión estable que la lleve. Las garantías de estabilidad de la
  sección 10 y las garantías de códigos de hallazgo de la sección 12
  empiezan en la versión estable.
- **Las preversiones nunca se despublican** y nunca se re-etiquetan
  como `latest` de manera retroactiva. El registro de lo que se
  publicó queda legible.

<!-- u 5ff3ab15b820 | 63 63 9.1 Prereleases and dist-tags | prose | prose -->
La versión autoritativa del runtime de referencia es la constante
`NAC.version` de `js/nac.js`, y se publica como dato: `api/latest.json`
lleva un puntero `stable` y otro `prerelease` por separado (cualquiera
de los dos puede ser `null`), y todo artefacto publicado lleva su
propio campo `channel`. Un consumidor que necesita un contrato estable
lee un campo y rechaza, sin ninguna cadena de versión que parsear ni
ninguna etiqueta en la que confiar.

<!-- u 5f55983494b3 | 64 64 10. Validators | heading | heading -->
## 10. Validadores

<!-- u 2f3408ca1b03 | 65 65 10.1 Runtime: `NAC.validate_global()` | heading | heading -->
### 10.1 Runtime: `NAC.validate_global()`

<!-- u ace4de89e478 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
Recorre el DOM vivo + los manifiestos registrados y devuelve un
**objeto de canastos con nombre**: un canasto por condición, cada uno
un arreglo de hallazgos. Desde 2.5.0 cada hallazgo de cada canasto
lleva `code` y `severity`, así que una integración de CI puede frenar
por un código sin tener que parsear un mensaje:

<!-- u b70bb1413747 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
Los códigos, su severidad y qué hacer con cada uno se publican
como dato en `api/latest/findings.json`, bajo `global_buckets`. Los
códigos de hallazgo son estables entre releases de parche; códigos
nuevos sólo en saltos menores, y un código nunca se reutiliza para
otra condición (sección 12, promesa 4). Los cuatro últimos llegaron
en la 2.7.0 y sólo se reportan cuando se le pide al validador que
sondee.

<!-- u 192d0942f2ba | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**`gated` no es un canasto de hallazgos.** Un elemento que declara qué
lo abre está cumpliendo el contrato, no rompiéndolo, así que `gated`
queda afuera de `ok`, de `has_errors` y del umbral de "cero
hallazgos" del nivel de conformidad 3 (sección 8). Se reporta porque
un agente que lee un reporte de validación es justamente quien
necesita saber que un id que ve necesita que antes se abra un panel.

<!-- u ffa48b4fd1d1 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**La opción `probe` (2.7.0).** `probe: false` es el valor por omisión
y es todo lo que hacía la 2.5: comparar los manifests registrados
contra los ids presentes en el DOM, que es una comparación entre dos
listas. `probe: true` además pregunta si cada elemento declarado se
puede OPERAR, y esa pregunta es la que contestan los dos grupos
nuevos: `ambiguous` -- el mismo id en más de un nodo, así que
`find()` lo resuelve por orden del documento y reordenar el marcado
cambia lo que hace un agente -- y `unreachable` -- montado, pero
detrás de `aria-hidden="true"`, detrás de `inert`, o sin mostrarse,
que es exactamente lo que `NAC.click()` rechaza con
`NacError('hidden')`. Sondear lee el DOM y el estilo computado; no
hace clic en nada y no muta nada. Hasta la 2.6 el runtime de
referencia declaraba esta función SIN PARÁMETROS e ignoraba `probe`
por completo, así que el chequeo de nivel 3 de la sección 8 era el de
nivel 2 con un umbral más estricto en lugar de la inspección más
profunda que la frase sugiere (auditoría N-35, cerrada en la 2.7.0).

<!-- u ab93934bfc7f | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**Las versiones anteriores a 2.5.0 no adosaban ningún código a estos
canastos**, y esta sección describía un arreglo plano de hallazgos que
el runtime de referencia nunca devolvió (auditoría N-14, N-34).

<!-- u 656369a32729 | 65 65 10.1 Runtime: `NAC.validate_global()` | prose | prose -->
**Cambio de comportamiento en 2.5.0 (auditoría N-33).** Antes de 2.5.0
el recolector que está detrás de este validador leía únicamente los
grupos heredados del manifiesto (`actions`, `fields`, `tabs`, `kpis`,
`charts`, con clave `nac_id`) y nunca la forma canónica
`elements: [{ id }]` de la sección 4. Contra un manifiesto escrito de
la manera documentada, por lo tanto, reportaba `total_ids: 0`, listaba
cada elemento declarado como huérfano, no podía reportar un duplicado,
un id no montado ni una violación de convención en absoluto, y aun así
contestaba `ok: true`. De 2.5.0 en adelante lee las dos formas. Un host
que frenaba su CI con `has_errors` puede ver su primera falla después
de actualizar: eso es un verdadero positivo que siempre estuvo ahí, no
una regla nueva.

<!-- u 8cb460800177 | 66 66 10.2 CLI: `npx nac3 validate <target>` | heading | heading -->
### 10.2 Línea de comandos: `npx nac3 validate <target>`

<!-- u 5f1634cd35ad | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
Envuelve a `validate_global` más un lint estático de coherencia entre
el HTML y el manifiesto. Códigos de salida:

<!-- u 54affecdb5b9 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
- `0` -- ningún hallazgo de severidad >= al umbral configurado.
- `1` -- hay hallazgos.
- `2` -- el propio destino no se pudo cargar.

<!-- u 62c5dfe68407 | 66 66 10.2 CLI: `npx nac3 validate <target>` | prose | prose -->
Útil en CI: `npx nac3 validate ./dist/index.html --severity=error`. El
paquete expone la línea de comandos bajo dos nombres de binario,
`nac3` y `nac`; usá el que no choque con otra herramienta de tu PATH.

<!-- u 01fa36c8d26c | 67 67 11. The system around NAC3 | heading | heading -->
## 11. El sistema alrededor de NAC3

<!-- u 7ad464281bfd | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 es una capa de contrato. Para convertir una página conforme a NAC3
en una aplicación manejada por voz, hace falta además:

<!-- u 10116f319016 | 67 67 11. The system around NAC3 | prose | prose -->
1. **Una fuente de voz a texto** (el SpeechRecognition del navegador,
   la API de Whisper, etc).
2. **Un intermediario LLM** que toma el texto del usuario + la foto que
   da `NAC.describe()` de la página + una pista de i18n y emite
   acciones estructuradas: `[{kind: 'click', nac_id: 'X'}, {kind:
   'fill', nac_id: 'Y', value: 'Z'}]`. Ver `guides/LLM_WIRING.md`.
3. **Un cliente de chat** que sostiene la conversación y despacha las
   acciones. La referencia es `js/nac-chat-client.js`.
4. **Un destino de texto a voz** para las respuestas habladas (el
   SpeechSynthesis del navegador, ElevenLabs, etc).

<!-- u 400f6554acb4 | 67 67 11. The system around NAC3 | prose | prose -->
NAC3 estandariza únicamente la forma de entrada y salida del paso 2 (la
foto de `NAC.describe()` + la forma de las acciones). Los pasos 1, 3 y
4 quedan fuera de la especificación; se componen como cada uno quiera.

<!-- u 8fdddb8efd47 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | heading -->
### 11.1 Un asistente sin pantalla se rutea por el intermediario (v2.7)

<!-- u a1d3dbe29a30 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
Quien llama sin pantalla -- un IVR web, un asistente embebido en un
dispositivo, un ejecutor de voz sin ninguna página abierta -- usa las
mismas cuatro piezas. Cambian exactamente dos cosas, y ninguna es un
primitivo nuevo:

<!-- u 53c30ad543d7 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
1. **La entrada del paso 2 es el MANIFIESTO.** No hay página que
   fotografiar, así que la instantánea de capacidades es
   `NAC.describePlugin(slug)` más el estado declarado leído con
   `NAC.read` -- no `NAC.describe()`. Las etiquetas, las pistas, los
   parámetros y las unidades de 15.11 son lo que hace hablable esa
   instantánea, y por eso existen.
2. **El despachador usa `NAC.call` / `read` / `subscribe`** donde una
   página habría usado `click` / `fill` / `tab`. Cambia el verbo; el
   contrato no.

<!-- u 039f62950e37 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
La SALIDA del paso 2 no cambia: la misma forma de intención
estructurada. Los pasos 1 y 4 -- el reconocedor y el sintetizador --
siguen afuera de esta especificación, y esta sección no los trae
adentro.

<!-- u 2c54f0c053b4 | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
La aplicación del otro lado tiene que estar en el perfil sin pantalla
(sección 19) para que la llamada sea auditable: sin documento y sin
canal de eventos no hay nadie que reciba la fila de procedencia, y
19.4 niega antes que actuar sin testigo.

<!-- u 6e0906f8770c | 68 68 11.1 A screenless assistant routes through the intermediary (v2.7) | prose -->
Referencia: `demos/v27-headless-voice/voice-broker.mjs`, cuya cabecera
dice cuál de las cuatro piezas reemplaza un despliegue y cuál
conserva. La decisión del dueño D-26 (2026-11-25) escribió esta
puerta; existía antes, sin documentar.

<!-- u 9bd0d10006ac | 69 69 12. Stability guarantees | heading | heading -->
## 12. Garantías de estabilidad

<!-- u d448e3d3251d | 69 69 12. Stability guarantees | prose | prose -->
Lo que esta especificación promete:

<!-- u 299877632664 | 69 69 12. Stability guarantees | prose | prose -->
1. El conjunto de roles canónicos de la sección 1 no se va a encoger.
   PUEDEN agregarse roles nuevos en versiones menores.
2. La familia de eventos de la sección 6 no va a cambiar de nombre.
   PUEDEN agregarse eventos nuevos en versiones menores.
3. Los verbos de `NAC.click`, `NAC.fill`, etc., no van a cambiar de
   forma en versiones menores. PUEDEN aparecer campos opcionales
   nuevos en `opts`.
4. Los códigos de hallazgo de `validate_global` no se van a reutilizar
   para otras condiciones entre versiones menores. Desde 2.5.0 cada
   canasto de ese validador lleva un código, y todos se publican con su
   severidad en `api/latest/findings.json`: comparando dos versiones
   publicadas, un código reutilizado queda visible sin leer ningún
   fuente.

<!-- u 7401ca7e951e | 69 69 12. Stability guarantees | prose | prose -->
Lo que esta especificación NO promete:

<!-- u 0f44826d96f1 | 69 69 12. Stability guarantees | prose | prose -->
1. La redacción exacta de los mensajes de error (son cadenas del
   catálogo de i18n; las localizaciones pueden moverse).
2. La estrategia de DOM para encontrar los elementos (`querySelector`
   hoy; más adelante puede pasar a un índice más rápido).
3. La disposición interna de la caché de manifiestos. Tratá los
   manifiestos como de sólo escritura del lado del host, y de sólo
   lectura del lado del agente.

<!-- u a6934dd2b815 | 70 70 13. Open questions | heading | heading -->
## 13. Preguntas abiertas

<!-- u f9ce60b69c5c | 70 70 13. Open questions | prose | prose -->
Se registran **acá**, en esta sección. Una revisión anterior la titulaba
"Preguntas abiertas (registradas por separado)" y nunca decía dónde
quedaba ese "por separado"; no había ningún otro registro. Una pregunta
que llega a una decisión se va de la tabla de abajo y entra en la
sección a la que afecta. Una pregunta que se vuelve una propuesta
concreta recibe un RFC, y ésos están indexados en
[`rfcs/README.md`](rfcs/README.md), con el proceso en
[`CONTRIBUTING.md`](CONTRIBUTING.md).

<!-- u dcb4765e57ff | 70 70 13. Open questions | prose | prose -->
Cada fila lleva la versión en la que se evaluó por última vez, para que
quien lea pueda distinguir una pregunta viva de una abandonada.
**Ninguna fila lleva una versión objetivo**: una promesa con fecha que
pasa su fecha es peor que una sin fecha, que es el error que la sección
5 cometía con `payload_schema`.

<!-- u 7ba7f85b6358 | 70 70 13. Open questions | prose | prose -->
| Pregunta | Estado | Última evaluación | Cómo está |
|----------|-------|---------------|-----------------|
| ¿Debería `data-nac-role="navigation"` resolver alguna vez a una pestaña? | **DECIDIDO: no** | v2.5 | Decidido en 2.2.0 y exigido desde entonces: un id con prefijo `tab.` y rol `navigation` levanta `tab_id_manifest_role_drift`, y con `STRICT_VALIDATION` (por omisión `true` desde 2.3.0) `NAC.register` lanza. `tab_by_label` resuelve pestañas únicamente desde `m.tabs[]` y `elements[role=='tab']`. `navigation` es una región de referencia, nunca un panel conmutable. Ver las secciones 1 y 10. |
| ¿Debería `NAC.click()` aceptar ids relativos (por ejemplo `'./save'`)? | **ABIERTA, no implementada** | v2.5 | El resolvedor hace coincidir `data-nac-id` de manera exacta y acota por plugin: el activo, o el de `opts.plugin`. Esa acotación ya cubre el caso que la pregunta pedía (`NAC.click('save', {plugin:'invoice'})`), así que la presión por una sintaxis relativa es baja y no hay nada en curso. Decidirla implicaría agregar una gramática de rutas a la sección 2, donde los ids se declaran opacos para el runtime. |
| ¿Deberían los manifiestos soportar herencia / extensión entre plugins (un manifiesto base extendido por un inquilino)? | **ABIERTA, candidata para la próxima mayor** | v2.5 | No implementada. **No confundir con la sección 15**, el "contrato de extensión de plugin": eso se publicó en v2.5 y es un mecanismo de enrutamiento al backend (`registerPlugin` / `call` / `read` / `subscribe`), no herencia de manifiestos. La pregunta de acá es sobre un manifiesto que derive de otro, lo que toca las reglas de unicidad de id de la sección 2 y es la razón por la que queda reservada para una mayor. |
| ¿Debería formalizarse y activarse la exigencia de `payload_schema`? | **DECIDIDO: no -- queda informativo** | v2.7.0 | Decidido en la 2.7.0 (D-15), después de tres releases abierta y sin fecha. Tres razones, por peso. (1) Un agente no puede distinguir un host que valida de uno que no valida, así que un esquema que exigen ALGUNOS runtimes es peor que uno que no exige ninguno: el agente tiene que validar antes de enviar en los dos casos, que es lo que la sección 5 ya le dice. (2) Activar la exigencia volvería candidato al rechazo, al actualizar, a cada manifest que ya está en campo: el campo se aceptó y nunca se verificó desde la 2.3, así que el esquema de nadie tuvo que estar bien nunca. (3) La gramática es un subconjunto con forma de JSON-Schema justamente para que un runtime no tenga que traerse un validador; formalizarla deshace eso. Un host que quiere validar la carga lo hace en su escucha de `nac:action:requested`, donde además tiene el contexto de la aplicación que el esquema no tiene. |
| ¿Deberían los hallazgos de `validate_global()` llevar un código del catálogo publicado? | **DECIDIDO: sí, publicado en 2.5.0** | v2.5 | Cada ítem de cada canasto lleva `code` + `severity`, así que la promesa 4 de la sección 12 ahora cubre un conjunto real en lugar de uno vacío. Los cinco códigos se publican bajo `global_buckets` en `api/latest/findings.json`, y el generador los LEE de un caso de prueba que provoca cada canasto, en lugar de escribirlos a mano: la versión anterior escribía `code: null` para un canasto que llevaba código desde 2.5.0 y publicaba las dos afirmaciones en el mismo archivo. Construir ese caso de prueba es además lo que encontró la auditoría N-33: el validador no podía ver un manifiesto escrito en la forma canónica. Ver 10.1. |

<!-- u 1ba12333695c | 71 71 13.5 Governance | heading | heading -->
## 13.5 Gobernanza

<!-- u 091136995f4a | 71 71 13.5 Governance | prose | prose -->
Hoy NAC3 está tutelado por Yujin. La especificación, la documentación y
el runtime de referencia se publican todos bajo Apache-2.0. (El runtime
estuvo etiquetado como MIT en la era de dos repositorios anterior a
2.5; se armonizó a Apache-2.0 en todos los artefactos de NAC3 en la
consolidación del 2026-05-23. Ver `LICENSE` y `runtime/LICENSE`.)
Yujin se compromete a mover NAC3 a una fundación neutral (un grupo
comunitario del W3C, la Linux Foundation, o un organismo industrial
equivalente) si la adopción llega a justificar una gobernanza neutral.
Hasta entonces, los cambios de la especificación siguen el proceso de
RFC documentado en `CONTRIBUTING.md`, con un período de comentario
público de al menos 14 días para cualquier cambio que afecte la API
pública o los formatos de cable.

<!-- u fd9fc738b52c | 71 71 13.5 Governance | prose | prose -->
Para quienes adoptan: el licenciamiento uniforme bajo Apache-2.0
garantiza que la especificación y el runtime sobrevivan a cualquier
cambio en la situación societaria de Yujin. Podés bifurcar cualquiera
de los dos, correr cualquiera de los dos y publicar cualquiera de los
dos, hoy y después de que no estemos. Este documento registra el
compromiso para que el camino a esa supervivencia sea explícito y no
implícito.

<!-- u 4d62e1227df1 | 72 72 14. Reference implementation | heading | heading -->
## 14. Implementación de referencia

<!-- u 52d4fad55b7e | 72 72 14. Reference implementation | prose | prose -->
La implementación canónica es el runtime de referencia que se
distribuye como el paquete NPM `@nac3/runtime`. La fuente normativa de
la versión es la propia constante `NAC.version` del runtime, publicada
como dato en `api/latest.json` (ver la sección 9.1). Esta sección
deliberadamente no vuelve a declarar un número de versión: llevaba
`2.5.0-alpha.5` cuando el paquete ya se había movido, que es la misma
clase de defecto que los ejemplos viejos que se quitaron de las
secciones 5 y 9. Publica:

<!-- u 65f8174ff33b | 72 72 14. Reference implementation | prose | prose -->
- `js/nac.js` -- el runtime central: la API pública imperativa + de
  introspección de la sección 5 (click/fill/select/tab,
  click_by_verb/tab_by_label, invoke/utter, edit_field,
  setCapabilities, syncPlugin, request_authority/confirm_action,
  registerPlugin/call/read/subscribe, narrate/context/tree,
  expect/diff, describe, validate_global, ...). Publicado como la
  entrada `main`/`module`/`browser` del paquete (`dist/nac.mjs`).
- `js/nac-v2-extensions.js` -- las primitivas brownfield + de tabla de
  datos que se enganchan al mismo `window.NAC` después de que carga el
  núcleo: árbol de alcance, autoRegister, captura efímera, HMAC,
  atestación de isTrusted, catálogo de i18n (`t`/`locale`), y toda la
  familia `registerDataTable` / `dt_*` de tablas de datos (sección
  5.3). Publicado como `@nac3/runtime/extensions`
  (`dist/nac-v2-extensions.mjs`). El runtime central NO lleva la
  superficie `dt_*`; cargá este módulo para tenerla.
- `js/nac-chat-client.js` -- un cliente de chat de referencia que
  conecta voz + LLM + despachador. Publicado como
  `@nac3/runtime/chat-client`.

<!-- u 3267a25cd9bb | 72 72 14. Reference implementation | prose | prose -->
El paquete también expone una línea de comandos bajo los nombres de
binario `nac3` y `nac` (`dist/cli.js`, sección 10.2).

<!-- u ada8333c036b | 72 72 14. Reference implementation | prose | prose -->
Otras implementaciones son bienvenidas (Python para ejecutores de
automatización nativos, Rust para agentes embebidos, etc). La autoridad
es la especificación, no el código JS.

<!-- u 7f5696ea67d1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | heading | heading -->
## 15. Contrato de extensión de plugin -- superficies de canvas + API (v2.5, extendido en v2.6 y v2.7)

<!-- u 7d116da9b14a | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
Las secciones 1-14 suponen que la superficie relevante para el agente
es el **DOM**. Todo elemento direccionable tiene un atributo
`data-nac-id`, todo verbo se dispara a través de `el.click()`, toda
lectura de estado sale de `el.getAttribute(...)`. Eso funciona para las
aplicaciones cuyo armazón Y contenido viven en nodos del DOM.

<!-- u 0551bce3d392 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
No funciona para las aplicaciones donde parte de la superficie es
**canvas** (LibreOffice / Collabora Online, Figma, Excalidraw, Miro,
cualquier editor WebGL propio). El armazón puede seguir siendo DOM
(barras de herramientas, diálogos), pero los comandos a menudo
necesitan pasar por la propia API pública de la aplicación
(postMessage, el SDK de plugins, un puente de scripting), y el estado
puede no ser legible desde el DOM en absoluto.

<!-- u 72264fb0f469 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
v2.5 agrega un conjunto chico de primitivas que le permiten a un plugin
de NAC3 declarar su propio contrato de enrutamiento hacia esas
superficies. El runtime se mantiene agnóstico de cualquier aplicación
en particular: aprende a hablar con una únicamente leyendo el
manifiesto del plugin.

<!-- u a0c38306ba57 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
La v2.6 no agrega ninguna forma nueva de LLEGAR a una aplicación: los
backends de 15.4 ya cubren las que existen. Lo que agrega es la mitad
que faltaba para que un plugin viva en un repositorio propio -- cómo un
agente ENCUENTRA un plugin que no registró él (15.10) y ENTIENDE qué
reciben sus verbos (15.11), una fuente de eventos real que no es
postMessage (`emitter-listen`, 15.4), los dos alcances que le faltaban a
`sdk-call` (un objeto de API fuera de `window`, y argumentos
posicionales), una regla de falla cerrada para un observador que no
tiene nada que observar, y un espacio de códigos declarado para los
errores propios de un plugin (15.9). Un manifiesto escrito contra la
v2.5 no necesita cambios.

<!-- u eb9b5da3f8a1 | 73 73 15. Plugin extension contract -- canvas + API surfaces (v2.5, extended in v2.6 and v2.7) | prose | prose -->
La v2.7 tampoco agrega ningún primitivo, ni ningún campo de
manifiesto. Lo que agrega es 15.12: QUÉ superficie entra por cuál de
las tres puertas, y por qué -- para que un adoptante que llega con una
grilla virtualizada, un mapa, un reproductor, un PDF embebido o una
escena 3D encuentre su propio caso nombrado en vez de inferirlo del
silencio. Nada de lo que hace un manifiesto v2.5 o v2.6 cambia.

<!-- u 6d9a90384f28 | 74 74 15.1 Why a new primitive set | heading | heading -->
### 15.1 Por qué un conjunto nuevo de primitivas

<!-- u a7e9cf90c978 | 74 74 15.1 Why a new primitive set | prose | prose -->
El `NAC.click(id)` que sólo sabe de DOM no puede:

<!-- u 38b34f7795c3 | 74 74 15.1 Why a new primitive set | prose | prose -->
- Mandar un postMessage `Send_UNO_Command` a un iframe de Collabora en
  un sandbox.
- Llamar a `figma.currentPage.selection = [...]` dentro del sandbox de
  plugins de Figma.
- Invocar `excalidrawAPI.setElements(...)` sobre una ref de React.
- Leer si Negrita está activa en la selección actual de Collabora (la
  barra de herramientas lo refleja; el canvas lo esconde).

<!-- u 7495e48dfe8c | 74 74 15.1 Why a new primitive set | prose | prose -->
El arreglo **no** es extender `NAC.click` con heurísticas de detección
de backend. El arreglo es agregar un verbo explícito y agnóstico que
tome un slug de plugin y una ruta de verbo, y que deje que el
manifiesto del plugin declare cómo se enruta ese verbo.

<!-- u d450f22a1934 | 75 75 15.2 The primitives | heading | heading -->
### 15.2 Las primitivas

<!-- u 2eeaa810cab5 | 75 75 15.2 The primitives | prose | prose -->
- `registerPlugin(slug, manifest)` registra un plugin v2.5. Un mismo
  `slug` PUEDE aparecer tanto en el registro de manifiestos del DOM
  (sección 5) como en el registro de extensiones v2.5; los dos
  coexisten. Las llamadas de v2.5 resuelven únicamente por el registro
  v2.5.
- `call` invoca un verbo declarado. El enrutamiento lo elige el
  manifiesto, no el agente. Resuelve con lo que haya devuelto el
  backend (a menudo `undefined` / `{ok: true}`); rechaza con
  `NacError` si el verbo es desconocido, si el backend falla, o si la
  forma de la respuesta es inválida.
- `read` devuelve un valor de estado declarado. El runtime recorre la
  cadena de alternativas del estado en el orden declarado y devuelve la
  primera fuente que resuelve; rechaza sólo cuando fallaron todas las
  fuentes de la cadena.
- `subscribe` adosa una escucha a un evento declarado. Devuelve un
  identificador que quien llama le pasa a `unsubscribe` para limpiar.
  Los eventos PUEDEN estar respaldados por una fuente de eventos real
  aguas arriba o sintetizados por consulta periódica /
  MutationObserver: el manifiesto declara cuál.

<!-- u 7772ddc10dc0 | 75 75 15.2 The primitives | prose | prose -->
- `plugins()` devuelve un descriptor por cada plugin v2.5 registrado,
  ordenados por slug; `describePlugin(slug)` devuelve uno. Las dos son
  de solo lectura: el descriptor es una COPIA, así que quien llama no
  puede alcanzar el registro vivo a través de él (sec. 15.10).
- `registerApiHandle(name, obj)` publica un objeto de API bajo un nombre
  que un manifiesto puede referenciar con `handle`. El objeto en sí
  nunca entra al manifiesto -- los manifiestos siguen siendo JSON puro.

<!-- u 067147ad40b2 | 75 75 15.2 The primitives | prose -->
- `profile(slug)` contesta si un plugin registrado necesita un
  documento, MEDIDO de sus ligaduras y no de lo que declaró
  (sec 19.1). `setEventSink(fn)` instala el único canal que no es el
  DOM, así que la familia `nac:plugin:*` sobrevive donde no hay
  documento; `provenanceStatus()` informa qué canales están vivos y
  cuenta cada fila que no llegó a ninguno (sec 19.4). Las cuatro son
  SÍNCRONAS: leen o escriben estado local y no alcanzan ninguna
  superficie.

<!-- u 17248fa09724 | 75 75 15.2 The primitives | prose | prose -->
`call`, `read` y `subscribe` llegan a una superficie y por eso son
asíncronas (devuelven una Promise). `unsubscribe`, `plugins`,
`describePlugin` y el registro de handles solo tocan estado local y son
síncronas; `unsubscribe` además es idempotente.

<!-- u 3a61a03890f1 | 76 76 15.3 Plugin manifest shape | heading | heading -->
### 15.3 Forma del manifiesto de plugin

<!-- u 5420f520d0d4 | 76 76 15.3 Plugin manifest shape | prose | prose -->
Los manifiestos son JSON puro (sin callbacks de JS). Forge, Sumi y
cualquier herramienta futura los generan como dato; el runtime
interpreta los nombres de backend a partir de un vocabulario fijo.

<!-- u c81d6471a0ab | 76 76 15.3 Plugin manifest shape | prose | prose -->
Los verbos y los eventos tienen **exactamente una** ligadura. El
estado tiene un **arreglo ordenado** de ligaduras: el runtime recorre
la cadena en orden y devuelve la primera fuente que resolvió bien.

<!-- u 1d9c40764bd2 | 76 76 15.3 Plugin manifest shape | prose -->
`headless` (v2.7) también es opcional, y declararlo es la ÚNICA forma
de entrar al perfil de la sección 19 -- nunca se infiere. Cuando se
declara, cada ligadura se verifica contra el perfil en el momento del
registro (19.1); cuando está ausente, el manifiesto se comporta
exactamente como en 2.5 y 2.6.

<!-- u 7144328b4a20 | 76 76 15.3 Plugin manifest shape | prose | prose -->
Todo campo marcado como `v2.6` es OPCIONAL: un manifiesto escrito contra
la v2.5 sigue siendo válido sin cambios. Lo que no es opcional es estar
bien formado CUANDO se declara -- una `label` que no es una cadena, o
una entrada de `params` de un tipo fuera del vocabulario de arriba, se
rechaza en el momento del registro con `invalid` (sec. 15.11).

<!-- u 673180462720 | 77 77 15.4 Backend vocabulary | heading | heading -->
### 15.4 Vocabulario de backends

<!-- u 0adb57d301bd | 77 77 15.4 Backend vocabulary | prose | prose -->
| Tipo | Se usa para | Campos obligatorios |
|------|----------|-----------------|
| `postmessage` | Verbo: postear un mensaje a un iframe vía `postMessage`. | `target` (selector CSS del iframe al que se manda), `message` (la cadena MessageId), `values` (un objeto literal interpolado con los argumentos), `values_from_args` (arreglo opcional de claves de argumento que se reenvían tal cual) |
| `postmessage-listen` | Evento: escuchar un `MessageId` entrante específico en `window.message`. | `source` (selector CSS del iframe por el que se filtra el origen; si se omite, se acepta cualquier origen), `message` (el MessageId a hacer coincidir), `extract` (el DSL de extracción sobre los datos del mensaje) |
| `sdk-call` | Verbo o estado: llamar o leer una función / propiedad JS expuesta en `window` o en un handle de API registrado (un plugin de Figma, la API de Excalidraw, una instancia de mapa). | `path` (ruta con puntos, por ejemplo `figma.currentPage.selection`), `mode` (`assign` para fijar la ruta al valor de los argumentos, `invoke` para llamarla como función, `read` para devolver el valor que hay en la ruta) y, desde la v2.6: `handle` (opcional -- el nombre de un objeto registrado con `NAC.registerApiHandle`; la `path` se recorre contra ESE objeto en vez del objeto global, que es como se alcanza una API que nunca aterriza en `window`), `args_order` (opcional -- un arreglo de nombres de argumento que deletrea la lista de argumentos POSICIONALES, de modo que una firma como `map.setView(center, zoom)` se pueda expresar; sin él, el objeto de argumentos viaja como un único argumento, que es lo que hace todo manifiesto de la v2.5) |
| `script-bridge` | Verbo o estado: invocar el puente de scripting de una aplicación (el `CallPythonScript` de Collabora, el puente UNO de LibreOffice, Google Apps Script). | `bridge` (un identificador propio del backend, como `collabora.python`), `script` (identificador del script), `function` (nombre de la función a correr), `args` (objeto literal interpolado con los argumentos de la llamada), `response_match` (para estado: el MessageId de respuesta que hay que esperar), `timeout_ms` (opcional, por omisión 5000) |
| `dom-mirror` | Estado: leer de un elemento del DOM cuyo atributo / clase / texto espeja un estado interno del canvas (por ejemplo un botón de la barra de herramientas que se resalta cuando su formato está activo en la selección actual). | `selector` (selector CSS a consultar), `extract` (el DSL de extracción, ver 15.5) |
| `same-origin-window` | Estado: leer de `iframe.contentWindow.<path>` cuando el iframe es del mismo origen. El runtime detecta el origen cruzado y sigue a la siguiente alternativa. | `target` (selector CSS del iframe), `path` (ruta con puntos dentro de `contentWindow`) |
| `synthetic-mutation` | Evento: sintetizar un evento observando mutaciones del DOM sobre una o más fuentes de estado y volviendo a emitir cuando el valor observado cambia. | `observe` (arreglo de rutas de estado a vigilar; el runtime llama a `read` sobre cada una y las compara entre mutaciones), `throttle_ms` (opcional, por omisión 100), `root` (opcional, v2.6 -- un selector CSS de un contenedor a observar en vez de los propios nodos espejo; ver la regla de falla cerrada más abajo) |
| `synthetic-poll` | Evento: sintetizar un evento consultando periódicamente las fuentes de estado. | `observe` (arreglo de rutas de estado), `interval_ms` (por omisión 250) |
| `emitter-listen` | Evento (v2.6): escuchar una fuente de eventos REAL que no es postMessage -- un emisor de eventos JS que expone una librería (`map.on('moveend')`, `video.addEventListener('timeupdate')`, el `pagechanging` de pdf.js, el `onresult` de un reconocedor). | `event` (obligatorio -- el nombre del evento de la librería), `handle` (opcional -- un handle de API registrado sobre el que escuchar), `path` (opcional -- ruta con puntos hasta el emisor; se resuelve contra el handle cuando hay uno declarado, y contra el objeto global si no; omitirlo significa que el handle mismo es el emisor), `method` / `off_method` (opcional -- los nombres de los métodos de suscripción / desuscripción; cuando se omiten, el runtime detecta `on`/`off`, `addEventListener`/`removeEventListener` o `addListener`/`removeListener`, en ese orden), `extract` (DSL de extracción opcional sobre la carga que la librería le pasa al escucha), `observe` (arreglo opcional de rutas de estado: en vez de la carga cruda, el runtime vuelve a leer esos estados en el momento del evento y el callback recibe esa foto -- la forma útil para una superficie continua, donde el evento dice "se movió" y el estado dice hacia dónde) |

<!-- u c1e508051c97 | 77 77 15.4 Backend vocabulary | prose | prose -->
Cada backend DEBE estar implementado por el runtime como un
despachador autocontenido
(`dispatch(binding, args, context) -> Promise<value>`). Agregar un tipo
de backend nuevo a la especificación exige saltar la versión de la
especificación; los runtimes que ignoran los backends desconocidos
DEBEN rechazar los manifiestos que los declaran (no saltearlos en
silencio).
`emitter-listen` es la razón por la que este documento es 2.6 y no
2.5.3.

<!-- u 2e84755a3d23 | 77 77 15.4 Backend vocabulary | prose | prose -->
**Regla de falla cerrada para un observador que no tiene nada que observar (v2.6).**
`synthetic-mutation` resuelve cada ruta de estado observada al elemento
del DOM que selecciona su binding primario `dom-mirror`. Cuando un
selector no coincide con ningún elemento, `subscribe` DEBE rechazar con
`backend_target_missing`, nombrando las rutas de estado y los selectores
que no resolvieron. NO DEBE devolver un handle: una suscripción que no
observa nada se resuelve con éxito y después nunca dispara, que es
exactamente el daño silencioso que este protocolo existe para eliminar
-- y hasta la 2.5.2 eso es lo que hacía el runtime de referencia.

<!-- u dd34fa1bbdf2 | 77 77 15.4 Backend vocabulary | prose | prose -->
Un manifiesto cuyo nodo observado aparece y desaparece legítimamente --
la fila de una grilla virtualizada, que existe solo mientras está
desplazada dentro de la vista -- declara `root`: un contenedor que
SOBREVIVE al nodo. El runtime observa entonces ese contenedor con
`subtree: true` y vuelve a resolver los selectores en cada mutación, de
modo que una suscripción tomada mientras el nodo no estaba dispara
cuando el nodo se monta. `root` mismo tiene que resolver, por la misma
razón. Cuando una suscripción arranca sin nada legible y el estado
observado después pasa a ser legible, esa transición es en sí misma una
emisión: el paso de desconocido a conocido es el cambio que quien llama
está esperando. Mientras un estado observado no se puede leer no se
emite ningún evento, así que un manifiesto para el que la AUSENCIA es
significativa la declara como dato -- un extractor `present`, o un
binding de respaldo en la cadena.

<!-- u 269f89fd3507 | 78 78 15.5 Extractor mini-DSL | heading | heading -->
### 15.5 Mini-DSL de extracción

<!-- u d4919abaffe4 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
Los backends de estado y el backend de evento `postmessage-listen` a
menudo necesitan sacar un campo de un objeto más grande. El runtime
trae un DSL declarativo minúsculo para que los manifiestos sigan
siendo sólo JSON:

<!-- u edfb3ecdcba7 | 78 78 15.5 Extractor mini-DSL | prose | prose -->
| Sintaxis | Significado | Ejemplo de entrada -> salida |
|--------|---------|-------------------------|
| `field.path.to.value` | Recorrido de una ruta con puntos. | `{a:{b:1}}` con `a.b` -> `1` |
| `attribute:NAME` | Sólo DOM: leer `el.getAttribute(NAME)`. | `<i data-x="hi">` con `attribute:data-x` -> `'hi'` |
| `text` | Sólo DOM: leer `el.textContent`. | `<span>hi</span>` con `text` -> `'hi'` |
| `classList.contains:CLASS` | Sólo DOM: `el.classList.contains(CLASS)` -> booleano. | `<button class="active">` con `classList.contains:active` -> `true` |
| `value` | Sólo DOM: leer `el.value`. | `<input value="x">` con `value` -> `'x'` |
| `present` | Sólo DOM: devuelve `true` si el selector resolvió un elemento, y `false` si no. | el selector coincidió -> `true` |

<!-- u c21d2cceb93f | 78 78 15.5 Extractor mini-DSL | prose | prose -->
En v2.5 no se admite composición; un extractor es exactamente una de
las filas de arriba. Un manifiesto que necesite una transformación
compleja declara un `script-bridge` en su lugar.

<!-- u 8eaa22faba63 | 79 79 15.6 Fallback chain semantics for `state` | heading | heading -->
### 15.6 Semántica de la cadena de alternativas de `state`

<!-- u c1e30df97123 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
`state[path]` es un arreglo de ligaduras. `NAC.read(plugin, path)`
recorre el arreglo en orden. Para cada ligadura:

<!-- u 9b9d10966d70 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
1. El runtime invoca al despachador del backend.
2. Si el despachador resuelve con un valor (incluidos `false`, `0` y
   la cadena vacía, pero NO `undefined`), `read` devuelve ese valor.
3. Si el despachador rechaza, o resuelve con `undefined`, el runtime
   avanza a la ligadura siguiente del arreglo.
4. Si ninguna ligadura produjo un valor, `read` rechaza con
   `NacError('state_unreadable', ...)`, cuyo `err.attempts: [...]`
   lleva una entrada por cada backend intentado, con
   `{backend, reason}`.

<!-- u 68f0476ca245 | 79 79 15.6 Fallback chain semantics for `state` | prose | prose -->
Fundamento: la cadena codifica el orden de preferencia de quien
escribió el manifiesto. La fuente más rápida, más barata y más fresca
se declara primero; las alternativas degradan con elegancia. El runtime
nunca elige en silencio una fuente peor primero.

<!-- u ffedb5b06a01 | 80 80 15.7 Provenance for synthetic actions | heading | heading -->
### 15.7 Procedencia de las acciones sintéticas

<!-- u bc6190f2e478 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
Cada despacho de `NAC.call` emite un evento `nac:plugin:invoked` sobre
`document` después de que el backend devuelve. La carga del detalle:

<!-- u b527bd4cadd8 | 80 80 15.7 Provenance for synthetic actions | prose | prose -->
La misma forma para `nac:plugin:read` (después de un `read`) y para
`nac:plugin:event` (la re-emisión de un evento sintetizado). `source`
vale `'agent'` por omisión; los hosts que envuelven el runtime en una
interfaz de usuario PUEDEN cambiarlo con el mecanismo que ya existe,
`NAC.set_source(...)` (sección 7).

<!-- u 07f550e23dcf | 81 81 15.8 Worked example -- Collabora Writer | heading | heading -->
### 15.8 Ejemplo trabajado -- Collabora Writer

<!-- u cae1093b9441 | 81 81 15.8 Worked example -- Collabora Writer | prose | prose -->
El agente llama a `NAC.call('collabora.writer', 'uno.Bold')`; el
runtime enruta por el backend `postmessage` y postea
`Send_UNO_Command` al iframe. Para confirmar que el efecto ocurrió
(ver la sección 17), el agente llama a
`await NAC.read('collabora.writer', 'selection.isBold')`; el runtime
prueba primero el espejo de la barra de herramientas (rápido, gratis)
y cae en el puente de scripts de Python si el espejo no está
disponible. El agente nunca sabe ni le importa cuál fuente contestó.

<!-- u 35fc88c5f8c4 | 82 82 15.9 Errors | heading | heading -->
### 15.9 Errores

<!-- u 5eda63397d51 | 82 82 15.9 Errors | prose | prose -->
`NAC.call` / `read` / `subscribe` rechazan con un `NacError` cuyo
`code` es uno de éstos:

<!-- u 4e985b2669c3 | 82 82 15.9 Errors | prose -->
- `plugin_not_registered` -- el slug no tiene manifiesto v2.5.
- `verb_not_declared` -- la ruta del verbo no está en el manifiesto.
- `state_not_declared` -- la ruta del estado no está en el manifiesto.
- `event_not_declared` -- la ruta del evento no está en el manifiesto.
- `backend_unknown` -- el manifiesto declara un backend que el runtime
  no implementa. El manifiesto DEBE rechazarse en el momento del
  registro; este error sólo aflora si un runtime acepta un formato de
  manifiesto futuro que después no puede despachar.
- `backend_target_missing` -- el destino del backend (iframe, ruta JS,
  selector del DOM) no se puede encontrar.
- `cross_origin_blocked` -- se intentó un `same-origin-window` contra
  un iframe de origen cruzado.
- `state_unreadable` -- fallaron todas las ligaduras de una cadena de
  estado; ver 15.6.
- `timeout` -- un backend no respondió dentro de su `timeout_ms`
  declarado. El valor por omisión es **5000 para verbos y 5000 para
  lecturas de estado**, y un binding fija el suyo con `timeout_ms`.
  Hasta la 2.6 esta línea publicaba «1000 para lecturas de estado»,
  que ninguna release implementó nunca: el único backend que puede dar
  timeout (`script-bridge`) lee `binding.timeout_ms || 5000` y nunca mira
  quién lo llamó. Se
  corrige el texto y no el código (D-16): bajar a 1000 el valor por
  omisión de una lectura haría que un backend que contesta en 1.4 s
  empiece a dar timeout al actualizar, sin que cambie nada en el
  código del propio adoptante, y una lectura que falla más lento de
  lo anunciado cuesta latencia donde la otra dirección cuesta
  corrección.
- `invalid` -- la forma del argumento está mal (slug inválido,
  manifiesto mal formado en el momento del registro, etc).
- `no_document` (v2.7) -- se despachó un backend que alcanza su
  superficie A TRAVÉS del documento donde no hay documento: no hay
  página, no hay iframe, no hay selector que resolver. Lo levantan los
  seis backends de 15.4 que necesitan DOM y -- fuera de este contrato
  -- los primitivos del DOM de las secciones 1 a 14, que hasta la 2.6
  dejaban pasar un `ReferenceError` crudo. Ver 19.3.
- `provenance_unobservable` (v2.7) -- se alcanzó un plugin que declara
  `headless: true` donde su fila `nac:plugin:*` no puede llegar a
  ningún lado: no hay documento NI receptor de eventos. Se niega ANTES
  del efecto, porque una acción que nadie puede auditar es el daño
  silencioso que este protocolo existe para eliminar. Ver 19.4.

<!-- u 70f6361618ed | 82 82 15.9 Errors | prose -->
**El espacio de códigos de plugin (v2.6).** Los doce códigos de arriba
son todo el vocabulario del contrato, y son deliberadamente sobre el
RUTEO: dicen que el protocolo no pudo llegar, nunca por qué la
aplicación dijo que no. Un plugin que necesita un código propio --
`row_not_materialized` como algo distinguible de "esa fila no existe",
un documento bloqueado, una exportación que todavía se está
renderizando -- lo levanta bajo el prefijo reservado `plugin.`:

<!-- u e55e6c0fb293 | 82 82 15.9 Errors | prose -->
`NAC.call` y `NAC.subscribe` exponen ese código tal cual en `err.code`.
Un código que NO es ninguno de los doce NI está bajo el prefijo
`plugin.` se rechaza como `invalid`, con la cadena rechazada preservada
en `err.offending_code`: un código no declarado que viajó igual es
justamente la forma en que un vocabulario deja de ser un vocabulario. El
prefijo está reservado -- los códigos del contrato nunca lo van a
tomar, así que un código de plugin nunca puede chocar con uno futuro.

<!-- u 15fbbc821ab2 | 83 83 15.10 Discovery of the registry (v2.6) | heading | heading -->
### 15.10 Descubrimiento del registro (v2.6)

<!-- u a097aa2c62cf | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
Las secciones 15.2 a 15.9 exigen todas que quien llama ya conozca el
slug y la ruta. Hasta la 2.5.2 esa era la ÚNICA puerta: el registro lo
podían leer exactamente tres funciones (`call`, `read`, `subscribe`),
así que un agente que no había registrado el plugin él mismo no podía
enterarse de que existe. Leía el manifiesto del DOM (sección 5),
encontraba el chrome, y la superficie de canvas era invisible. Para una
superficie que no declara DOM en absoluto -- un plugin de solo voz --
no había absolutamente nada que encontrar.

<!-- u 09e09762d2d1 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
Reglas:

<!-- u 63aa5ffa5e9c | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
1. Las dos son SÍNCRONAS. Leen un objeto local; no se despacha nada a
   ninguna superficie, así que no hay razón para que un agente espere
   una ida y vuelta para saber qué hay.
2. El descriptor es una **copia**. Quien llama NO DEBE poder alcanzar
   el registro vivo a través de él y reescribir el ruteo de otro
   plugin.
3. Los verbos, las rutas de estado y los eventos vuelven ordenados por
   ruta, así que dos lecturas del mismo registro se pueden comparar
   byte a byte.
4. Un `label` / `hint` / `params` no declarado se lee como `null`,
   nunca como una clave faltante: quien lee no tiene que distinguir
   "ausente" de "no declarado".
5. `describePlugin` sobre un slug no registrado rechaza con
   `plugin_not_registered` (sec. 15.9).

<!-- u b5e736795954 | 83 83 15.10 Discovery of the registry (v2.6) | prose | prose -->
El descubrimiento es deliberadamente una lectura de lo que el
manifiesto DECLARA, no un sondeo de la superficie. Le dice a un agente
qué existe y cómo nombrarlo; si la superficie contesta hoy es para lo
que están `call` y `read`.

<!-- u b84b352e07b2 | 84 84 15.11 Self-description (v2.6) | heading | heading -->
### 15.11 Autodescripción (v2.6)

<!-- u 0a930197c2e8 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
La mitad DOM de este protocolo lleva un nombre humano y una lista de
campos tipada desde la v1 (`data-nac-label`, `data-nac-hint`,
`fields[]` con un tipo, sección 6). La mitad de plugin no llevaba
ninguno: un manifiesto declaraba DÓNDE rutea un verbo y nada sobre cómo
se llama ni qué recibe. En una superficie continua lo accionable ES el
argumento -- una coordenada y un zoom, un instante en una línea de
tiempo, una página y un campo de formulario, una pose en tres
dimensiones -- y nada declaraba su forma, su unidad ni su rango. Un
ejecutor de voz ni siquiera podía nombrar el verbo en voz alta.

<!-- u 522e41246c77 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
`label`, `hint`, `params` (verbos), `label` / `hint` / `unit` (estado y
eventos) cierran eso. Todos opcionales; todos se leen de vuelta por
15.10.

<!-- u 2f2e60b59631 | 84 84 15.11 Self-description (v2.6) | prose | prose -->
1. Un `label`, `hint` o `unit` declarado DEBE ser una cadena no vacía;
   si no, el manifiesto se rechaza en el momento del registro con
   `invalid`.
2. `params` DEBE ser un arreglo. Cada entrada DEBE llevar un `name`
   (único dentro del verbo) y un `type` de
   `string | number | boolean | object | array`. `required`, `unit`,
   `min`, `max`, `enum`, `label` y `hint` son opcionales, y se les
   verifica el tipo cuando están presentes. Cualquier otra cosa es
   `invalid`.
3. La etiqueta de una RUTA de estado es la primera que declara su
   cadena. Una ruta de estado es un valor con una lista ordenada de
   fuentes (sec. 15.6), así que se nombra una sola vez, por la fuente
   que la nombre.
4. `params` declara la forma del objeto `args` que recibe `NAC.call`.
   El runtime NO valida los argumentos contra él: la declaración existe
   para que un agente pueda componer una llamada y un ejecutor de voz
   pueda decirla, y una superficie que necesita que sus argumentos se
   hagan cumplir los hace cumplir donde aterrizan.
5. El runtime no traduce nada de esto. Una etiqueta se escribe en el
   idioma de la aplicación; un host que habla otro localiza en su
   propia capa (sección 4.3).

<!-- u a52fa1c39c18 | 85 85 15.12 Which surface enters by which door (v2.7) | heading | heading -->
### 15.12 Qué superficie entra por qué puerta (v2.7)

<!-- u 58d2df275836 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
Las secciones 15.1 a 15.11 dicen CÓMO un plugin alcanza una
superficie. Nunca dijeron QUÉ superficies se espera que traiga un
adoptante, así que un evaluador que llegaba con una grilla
virtualizada, un mapa, un reproductor de video, un PDF embebido o una
escena WebXR no encontraba su caso en ninguna de las dos listas -- ni
en lo que el protocolo cubre, ni en lo que declara fuera de alcance --
y tenía que adivinar. Adivinar a favor del protocolo es la dirección
cara: se descubre después de la migración, no antes.

<!-- u 89fb80dcb7f5 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
Esta sección es la respuesta, superficie por superficie. No agrega
ningún primitivo, ningún backend ni ningún campo de manifiesto: un
manifiesto escrito contra la v2.5 o la v2.6 no necesita cambios. Lo
que agrega es una puerta para cada superficie, y la razón.

<!-- u bc236975a142 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
Hay tres puertas y solo tres:

<!-- u aa7f88b00c42 | 85 85 15.12 Which surface enters by which door (v2.7) | prose | prose -->
- **DOM** (secciones 1-14). Lo accionable es un nodo; el nombre se
  resuelve consultando el documento.
- **Este contrato de extensión** (sección 15). Lo accionable no es un
  nodo, o la acción no es un clic. Un plugin declara el ruteo y el
  runtime se mantiene agnóstico de la aplicación.
- **Fuera de alcance**, declarado. La superficie queda nombrada como
  un límite publicado y el protocolo se niega en vez de degradarse. Un
  límite declarado es una virtud de un protocolo cuya afirmación
  entera es que no hace daño en silencio.

<!-- u 9ed5cfbcc3dc | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
| Superficie | Puerta | Dónde |
|---|---|---|
| Colecciones virtualizadas (react-window, TanStack Virtual, ag-grid) | contrato de extensión | 15.12.1 |
| Lienzos de mapa (Leaflet, Mapbox GL, Google Maps) | contrato de extensión | 15.12.3 |
| Reproductores alcanzables por script (Video.js, Plyr, la API del iframe de YouTube, un `<video>` o `<audio>` desnudo) | contrato de extensión | 15.12.4 |
| La barra de controles propia del navegador | fuera de alcance | 15.12.4 |
| PDF embebido en un visor basado en DOM (pdf.js y parientes) | contrato de extensión | 15.12.5 |
| PDF embebido en el visor interno del navegador | fuera de alcance | 15.12.5 |
| Escenas XR y 3D (WebXR, Three.js, Babylon, Unity WebGL) | fuera de alcance | 15.12.6 |
| Interfaces de sólo voz sin documento (un IVR web, un asistente sin pantalla, un dispositivo de voz) | contrato de extensión, en el perfil sin pantalla de la sección 19 -- y el intermediario de 11.1 | 15.12.7 |

<!-- u 8870dba27490 | 85 85 15.12 Which surface enters by which door (v2.7) | prose -->
La última fila es la que esta tabla no pudo llenar cuando se publicó,
y la razón por la que se llevó su propia decisión está en 15.12.7: no
era una pregunta de ruteo.

<!-- u 1b08735f2960 | 86 86 15.12.1 Virtualised collections | heading | heading -->
#### 15.12.1 Colecciones virtualizadas

<!-- u 89a7be5cbf1b | 86 86 15.12.1 Virtualised collections | prose | prose -->
La superficie más común del software de negocio, y la que hace que
este protocolo más se parezca a su propio enemigo: las primeras veinte
filas contestan, la fila 4000 no, porque el virtualizador nunca la
montó. Un nombre que funciona hasta que el usuario se desplaza es
exactamente el daño silencioso que NAC3 existe para eliminar.

<!-- u 381211d999de | 86 86 15.12.1 Virtualised collections | prose | prose -->
El ruteo no es la parte difícil -- un virtualizador tiene una API y
`sdk-call` la alcanza. La parte difícil es que en una colección
virtualizada LA IDENTIDAD SOBREVIVE AL NODO, mientras la sección 7
resuelve los nombres consultando el documento. Las reglas:

<!-- u a108628cc0c1 | 86 86 15.12.1 Virtualised collections | prose | prose -->
1. El nombre de una fila se deriva de su clave en los DATOS -- una
   clave primaria, un ordinal estable -- y nunca de su posición en
   pantalla. Un nombre que significa "la tercera fila visible" no es
   direccionable: después de un desplazamiento apunta a otra fila.
2. Los primitivos del DOM (sección 5) conservan su significado exacto.
   Con la fila desmontada, `NAC.find` no resuelve nada y `NAC.click`
   falla cerrado. Eso es correcto, y un runtime NO DEBE eludirlo
   desplazándose por su cuenta: mover la ventana del usuario para
   satisfacer una búsqueda es un efecto secundario que nadie pidió.
3. Alcanzar una fila que los DATOS tienen y el DOM no es una llamada
   de plugin, y el plugin DEBE distinguir las dos fallas con dos
   códigos propios (15.9):
   - `plugin.row_not_materialized` -- la fila existe en la colección y
     no está montada. Se puede reintentar después de materializarla.
   - `plugin.row_not_found` -- no hay tal fila. Reintentar no va a
     funcionar nunca.
   Un solo código para las dos es el defecto que esta regla prohíbe:
   con un código único un agente no puede distinguir "desplazate y
   probá de nuevo" de "detenete".
4. La materialización es un VERBO DECLARADO del plugin y el adoptante
   es su dueño, porque sólo el adoptante sabe qué contenedor se
   desplaza y qué API trae una fila. El verbo DEBE ser idempotente:
   pedir una fila que ya está en pantalla tiene éxito sin mover nada.
5. Una suscripción con alcance a una fila que no está montada es una
   elección declarada y nunca un accidente. Declarada SIN `root`, DEBE
   rechazarse con `backend_target_missing` (15.4): un handle que nunca
   dispara es una falla silenciosa con la forma de un éxito. Declarada
   CON `root` -- un contenedor que sobrevive a la fila -- se acepta y
   dispara cuando la fila se monta, y ésa es la forma que una colección
   virtualizada debería publicar.
6. Un nombre tomado mientras la fila estaba en pantalla y usado después
   de que se desmontó se comporta como dicen (2) y (3): el nombre sigue
   siendo válido, el nodo no, y la respuesta dice cuál de las dos cosas
   pasó.

<!-- u e76018f0da87 | 86 86 15.12.1 Virtualised collections | prose | prose -->
Plugin de referencia y recibo: `demos/v27-virtual-grid/`, 10,000 filas
sobre un virtualizador escrito a mano, manejado por
`scripts/run-demo-v27-virtual-grid.mjs`.

<!-- u df82cffa9cd1 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | heading | heading -->
#### 15.12.2 Las posiciones, los instantes y las áreas son argumentos, no nombres

<!-- u e7815238fc61 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
Tres superficies de la tabla -- los mapas, las líneas de tiempo de los
reproductores y las escenas 3D -- comparten un problema que no tiene
nada que ver con cómo se las alcanza: lo que el usuario quiere accionar
es UN PUNTO EN UN ESPACIO CONTINUO. "Centrá en Berlín." "Andá al minuto
cuatro." "Seleccioná todo lo que esté dentro de este radio." Un nombre
no puede decir eso, y esos puntos son infinitos, así que ningún
registro de nombres puede enumerarlos.

<!-- u 5d0b538d5da4 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
NAC3 NO agrega un esquema de direccionamiento continuo. Eso es una
decisión, no una omisión. El vocabulario es el que 15.11 ya publica:

<!-- u 6728245d35db | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
- El ELEMENTO se nombra: el mapa, el reproductor, la escena. Un id.
- La POSICIÓN es un ARGUMENTO de un verbo declarado -- tipado, con su
  unidad y su rango en `params` (15.11). `view.set` toma grados;
  `media.seek` toma segundos; un radio toma metros.
- Un agente compone la llamada a partir de esa declaración y nunca
  tiene que adivinar la unidad, que es toda la razón por la que existe
  `unit`.

<!-- u e5aba4edecf5 | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
**Confirmar un efecto sobre un valor que se mueve.** Las secciones 6 y
18 confirman una acción observando un cambio discreto. Un valor
continuo derrota eso: para cuando una lectura vuelve, el valor ya se
movió, así que la igualdad sobre un valor muestreado no es una
confirmación -- es una carrera que el protocolo perdería a sesenta
cuadros por segundo. El contrato:

<!-- u 717a747f285a | 87 87 15.12.2 Positions, instants and areas are arguments, not names | prose | prose -->
1. Si la superficie emite su propio evento de asentamiento --
   `moveend`, `seeked`, `ratechange` -- el plugin DEBE declararlo
   (`emitter-listen`, 15.4) y ESE evento es la confirmación. Es la
   forma preferida, porque la superficie misma dice cuándo dejó de
   moverse.
2. Si no emite ninguno, el verbo del plugin NO DEBE resolverse con una
   prueba de igualdad. Se resuelve una vez que su backend observó el
   valor pedido dentro de una TOLERANCIA que el plugin posee y declara
   en su propia documentación -- un salto se confirma dentro de un
   cuadro, no al microsegundo. La tolerancia le pertenece al plugin,
   nunca al runtime: el runtime no puede saber qué significa
   "suficientemente cerca" en una superficie de la que no sabe nada.
3. Un agente NO DEBE leer dos veces un estado continuo e inferir un
   efecto de la diferencia. Algo más pudo haberlo movido: el usuario,
   una animación, el reloj del medio.

<!-- u 3317dea36491 | 88 88 15.12.3 Map canvases | heading | heading -->
#### 15.12.3 Lienzos de mapa

<!-- u f38573b32e79 | 88 88 15.12.3 Map canvases | prose | prose -->
Un mapa real es MIXTO, y el límite publicado de canvas se lee como si
no lo fuera. Los controles -- los botones de zoom, el selector de
capas, el buscador -- son DOM común y están cubiertos por las secciones
1-14. Las teselas son siempre imágenes. Los marcadores son DOM en
Leaflet y píxeles en Mapbox GL o deck.gl. Así que "un mapa es canvas,
por lo tanto está excluido" es falso en las dos direcciones, y un
adoptante de Leaflet que leyó el límite y concluyó que su mapa estaba
cubierto por completo también tenía la respuesta equivocada.

<!-- u 7aefc4f180fe | 88 88 15.12.3 Map canvases | prose | prose -->
La puerta: los controles por DOM, todo lo demás por este contrato. La
vista se fija con un verbo cuyos `params` declaran grados y un nivel de
zoom (15.11), se lee de vuelta por una ruta de estado, y se confirma
con el `moveend` propio de la librería (15.12.2 regla 1). Los píxeles
no se leen nunca, y un marcador pintado dentro de un lienzo es
alcanzable sólo si la librería puede nombrarlo en su propia API -- que
es una declaración que le toca al plugin, no una promesa que este
protocolo haga por él.

<!-- u 251be4a9c6e3 | 88 88 15.12.3 Map canvases | prose | prose -->
Plugin de referencia y recibo: `demos/v26-leaflet-plugin/` contra
Leaflet 1.9.4, manejado por `scripts/run-demo-v26-leaflet-plugin.mjs`
-- una librería que este proyecto no controla y no puede ajustar si el
contrato no le calza.

<!-- u 40540a64315a | 89 89 15.12.4 Media players | heading | heading -->
#### 15.12.4 Reproductores de medios

<!-- u f717ea5d46ff | 89 89 15.12.4 Media players | prose | prose -->
Lo accionable en un reproductor es mitad botones y mitad un INSTANTE.
Los botones son DOM cuando el reproductor dibuja los propios; el
instante es 15.12.2. Dos casos, y la línea entre ellos no está donde un
adoptante la espera:

<!-- u 170d72d15e50 | 89 89 15.12.4 Media players | prose | prose -->
- **Un reproductor alcanzable por script** -- Video.js, Plyr, la API
  del iframe de YouTube, o un elemento `<video>` / `<audio>` desnudo --
  entra por este contrato. Un elemento de medios ES una API:
  `currentTime`, `playbackRate` y `textTracks` son programables, así
  que incluso un reproductor cuyos CONTROLES le pertenecen al navegador
  se puede manejar a través de su elemento.
- **La barra de controles propia del navegador** -- lo que pinta
  `<video controls>` -- queda fuera de alcance, por la misma razón que
  una raíz de sombra cerrada: la pinta el agente de usuario, no el
  documento. No expone ningún nodo, no puede llevar un atributo, y NAC3
  no lee píxeles. Un agente que pide el botón de pausa de la barra
  nativa no lo consigue. Consigue `media.pause` sobre el elemento, que
  es el mismo efecto por una puerta que existe.

<!-- u 7116480ea294 | 89 89 15.12.4 Media players | prose | prose -->
Los verbos declaran sus unidades: un salto toma segundos, una velocidad
toma un multiplicador, una pista de subtítulos toma una etiqueta de
idioma BCP 47. La confirmación usa los eventos propios del elemento --
`seeked`, `ratechange`, `cuechange` -- según 15.12.2 regla 1; un
reproductor que no emite ninguno cae en la regla 2.

<!-- u 2965b9078c8a | 89 89 15.12.4 Media players | prose | prose -->
Plugin de referencia y recibo: `demos/v27-media-player/`, manejado por
`scripts/run-demo-v27-media-player.mjs`.

<!-- u 34d6c2201305 | 90 90 15.12.5 Embedded PDF | heading | heading -->
#### 15.12.5 PDF embebido

<!-- u e5a271c2c169 | 90 90 15.12.5 Embedded PDF | prose | prose -->
La única superficie de la tabla cuya respuesta honesta depende del
VISOR y no del protocolo, así que recibe las dos mitades de la
respuesta en vez de un veredicto.

<!-- u 245dd2830a58 | 90 90 15.12.5 Embedded PDF | prose | prose -->
- **El visor interno del navegador** -- lo que da un `<embed>` desnudo,
  o un `<iframe>` apuntado a un `.pdf` -- queda FUERA DE ALCANCE. Es
  una superficie interna del agente de usuario: sin nodos, sin
  atributos, sin nada que un documento pueda marcar, y leerla
  significaría leer píxeles. Un agente que pide la "página 7" de ese
  visor recibe una negativa, no una adivinanza.
- **Un visor basado en DOM** -- pdf.js y sus parientes -- entra por
  este contrato. La página es un argumento con una unidad (`page`), no
  un nombre, según 15.12.2; la capa de texto es DOM de verdad; los
  campos de un AcroForm viven en el documento y no en la página, así
  que son alcanzables sólo a través de la API del visor y el plugin los
  declara uno por uno o no los declara.

<!-- u 442b8bbef951 | 90 90 15.12.5 Embedded PDF | prose | prose -->
Ninguna de las dos mitades promete OCR, inferencia de maquetación ni
lectura de píxeles. Un PDF que es el escaneo de un papel no lleva texto
que alcanzar, y ninguna puerta de este protocolo cambia eso.

<!-- u c74611798cf7 | 91 91 15.12.6 XR and 3D scenes | heading | heading -->
#### 15.12.6 Escenas XR y 3D

<!-- u f088bbd44442 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
Fuera de alcance, por su propio nombre, y NO como un caso especial de
canvas -- la razón es distinta y un adoptante merece la verdadera. Una
escena WebXR se pinta a través de WebGL, así que el límite de canvas
resulta contenerla, pero no son los píxeles lo que la hace
inalcanzable:

<!-- u c83f58d03992 | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
1. La unidad direccionable es una entidad con una pose y una
   orientación en tres dimensiones, ocluida por otras entidades. Un
   nombre no la ubica, y 15.12.2 declara que este protocolo no
   direcciona un espacio continuo.
2. No hay clic. La selección es mirada, agarre o mando, y tiene
   duración.
3. La escena se dibuja a 72 o 90 cuadros por segundo sin un evento
   discreto que diga que una acción ocurrió, así que la detección de
   efectos de la sección 18 no tiene dónde anclarse.

<!-- u 85ed56cedc5a | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
Tampoco hay un estándar con forma de DOM al que rutear: Three.js,
Babylon, A-Frame y Unity WebGL exponen cada uno un árbol de escena
distinto, y ninguno de ellos es el documento.

<!-- u e908f4c118df | 91 91 15.12.6 XR and 3D scenes | prose | prose -->
Si un adoptante trae un caso real, la puerta sería este contrato contra
el árbol de escena de un motor -- A-Frame, cuyas entidades son
elementos, es el blanco realista -- y ésa es una decisión futura, no una
promesa hecha acá. Gastar el presupuesto del protocolo en la superficie
más rara antes que en la más común (15.12.1) sería el orden equivocado.

<!-- u 7e4772ec0fe0 | 92 92 15.12.7 Voice-only interfaces, with no document at all | heading -->
#### 15.12.7 Interfaces de sólo voz, sin ningún documento

<!-- u 046b8111eb32 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Una interfaz de sólo voz no tiene nada que marcar: un IVR web, un
asistente embebido en un dispositivo, un ejecutor de voz sin ninguna
página abierta. Hasta la 2.7 este protocolo se hablaba POR voz sobre
un documento -- la voz era el canal de entrada y la página seguía
siendo la superficie.

<!-- u eac9131cfcfc | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Ésta era la única fila que la tabla 15.12 no pudo llenar cuando se
publicó, y no porque el ruteo fuera difícil. Pregunta si un MANIFIESTO
por sí solo alcanza para operar una aplicación, y las dos respuestas
posibles son dos definiciones de NAC3 que no pueden ser ciertas a la
vez: una capa de marcado de documentos, o un contrato sobre
capacidades cuya encarnación más común es un documento. La decisión
del dueño D-26 (2026-11-25) eligió la segunda y pidió que se
construyeran las dos puertas.

<!-- u 73024f87fc27 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Así que esta superficie entra por dos puertas a la vez, lo que no hace
ninguna otra fila de la tabla:

<!-- u 20bb2b419dae | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
- **El lado de la aplicación** entra por este contrato de extensión,
  en el **perfil sin pantalla** de la sección 19. El manifiesto es la
  superficie; cada ligadura la alcanza sin documento; y la procedencia
  que antes se desvanecía donde no había documento ahora viaja por un
  canal que no es el DOM.
- **El lado del agente** entra por el **intermediario** de la sección
  11.1. La instantánea de capacidades es el manifiesto y no una
  página, y el despachador llama a `call` donde una página habría
  llamado a `click`.

<!-- u 342643dd45a4 | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Lo que esto NO trae adentro es la voz. Un reconocedor y un
sintetizador están afuera de esta especificación (sección 11) y se
quedan afuera: un protocolo que prometiera transcribir estaría
prometiendo algo que no implementa, y la 15.12 existe para evitar
exactamente eso.

<!-- u 30aae91278ec | 92 92 15.12.7 Voice-only interfaces, with no document at all | prose -->
Plugin de referencia y recibo: `demos/v27-headless-voice/`, manejado
por `scripts/run-demo-v27-headless-voice.mjs` -- sin navegador, sin
red y sin micrófono, porque la ausencia de pantalla es la superficie
bajo prueba.

<!-- u f92a4c02f492 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | heading | heading -->
## 16. Navegación en árbol (v2.5 -- PUBLICADO en 2.5.0-alpha.5 / RFC V25-02)

<!-- u 7a50acadcc20 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
Primitivas de navegación jerárquica de comandos, para los flujos de
asistencia y los ejecutores de voz que necesitan describir qué pueden
hacer desde el foco actual.

<!-- u 726350183f41 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**Superficie de API:**

<!-- u c57b2345c081 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.context(plugin) -> { breadcrumb: [{nac_id, label}, ...] }`
  Sube desde `document.activeElement` por los elementos ancestros que
  llevan `data-nac-id`, y se detiene en la raíz del plugin. Devuelve
  una ruta de migas vacía si no hay nada con el foco dentro del
  plugin. El `label` de cada miga sale de `narrate` (sección 17).

<!-- u 9345bb2ecfe1 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `NAC.tree(plugin, rootId?) -> [{nac_id, label, opens?, leaf?}, ...]`
  Enumera los hijos direccionables INMEDIATOS de `rootId` (o de la
  raíz del plugin si se omite). "Inmediato" quiere decir que no hay
  ningún otro elemento con `data-nac-id` entre el punto de partida y
  el hijo. Para cada entrada:
  - `label` resuelto por `narrate`
  - `opens` espeja el atributo `data-nac-opens` cuando está presente
  - `leaf` vale `true` cuando `data-nac-leaf` está presente

<!-- u b19ace6221f6 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**Atributos para quien escribe:**

<!-- u 8c4475faabe9 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
- `data-nac-opens="<target-nac-id>"`: declara que este nodo abre o
  profundiza hacia el elemento identificado por el id destino. Les
  permite a los agentes seguir la cadena de navegación sin adivinar
  nombres.
- `data-nac-leaf`: marca terminal explícita; los agentes posteriores
  saben que no se puede profundizar más.

<!-- u 6a2e330ae9a8 | 93 93 16. Tree navigation (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-02) | prose | prose -->
**Errores:** `tree` devuelve `[]` para un rootId desconocido (vacío
silencioso, no un error). `context` siempre devuelve
`{ breadcrumb: [] }` para los plugins desconocidos.

<!-- u 7a9670811789 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | heading | heading -->
## 17. Etiquetas de asistencia (v2.5 -- PUBLICADO en 2.5.0-alpha.5 / RFC V25-03)

<!-- u e6e2f1eecf4e | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
Resolución canónica de etiquetas legibles por una persona. Una sola
función para los lectores de pantalla, el habla sintetizada, los
flujos de voz, los registros de auditoría y las superficies de
asistencia móviles.

<!-- u 2ee6d3c1ba46 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
- `NAC.narrate(plugin, nac_id) -> string | null`
  Devuelve `null` si no se puede encontrar el plugin o el nac_id. Si
  no, la etiqueta que sigue este orden estricto de prioridad:

<!-- u d1332c239eaf | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  1. **`aria-label`** -- la accesibilidad primero; se respeta salvo
     que sea sólo espacios.
  2. **el texto visible** -- el `textContent` del elemento, excluyendo
     cualquier subárbol anidado con `data-nac-id` (ésos tienen su
     propia resolución de narrate; se excluyen para que la salida
     hablada quede acotada).
  3. **`data-nac-label`** -- anulación explícita de quien escribe;
     sirve cuando el texto visible tiene glifos de iconos o claves de
     i18n.
  4. **el `nac_id` como último recurso** -- el peor caso; señala que
     "no se escribió ninguna etiqueta".

<!-- u ca12e3704975 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
  Los valores que son sólo espacios, en cualquier nivel, caen al nivel
  siguiente.

<!-- u 05527df57e48 | 94 94 17. Assistive labels (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-03) | prose | prose -->
**Validación:** `validate_global()` puede emitir advertencias en el
canasto `plugin_instance_violations` para los nac_id con forma ordinal
(`btn-1`, `btn-2`, ...) a los que les falta cualquiera de las
etiquetas de los niveles superiores.

<!-- u 8352032c85cd | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | heading | heading -->
## 18. Detección del efecto (v2.5 -- PUBLICADO en 2.5.0-alpha.5 / RFC V25-04)

<!-- u 229a636ff25c | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
Cierra la brecha del "daño silencioso": un agente confirma el EFECTO
de una acción, no apenas que el comando se emitió. Las dos primitivas
se componen con `NAC.read()`, así que funciona cualquier backend de
V25-01 (postmessage, sdk-call, dom-mirror, ...).

<!-- u fbede61e05ec | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.expect(plugin, statePath, value, opts?) -> Promise<value>`
  Consulta `NAC.read(plugin, statePath)` de manera periódica hasta que
  el comparador devuelve algo verdadero o hasta que vence el plazo.
  Resuelve con el valor resuelto; rechaza con
  `NacError('timeout', ...)` cuando vence.

<!-- u 2f8b051e6a19 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  Las fallas de lectura durante la consulta periódica se reintentan
  hasta que vence el plazo (se tratan como "todavía no observable", no
  como un error duro).

<!-- u 31222acebd2a | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
  Opciones:
  - `timeout_ms` (por omisión `5000`)
  - `poll_ms` (por omisión `100`)
  - `comparator` (por omisión `(cur, want) => cur === want`)
    Recibe `(current, expected)` y devuelve un booleano.

<!-- u bfe42d1abbb0 | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
- `NAC.diff(plugin, statePath, actionFn) -> Promise<{before, after, changed}>`
  Lee el estado, espera a `actionFn()`, vuelve a leer el estado.
  Devuelve las dos fotos y un booleano `changed` calculado comparando
  con JSON-stringify (así que `undefined` contra un valor también se
  marca como cambiado). Las fallas de lectura se colapsan a
  `undefined`.

<!-- u 261f5079717f | 95 95 18. Effect detection (v2.5 -- SHIPPED in 2.5.0-alpha.5 / RFC V25-04) | prose | prose -->
**Notas de composición:** `diff` captura únicamente la foto del
PRINCIPIO y la del FINAL; NO observa los estados intermedios de
adentro de la acción. Usá `expect` si lo que te importa es "el estado
pasa por algún valor específico en algún momento".

<!-- u 88a0b938d8fe | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | heading -->
## 19. Perfil sin pantalla -- el manifiesto como superficie (v2.7)

<!-- u 928d9c18c8e6 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
Las secciones 1 a 14 direccionan nodos. La sección 15 direcciona una
superficie que un nodo no puede alcanzar. Ninguna dice qué pasa cuando
no hay NINGÚN documento, y la 15.12.7 manda ese caso para acá.

<!-- u b153ee5f21b3 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
Esta sección no agrega ningún primitivo ni ningún backend. Lo que dice
es que el contrato de extensión YA es una interfaz de capacidades: un
plugin cuyas ligaduras alcanzan todas su superficie sin documento es
operable sin documento, y `plugins()` + `describePlugin()` son la
superficie de resolución, porque leen el manifiesto y nunca la página.
Lo que faltaba no era el ruteo. Era la declaración, las negativas, y
una cosa que de verdad no existía: un canal de procedencia que no sea
el DOM.

<!-- u fbfc9a592553 | 96 96 19. Headless profile -- the manifest as the surface (v2.7) | prose -->
**Qué decide esto sobre el protocolo**, porque las dos afirmaciones no
pueden ser ciertas a la vez: NAC3 es un contrato sobre CAPACIDADES. El
documento es su encarnación más común, la que escriben todas las
secciones anteriores a la 15, y la que un adoptante debería seguir
usando cuando hay página -- pero no es la definición. Un nombre se
resuelve contra lo que el contrato diga: un nodo, cuando hay
documento; una ruta declarada de verbo, estado o evento, cuando no.

<!-- u a674c817692d | 97 97 19.1 The profile is declared, and the predicate is mechanical | heading -->
### 19.1 El perfil se declara, y el predicado es mecánico

<!-- u 469670229052 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
Un manifiesto entra al perfil declarándolo:

<!-- u b882bf1557cc | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
De los nueve backends de 15.4, tres alcanzan su superficie sin
documento y seis no. Esto es una propiedad de lo que hace cada uno, no
una política:

<!-- u ec9fd021b8d2 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
| Backend | ¿En el perfil? | Por qué |
|---|---|---|
| `sdk-call` | sí | recorre una ruta con puntos sobre un handle de API registrado, o sobre el objeto global |
| `emitter-listen` | sí | se suscribe al emisor propio de la librería |
| `synthetic-poll` | hereda | vuelve a leer las rutas de estado que observa; sin DOM exactamente cuando todas lo son |
| `postmessage` | no | postea al `contentWindow` de un iframe que un selector CSS encontró |
| `postmessage-listen` | no | filtra `window.message` por ese mismo iframe |
| `script-bridge` | no | postea al `contentWindow` de un iframe que un selector CSS encontró |
| `dom-mirror` | no | lee un elemento del DOM que un selector CSS encontró |
| `same-origin-window` | no | lee dentro del `contentWindow` de un iframe |
| `synthetic-mutation` | no | observa mutaciones del DOM con un `MutationObserver` |

<!-- u 5b35c540a85e | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
Las reglas:

<!-- u 8a1e772fc399 | 97 97 19.1 The profile is declared, and the predicate is mechanical | prose -->
1. **El perfil nunca se infiere.** `headless` ausente significa afuera,
   que es todo manifiesto escrito antes de la 2.7. Declarado, DEBE ser
   un booleano: la cadena `"true"` es un error de tipeo que dejaría al
   plugin en silencio fuera del perfil al que quiso entrar, así que se
   rechaza y no se coacciona.
2. **Un manifiesto declarado se VERIFICA en el momento del registro.**
   `registerPlugin` DEBE rechazar con `invalid` cuando alguna ligadura
   necesita un documento, nombrando las que ofenden -- el runtime de
   referencia además devuelve la lista entera en `err.dom_required`. El
   adoptante se entera en el banco, no en un dispositivo sin pantalla.
3. **Una cadena de estado se verifica ENTERA, no en su primer
   eslabón.** Una cadena cuyo respaldo es un `dom-mirror` funciona en
   un navegador y se degrada a nada sin uno. Fuera del perfil eso es
   una cadena de respaldo legítima (15.6); dentro, es un error de
   declaración.
4. **`synthetic-poll` hereda la pregunta** de cada ruta de estado que
   observa, y una ruta observada que el manifiesto no declara se
   rechaza por sí misma: un sondeo sobre un estado no declarado
   resuelve y después nunca dispara, que es la forma de falla que la
   15.4 ya rechaza.
5. **`profile(slug)` contesta para CUALQUIER plugin registrado**,
   declarado o no, y separa las dos preguntas: `declared_headless` es
   lo que el manifiesto afirmó; `headless` es lo que miden sus
   ligaduras. Difieren cuando un manifiesto funcionaría sin página y
   nunca lo dijo, que es algo que a un agente le sirve descubrir.
6. **El descriptor lo lleva.** `plugins()` y `describePlugin()` exponen
   `headless`, así que un agente que descubrió un plugin no necesita
   una segunda llamada para saber si necesita página.

<!-- u ec19aff6b030 | 98 98 19.2 Resolution without a document | heading -->
### 19.2 Resolución sin documento

<!-- u daaf45759601 | 98 98 19.2 Resolution without a document | prose -->
El espacio de identificadores de este perfil son las rutas propias del
manifiesto -- verbos, estado, eventos. No hay atributos
`data-nac-*`, porque no hay dónde ponerlos.

<!-- u e6e17a367429 | 98 98 19.2 Resolution without a document | prose -->
Un agente, entonces, resuelve en tres pasos, y los tres ya existían:
`plugins()` para descubrir, `describePlugin(slug)` para leer la forma
(las etiquetas, las pistas, los parámetros y las unidades de 15.11 son
lo que la hace hablable), `call` / `read` / `subscribe` para actuar.
No hay instantánea de `describe()`, porque no hay nada que fotografiar:
el manifiesto ES la instantánea, y a diferencia de una página no
cambia mientras el agente la lee.

<!-- u 9933f1bcf7dd | 99 99 19.3 The DOM primitives fail closed | heading -->
### 19.3 Los primitivos del DOM niegan en cerrado

<!-- u 825fa3a1083b | 99 99 19.3 The DOM primitives fail closed | prose -->
Sin documento, los primitivos de las secciones 1 a 14 DEBEN negar con
`no_document` -- `find`, `click`, `fill`, `describe`, `narrate`,
`tree`, `context`, `validate_global` y cualquier otro que resuelva un
nombre consultando el documento. La negativa nombra la puerta que sí
existe (`call` / `read` / `subscribe`).

<!-- u 2634f287a6b2 | 99 99 19.3 The DOM primitives fail closed | prose -->
Dos notas, porque el comportamiento anterior era peor que inútil:

<!-- u e3670f12b4f6 | 99 99 19.3 The DOM primitives fail closed | prose -->
- Hasta la 2.6 esos primitivos lanzaban un
  `ReferenceError: document is not defined` crudo, desde la línea que
  tocara el documento primero. Eso no es un código contra el que un
  llamador pueda ramificar, y se lee como un bug del runtime en vez de
  como una negativa.
- `validate_global()` devolvía `{ok: true}` para un árbol que no
  existe. Un verde falso es peor que un choque: un paso de compilación
  podía reportar una página conforme donde no había página.

<!-- u 76d8e7cf4ac9 | 99 99 19.3 The DOM primitives fail closed | prose -->
Lo que esto NO cambia: importar el runtime donde no hay documento --
Node, un worker, una compilación SSR -- sigue soportado y sigue siendo
silencioso, como desde la 2.2.1. Sólo LLAMAR a un primitivo del DOM
niega, y niega por nombre.

<!-- u 5b328b845ae6 | 100 100 19.4 Confirmation and provenance without DOM events | heading -->
### 19.4 Confirmación y procedencia sin eventos del DOM

<!-- u 0d0942ab779e | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
La familia `nac:plugin:*` de 15.7 se despacha sobre `document`. Sin
documento, todas las releases hasta la 2.6 la perdían: el despacho
estaba dentro de un `try/catch`, la llamada reportaba éxito, y en
ninguna parte decía que se había tirado una fila. Una acción no
auditable es el daño silencioso que la sección 7 existe para eliminar,
y el runtime lo estaba cometiendo.

<!-- u 236c2060ddfe | 100 100 19.4 Confirmation and provenance without DOM events | prose -->
- **`setEventSink(fn)` instala un canal que no es el DOM.** El
  receptor recibe `{type, detail}` con los MISMOS nombres de tipo y
  las MISMAS formas de detalle que la familia del DOM: cambia el
  canal, no el contrato. Es ADITIVO -- donde hay documento los eventos
  siguen llegando a él, así que instalar un receptor para juntar un
  registro de auditoría no le quita nada a ningún consumidor
  existente.
- **Un receptor NO DEBE lanzar.** El efecto ya pasó cuando se emite la
  fila, así que un runtime NO DEBE deshacerlo y NO DEBE reintentar. Lo
  que le debe al llamador es la cuenta: una fila perdida por un
  receptor que lanza se informa en `provenanceStatus().sink_errors`.
- **Dentro del perfil, sin canal no hay llamada.** Cuando un plugin
  declara `headless: true` y no hay ni documento ni receptor,
  `call` / `read` / `subscribe` DEBEN negar con
  `provenance_unobservable` ANTES de despachar. La negativa nombra
  `setEventSink` como la salida.
- **Fuera del perfil, la pérdida se CUENTA.** Un manifiesto que nunca
  declaró el perfil conserva exactamente el comportamiento de la 2.6
  -- la llamada pasa y la fila se tira -- pero la pérdida cae en
  `provenanceStatus().dropped`. Contar es el piso; negar convertiría
  una actualización en un cambio rompedor para todo adoptante que hoy
  corre el runtime del lado del servidor.
- **La confirmación del efecto es otra vez la regla de 15.12.2.** El
  efecto de una acción se confirma con el evento propio de la
  superficie, por `emitter-listen`, o leyendo estado declarado con
  `expect` / `diff` (sección 18). Nunca con un evento del DOM: no hay
  ninguno.

<!-- u 8183dcfa95b6 | 101 101 19.5 What the profile does not promise | heading -->
### 19.5 Qué no promete el perfil

<!-- u f07821c994ac | 101 101 19.5 What the profile does not promise | prose -->
- **Nada de voz.** El reconocimiento y la síntesis están afuera de
  esta especificación (sección 11) y este perfil no los trae adentro.
- **Nada de transporte.** Un plugin sin pantalla no es
  automáticamente remoto. Cómo se alcanzan el agente y la aplicación
  -- en el mismo proceso, por un socket, a través de una cola -- es
  del adoptante, exactamente como era para una página.
- **No es un sistema de permisos**, por la misma razón por la que no
  lo es el perfil del DOM: un verbo declarado es una señal a nivel de
  intención y el servidor sigue autorizando cada llamada.
- **No dice que una aplicación de voz DEBA ser sin pantalla.** Una
  página que existe y está marcada es el caso común y el más barato.
  Este perfil es para el caso en que no hay ninguna página.

<!-- u 270cdfa98570 | 101 101 19.5 What the profile does not promise | prose -->
Plugin de referencia y recibo: `demos/v27-headless-voice/`, manejado
por `scripts/run-demo-v27-headless-voice.mjs`. Agenda un turno de
punta a punta en un proceso sin `document` y sin `window`, cargando el
runtime desde la entrada publicada del paquete; el recibo de una
corrida sin pantalla es una transcripción y una traza de auditoría, no
una captura.

<!-- u c48006682db5 | 101 101 19.5 What the profile does not promise | prose -->
*Este documento es la especificación canónica de NAC3 v2.5. Las
secciones 0-14 están sin cambios respecto de la v2.4 estable. Las
secciones 15-18 se publican en v2.5; la sección 19, en v2.7. Las ediciones de este archivo
constituyen cambios de la especificación y exigen un RFC; ver
`CONTRIBUTING.md`.*
