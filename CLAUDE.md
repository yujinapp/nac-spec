# nac-spec / NAC3 — arranque de sesión (know-how para IA coding)

Este archivo lo lee cualquier IA coding (incluido Yujin Forge) al **empezar** una sesión
sobre este repositorio, antes de tocar nada. Existe para que el contrato de convivencia y
el mapa operativo del sistema **no dependan de que alguien se acuerde** de leerlos.

Es la fuente de verdad **operativa** (qué es este sistema, cómo se entrega, dónde está cada
cosa). La narrativa de cómo se llegó a cada decisión vive en el registro de pendientes de
Forge y en los documentos de la toma (sección 4). **Si algo acá contradice al código, gana
el código** — y este archivo se corrige en el mismo commit (regla 4).

---

## 0. El contrato de convivencia — lectura obligatoria

**`docs/WORKING_AGREEMENT.md`.** Define cómo se trabaja sobre este sistema: diecisiete
reglas —las once del método y las seis que este sistema se ganó— y las decisiones del
dueño que no se reabren. **Aceptado completo por el dueño el 2026-10-30**: no quedan
propuestas, rige entero. **Se lee antes de la primera acción de la sesión**, no cuando
surge la duda.

Las cuatro que más se incumplen, resumidas para que no haya excusa de no haberlas visto —
el texto que rige es el del contrato, no este resumen:

* **Alcance exacto (3).** Ni más ni menos de lo pedido. Lo que se ve de paso se registra
  como pendiente con su evidencia; no se arregla de paso.
* **Nunca reportar como hecho algo no verificado (5).** Todo reporte se parte en tres y las
  tres se nombran: **verificado** (se corrió, se leyó, se reprodujo, con recibo),
  **creído** (se asume) y **punto ciego** (lo que este trabajo no puede ver).
* **No se reescribe (7).** Nada que no se haya pedido se refactoriza, y ningún módulo se
  reescribe, por más mejorable que parezca. Este sistema está publicado y tiene adoptantes:
  "lo mejoré" y "lo rompí para un adoptante" son el mismo cambio visto de dos lados.
* **El comportamiento actual es la especificación (10).** Una diferencia entre lo que el
  código hace y lo que el texto normativo dice es una **discrepancia que decide el dueño**,
  no un bug que se arregla en silencio. Se trae **en el momento**, de a una.

---

## 1. Qué es este sistema (y qué no)

NAC3 es un **protocolo** y su **presentación web**. No es un proyecto nuevo: ya está
publicado, ya tiene adoptantes, y cada cambio sale a producción.

* **La versión se declara una sola vez:** la constante `version:` del export `NAC` al final
  de `js/nac.js` (en el árbol `2.11.2`, especificación `2.11`; lo último **publicado a npm**
  es `2.11.2`, publicado el 2026-12-02 00:30:13 UTC con la etiqueta `latest` y
  verificado de vuelta desde el registro: 29 de 29 archivos idénticos al árbol de *esa*
  versión, 0 líneas distintas. La `2.11.2` **salió por las dos puertas** la medianoche del
  2026-12-02, y es la primera que sale **sin mano humana en ninguna de las dos**. Todo lo demás la **deriva** o la
  **declara**, y un gate
  rechaza el build si alguien discrepa (`npm run check:version`). Subir la versión = editar
  ese archivo y correr los generadores; nunca escribirla a mano en otro lado.
* **La `2.9.1` es un PATCH de seguridad y de negaciones, y salió entera de una revisión
  adversarial de la `2.9.0` --- decisión del dueño, 2026-11-28** (D-35, textual: *"Abre un
  pending de cada hallazgo y arreglalos todos"*). Nueve hallazgos, nueve arreglos, **ninguna
  capacidad nueva y ningún cambio de vocabulario**: no se agregó, quitó ni renombró un rol,
  un evento, un atributo ni un campo de manifiesto. Lo único que suma a la API es
  `NAC.documentPrimitives()`, que **reporta una declaración**. Los dos de seguridad tenían
  PoC corrido antes del arreglo y lo tienen después como rojo: `edit_field` armaba su título
  con `innerHTML` y **ejecutaba el `nac_id`** (XSS almacenado por el camino feliz del
  contrato, porque un id armado desde datos de usuario es el patrón que el spec pide), y el
  interop mandaba **el bearer del host a la URL que elegía el peer**. Lo demás son negaciones
  donde había un crash: la **19.3 se aplica ahora a la familia completa** --- medido, 69 de
  los 151 exportados seguían muriendo con un `ReferenceError` crudo sin documento, y uno de
  ellos, `wait_for`, **se llevaba el proceso** desde un timer que ningún `catch` alcanzaba ---
  y **todo `nac_id` se escapa antes de entrar a un selector** (59 interpolaciones, un solo
  productor). Dos cosas que conviene no perder: el texto normativo **no se tocó** (hoy el
  código hace lo que la 19.3 ya decía, así que extenderlo fue cumplirla, no reescribirla), y
  el candado de higiene **dejó de saltear `scripts/`**, que se publica entero --- si
  `scripts/` debería publicarse sigue siendo otra pregunta, abierta. Cada arreglo trae su
  candado, y los dos de seguridad su mutación roja en la cadena
  (`e2e/injection-surfaces-check.mjs`, Chromium real: el modo de falla del XSS era invisible
  para la batería porque el shim del DOM **no tiene `innerHTML`**, así que la asignación
  nunca parseaba marcado y 39 suites verdes no podían verlo).
* **El inglés manda.** `SPEC.md` es el texto normativo. Las nueve traducciones viven en
  `i18n/<lang>/` y se regeneran en cada versión; los **identificadores no se traducen**
  (nombres de atributos, verbos, números y direcciones son idénticos letra por letra).
  **El alcance de la regla del 100% es el texto normativo y las guías**
  (decisión del 2026-11-27 bajo delegación, `docs/DISCREPANCIES.md` D-04): los
  documentos secundarios de `i18n/<loc>/docs/` están **congelados como están** y
  son desparejos a propósito --- medido ese día: de las diez familias públicas por
  nueve idiomas, 59 de 90 casillas existen, y árabe falta en las diez. No es deuda
  silenciosa por dos razones que conviene no perder: ninguna página **ofrece** un
  documento en un idioma en el que no existe (las banderas de la portada apuntan
  solo a `i18n/<loc>/SPEC.html`, y las páginas de documento no llevan selector ni
  `hreflang`), y `scripts/check-tree-links.mjs`, que está en la cadena, **rechaza**
  un árbol donde una página nombre un archivo que no existe --- hoy: 333 páginas,
  1790 referencias, todas resuelven. Un pedido de completar `i18n/<loc>/docs/` al
  100% no contradice nada --- es trabajo que se puede pedir --- pero no es deuda
  pendiente.
* **El nombre público es `nac-spec`; el protocolo se llama NAC3** (decisión del dueño,
  2026-11-07, `docs/DECISIONS.md` D-07, textual: *"nac-spec como nombre público. Paquete
  sigue nac3"*). La vidriera --- descripción del repositorio, etiquetas, `keywords` de npm,
  prosa de presentación --- dice `nac-spec`, que es por donde la gente lo busca; el texto
  normativo sigue diciendo NAC3. **El paquete (`@nac3/*`) y los identificadores
  (`data-nac-*`) no se renombran**: npm no renombra --- se publica otro nombre y se deprecia
  el viejo, y los dos quedan para siempre --- y los identificadores son 631 archivos que el
  `SPEC.md` declara idénticos letra por letra en las nueve traducciones. Un pedido de
  renombrar el paquete o los identificadores contradice una decisión del dueño y se le trae
  antes de ejecutarlo. Dato que conviene no perder: los atributos se llaman `nac`, **no**
  `nac3`, así que la colisión del nombre NAC3 con el compilador de ARTIQ/M-Labs no los toca.
* **Qué superficie entra por qué puerta --- decisión del dueño, 2026-11-25** (D-25,
  textual: *"aplica toda tu recomendación a cada superficie. Adelante"*). El reparto vive
  en **`SPEC.md` 15.12** y es normativo: grillas virtualizadas, lienzos de mapa y
  reproductores alcanzables por script entran por el **contrato de extensión** (los tres
  con plugin de referencia y recibo corrido); los controles nativos del navegador, el
  visor de PDF del navegador y **XR/3D** quedan **fuera de alcance, declarados** en la
  portada; y los agentes por captura de pantalla no son una superficie sino el camino que
  compite, así que se los enfrenta con una **comparación medida**
  (`npm run bench:screenshot`, datos crudos en `bench/screenshot-vs-protocol.json`).
  **No agrega ningún primitivo ni campo de manifiesto.** Un pedido de cubrir XR, el visor
  nativo o los controles nativos contradice esta decisión y se le trae al dueño antes de
  ejecutarlo; el candado es `scripts/check-surface-doors.mjs` con su rojo
  `scripts/test-surface-doors.mjs`.
* **La séptima superficie entra por DOS puertas --- decisión del dueño, 2026-11-25**
  (D-26, textual: *"Haz los dos por favor."*, cerrando PND-103). Las interfaces de **sólo
  voz** eran la fila que D-25 dejó abierta, y no por ruteo: preguntaban si el manifiesto
  por sí solo alcanza para operar una aplicación. **Sí alcanza**, y eso decidió el
  encuadre: **NAC3 es un contrato sobre capacidades, y el documento es su encarnación más
  común, no su definición** --- las tres frases de la portada que lo definían como marcado
  del DOM se reescribieron en los diez idiomas, y el candado **rechaza** un árbol que
  traiga cualquiera de las tres de vuelta. La aplicación entra por el **perfil sin
  pantalla** (`SPEC.md` **19**, `headless: true`, opt-in y nunca inferido) y el agente por
  el **intermediario** (`SPEC.md` **11.1**). Lo que de verdad faltaba eran dos defectos del
  runtime publicado, los dos medidos antes de escribirlos: sin documento la procedencia se
  **perdía en silencio** (hoy hay un segundo canal, `NAC.setEventSink`, y lo que no llega a
  ninguno se **cuenta**) y un primitivo del DOM se rompía con un `ReferenceError` en vez de
  negar por nombre (hoy `no_document`; `validate_global()` devolvía `{ok: true}` para un
  árbol que no existe). Recibo: `demos/v27-headless-voice/`, **35 de 35 en un proceso sin
  `document` ni `window`**, y `runtime/test/headless-profile.mjs`, 74 aserciones con 13
  mutaciones rojas. Un pedido de hacer el perfil automático (inferirlo en vez de
  declararlo) o de traer el reconocimiento de voz adentro de la especificación contradice
  esta decisión.
* **El vocabulario es cerrado, tiene 70 palabras, y desde la 2.8.0 tiene una puerta ---
  decisiones D-27 y D-28, 2026-11-25; las cinco últimas son de la 2.9.0.** Hasta la 2.7 el texto normativo declaraba **20
  roles** y el árbol usaba **67**: 52 estaban en uso y declarados en ninguna parte, y eso
  no era cosmético --- `click()` elige el evento que espera según el rol, y un rol
  desconocido caía a la familia `action`, esperaba cinco segundos y reportaba que el
  widget no había confirmado. Hoy la sección 1 declara **78 roles**, la 1.5 declara
  **7 alias** (una ortografía que alguna vez funcionó sigue funcionando), la 6.4 nombra
  los **133 eventos** que el runtime emite y los **53 roles sin evento de finalización**, y `NAC.register_role()` (sección 1.4) deja a
  una página declarar un rol propio sin tocar el protocolo. Dos candados lo sostienen:
  `check-role-registries.mjs` enfrenta los **nueve** lugares donde vive el vocabulario de
  roles ---cada uno apareció midiendo, no razonando: el quinto porque el contrato publica
  la lista leyéndola del `Set` del runtime mientras el lint valida contra la tabla del
  texto; el octavo y el noveno llegaron con la **2.9.0** (PND-152), y el octavo es el que
  más tardó en aparecer porque es el más obvio: **el marcado que el sitio sirve**. Ninguno
  de los siete anteriores lo leía, y el día que se corrió el validador publicado sobre el
  árbol entero había **45 677 elementos en 526 páginas** con un rol que la sección 1 no
  declaraba ---las cinco palabras de documento (`heading`, `list-item`, `code`,
  `code-inline`, `note`) que un solo productor pintaba en cada página, incluidas las diez
  copias del texto normativo. El noveno enfrenta la lista **en prosa** de la 6.4, que está
  escrita a mano y con el número en palabras. Y
  `check-event-vocabulary.mjs` enfrenta los eventos en las dos direcciones. Los dos con
  su rojo. Un pedido de **cambiar** el significado de un rol canónico, renombrar un evento
  publicado o rechazar un alias contradice D-28; **agregar** vocabulario no lo contradice,
  eso es justamente lo que D-27 habilitó.
* **La 2.10.0 son ocho palabras y una puerta --- decisión del dueño D-36, 2026-11-28**
  (textual: *"Ahora arregla todos los pending"*, que delegó los tres pendientes que
  esperaban su palabra). Las ocho son **la hoja que le faltaba a una familia que el
  texto normativo ya tenía declarada**, y cada fila de 1.2 trae su medición: `cell` y
  `column-header` (había `data-table` y `row`, y `dt_set_cell()` nombra la celda desde
  la 2.1 --- o sea que la implementación leía un concepto que el vocabulario no podía
  nombrar), `menu-item` (había `menu`, y 113 entradas del árbol estaban escritas como
  `option`, cuya definición dice *dentro de un campo*), `image` (había `avatar`, que es
  una imagen especializada), `form`, y las tres anotaciones que un agente lee **antes**
  de operar un control: `badge` (256 apariciones contra 5 `status` declarados),
  `tooltip` y `progress`. Siete son de sólo lectura y una se opera (`menu-item`
  responde con el contrato `action`, igual que `button` desde la 2.7). **Un candidato se
  rechazó y está escrito en el texto normativo para que no se reabra como descuido:**
  `validation-message`, porque la palabra para eso es `feedback` y `read_feedback()` ya
  la consume. Y la puerta es `NAC.declare_completion_event(role, events)`
  (`SPEC.md` **1.4.1**): de los 70 roles de la 2.9, 24 tenían evento de finalización y
  46 no, y cinco de esos 46 se clickean en cualquier aplicación real (`row`,
  `list-item`, `menu`, `chart-point`, `timeline-item`) --- un agente pagaba los cinco
  segundos completos y recién entonces recibía el rechazo. El rechazo era **correcto**:
  el protocolo no tiene evento para la selección de una fila, y declararlo en el texto
  habría sido el defecto peor (un evento que el documento nombra y el runtime no emite
  es lo que `check-event-vocabulary.mjs` refusa en su segunda dirección). El que sabe
  es el anfitrión, así que ahora lo declara. **Nada queda obsoleto y ningún
  comportamiento por omisión se movió**: un anfitrión que no declara nada obtiene la
  conducta de la 2.9, mensaje de vencimiento incluido --- que ahora además nombra la
  puerta. Recibo: `runtime/test/declare-completion-event.mjs`, 70 chequeos con siete
  mutaciones rojas plantadas en los bytes del runtime.
* **Y la 2.10.0 también declara el vocabulario de ATRIBUTOS, que nunca había tenido
  sección --- decisión del dueño D-37, 2026-11-29** (textual: *"hazlos"*, sobre los dos
  pendientes que la ronda de D-36 abrió midiendo). La sección 1 declara el vocabulario
  de roles desde la v1; los `data-nac-*` no tenían ninguna, y el texto normativo
  nombraba **once** en prosa de paso mientras el runtime leía **cuarenta y cuatro** y
  escribía otros siete. `SPEC.md` **2.5** declara los 51, partidos como el código se
  puede confrontar: 2.5.1 los que lee, 2.5.2 los que sólo escribe (reservados).
  **Declara conducta existente y no cambia ninguna.** Dos cosas que conviene no perder.
  La primera: de esos once, **uno estaba mal** --- `data-nac-hint`, que 15.11 nombra
  desde la 2.6, **nunca existió** en el runtime en ninguna versión (`git log -S` vacío);
  el atributo que sí existe es `data-nac-a11y-hint`, que el texto no nombraba nunca, así
  que un adoptante que seguía el documento no obtenía nada. Se corrigió **el documento**
  (regla 10), no el runtime. La segunda: el contrato publicado traía `roles[]` con **95
  entradas para 78 distintas** --- `option` y `menu-item` tres veces cada uno --- porque
  su productor leía el `Set` con un regex ciego a comentarios, y **ningún candado lo
  vio** porque el chequeo sólo afirmaba que cada rol publicado está *declarado*, y un
  duplicado lo está. Hoy hay un solo extractor de literales
  (`scripts/runtime-literals.mjs`) importado por los tres consumidores, y el vocabulario
  de atributos tiene su candado en las dos direcciones
  (`scripts/check-attribute-registries.mjs`, rojo de 17 casos). Un pedido de que el
  runtime **deje de leer** un atributo de 2.5.1 contradice esta decisión: declarar no
  cambia conducta, dejar de leer sí, en 44 lugares de un runtime publicado.
* **La 2.11.0 es la fila que le faltaba a la tabla de puertas, y una convención
  para enumerar el interior de un lienzo --- decisión del dueño D-38, 2026-11-29**
  (textual: *"1) el lienzo de dibujo entra por el contrato de extensión y la tarjeta
  de la portada se reescribe en diez idiomas. Avanza con todo el plan"*). La sección
  15 se llama *"canvas + API surfaces"* y su motivación nombra Excalidraw desde la
  2.5; la tabla de 15.12 tenía ocho filas y **ninguna** era un editor de dibujo,
  mientras el rol `canvas` afirmaba que 15.12 le había asignado una puerta. Ahora son
  **dos filas**, que es la forma real de la decisión: los **objetos** de un lienzo
  entran por el contrato de extensión, y el **raster** ---leer el mapa de bits, OCR
  sobre él, apuntar por píxel--- queda **fuera de alcance, declarado**. Eso cerró las
  dos discrepancias abiertas del día (D-21 y D-22) por la misma salida, y la punta que
  cedió fue la de la portada: la tarjeta de límites decía *"el dibujo no [se puede
  nombrar]"* en diez idiomas y hoy dice cuál es el límite de verdad. Lo que lo hace
  posible es **el índice del interior** (`SPEC.md` **15.12.8**): una ruta de estado
  `objects.index` con identidad, nombre, clase y caja por objeto, dos negaciones
  separadas (`plugin.object_not_found` contra `plugin.object_offscreen`, la misma
  distinción que 15.12.1 hace entre una fila que no existe y una que no está pintada),
  y la identidad sacada **de los datos y nunca de la pantalla**. **No agrega ni un
  primitivo, ni un backend, ni un campo de manifiesto** --- es una convención sobre lo
  que 15.2 a 15.9 ya definen, y 15.4 declara que agregar un backend subiría la versión
  del mecanismo. Dos recibos contra librería que no controlamos, los dos en la cadena:
  `demos/v29-excalidraw-canvas/` (Excalidraw 0.17.6 real; el agente **dibuja** un
  diagrama de doce objetos y después cambia color, tamaño, posición, etiqueta y
  selección de lo que dibujó --- **47 de 47**, y en cada corrida se afirma que con doce
  objetos en el tablero el editor aporta **cero** nodos direccionables al DOM) y
  `demos/v29-chartjs-canvas/` (Chart.js 4.4.7 real, **26 de 26**). Dos cosas que
  conviene no perder, las dos medidas construyendo: Excalidraw publica su cambio como
  **callback de prop y no como emisor**, así que la fachada del adoptante lo convierte
  en un `EventTarget` y el manifiesto lo escucha declarativamente; y `updateScene`
  aplica la escena de inmediato pero el **estado de la aplicación** ---scroll y
  selección--- recién en el próximo render, así que un `select` emitido justo después
  de un `scroll_to` leía el scroll anterior y reportaba un éxito invisible. Lo que
  15.12.8 **declara en vez de arreglar**: `narrate`, `tree` y `context` siguen ciegas
  al interior de un plugin, y el recibo lo mide.
* **La `2.11.1` es un PATCH que no cambia ninguna conducta: corrige un documento y un
  campo que un recibo reportaba mal --- decisiones del dueño D-39 y D-40, 2026-11-30**
  (textual: *"PND-176 la linea en la entrada. OK. PND-179 publicar los dos campos"*). No
  agrega, quita ni renombra un primitivo, un rol, un evento, un atributo ni un campo de
  manifiesto; una página escrita contra la `2.11.0` se comporta idéntico. **D-39** cierra
  lo que nunca se había confrontado: el changelog de la cabecera de `js/nac.js` cita el
  texto normativo por número de sección y **18 de sus 19 referencias nombran un encabezado
  que `SPEC.md` ya no tiene**. El caso que decidió la salida es `sec 3.1`, citado cinco
  veces: lo que la entrada de la v1.9.0 llamaba así vive hoy en la 17 y, desde la 2.10, en
  la 2.5 --- **una referencia vieja apuntando a dos de hoy**, así que renumerar no sería
  corregir un índice sino reescribir un registro histórico, que es lo que la errata de D-28
  decidió no hacer. Las entradas se quedan y el changelog lo **declara en su entrada**, y
  eso viaja en el paquete: un adoptante que lee la cabecera del runtime que instaló se
  entera de por qué una referencia no resuelve, en vez de descubrirlo contra el documento.
  **D-40** arregla el plugin de referencia de 15.12.8: `object.label` escribía una etiqueta
  y `objects.index` la devolvía **distinta**, porque Excalidraw re-maqueta el texto al ancho
  de su caja y guarda la forma maquetada en `text` mientras lo tipeado queda en
  `originalText` --- el verbo reportaba ok y el índice contestaba una cadena que el agente
  nunca escribió. Ahora el índice publica **los dos campos** y `label` lleva el dato. Qué de
  los dos alimenta el **nombre** no es preferencia: la regla 3 de 15.12.8 dice que la
  identidad sale de los datos y nunca de la pantalla, así que el nombre derivado lee lo
  tipeado --- leer la forma maquetada haría que el nombre automático de un objeto dependa
  del ancho de su propia caja la primera vez que una palabra sola sea más ancha que la caja.
  Dos cosas que conviene no perder. La primera, medida construyendo: el editor **no
  reemplaza** el espacio donde corta, le **agrega** un salto, así que las dos formas no se
  derivan una de otra por ninguna regla que a un agente se le pueda contar. La segunda: lo
  que apareció midiendo D-39 es una población **distinta** --- 57 referencias en comentarios
  **vivos** del cuerpo de `js/nac.js`, que no son históricas y las sigue un lector del
  fuente de hoy. No se arreglaron (son 22 decisiones sobre el texto normativo): quedan en
  **PND-181** y **ratcheadas** por `scripts/check-changelog-references.mjs`, que refusa la
  58va y refusa también que el número baje sin actualizarse. Recibos: el demo de Excalidraw
  pasó de 47 a **52 de 52** en Chromium real, cinco de ellas sobre este defecto y la primera
  afirmando que el editor de verdad partió el texto (una etiqueta que entrara en la caja no
  afirmaría nada), con las dos mitades del arreglo revertidas en los bytes del plugin y las
  aserciones nuevas en rojo (3 de 52, después 2 de 52).
  **Y la poblacion se re-midio el 2026-12-01, bajando por un defecto del candado y no
  del arbol: son 16 secciones distintas sobre 51 apariciones, no 22 sobre 57.** Seis de
  las 22 **no citaban al texto normativo**: dicen `RFC sec 5.9`, `RFC sec 8.2`,
  `RFC V24-04 sec 5.5` y tres mas, y las seis resuelven contra `docs/RFC_V24-04.md`, con el
  titulo de la seccion siendo el tema exacto del comentario que tiene al lado. El candado
  las atribuia a `SPEC.md` y las reportaba como defecto; hoy una cita se clasifica por el
  token que esta **inmediatamente antes** de `sec` ---y tiene que ser ahi y en ningun otro
  lado, porque la linea `v2.5 / RFC V24-01: ... (spec sec 7.4)` menciona un RFC y cita al
  spec---. Esa ronda midio ademas las dos poblaciones que el item declaraba sin contar, y
  las dos trajeron hallazgo: los tres archivos companeros del runtime tienen **una**
  referencia que no resuelve (`sec 18.4`), y **`SPEC.md` se cita a si mismo 123 veces y
  dos no resuelven** ---las dos nacidas con el vocabulario de atributos de la 2.10, y las
  dos nombrando justo los dos numeros que el runtime cita mas (`3.1` y `7.4`)---. Lo mas
  filoso es que **cuatro de las 51 no son comentarios sino mensajes que el runtime le
  entrega a un adoptante**: `duplicate_plugin_no_instance_id` dice *"Per SPEC sec 7.4"*,
  `drag_type_unknown` dice *"is not in the v1.9 registry (sec 13.4.1)"* y
  `skip_without_reason` dice *"(sec 3.1, v1.9)"*, los tres emitidos por
  `NAC.validate_global()` ---no por el lint del CLI, que tiene sus propios chequeos--- y
  presentes en las tres entradas del paquete y en cada camino inmutable desde la 2.5.0. Y lo que explica que ninguna lectura sea
  mecanica: **la `SPEC.md` de la linea v1.x nunca existio en este repositorio** ---la
  historia arranca en la v2.2--- y `git log -S` sobre `SPEC.md` devuelve cero commits para
  15 de los 16 numeros. El candado ratchea hoy **ocho** poblaciones, con 13 conductas en
  su rojo y cuatro mutaciones medidas (quitar la clase RFC, o dejar de medir una poblacion
  nueva, pone en rojo exactamente el caso que la cubre). Nada se arreglo: el detalle y las
  tres opciones estan en `docs/DISCREPANCIES.md` **D-23**, que **la 2.11.2 cerro** --- ver
  el punto siguiente.
* **La `2.11.2` es un PATCH que no cambia ninguna conducta de maquina: corrige a donde
  manda el codigo publicado a un lector, y a cuatro adoptantes --- decision del dueno D-41,
  2026-12-01** (textual: *"Todo de acuerdo con tu recomendación. Procede"*, cerrando
  **PND-181** y **D-23**). No agrega, quita ni renombra un primitivo, un rol, un evento, un
  atributo, un campo de manifiesto **ni un codigo de hallazgo**; lo unico que un consumidor
  puede notar es el **texto** de cuatro mensajes. **La regla que rige desde hoy:** una cita
  **viva** ---un comentario al lado del codigo de hoy, un mensaje que el runtime emite, una
  referencia cruzada de `SPEC.md`--- nombra su seccion por **titulo** y el numero la
  acompana (`SPEC "Event detail shape" (6.1)`), y donde el texto normativo **no tiene**
  seccion para eso, la cita **lo declara** en vez de apuntar a un numero. Lo que decidio
  contra re-numerar no fue un argumento sino una medicion: las **dos** citas muertas de
  `SPEC.md` **consigo mismo** nacieron con el vocabulario de atributos de la **2.10**, un
  mes antes de encontrarse ---el numero es la parte que se podre, y re-numerar deja el arbol
  correcto hoy y la decimoseptima cita muerta en el proximo bump. Se corrigieron **54**
  referencias en tres poblaciones, y **21 de ellas declaran un hueco** porque el concepto
  que nombran no aparece ni una vez en el texto normativo (el buffer de replay, el registro
  de tipos de arrastre, `recommended_remediation`, la bandera `undoable`, el preflight
  ARIA, las utilidades de test harness, el reset de un plugin y `system_map_layers()`):
  **ninguna cambio de conducta**, y una cita que declara un hueco es cierta donde un numero
  muerto era falso --- ademas de volver las ocho capacidades **contables**, que es el mismo
  movimiento de 15.12.8. Lo que le da urgencia a un PATCH son **cuatro** de las 51 que no
  eran comentarios sino **texto que el runtime le entrega a un adoptante**
  (`duplicate_plugin_no_instance_id`, `drag_type_unknown` x2, `skip_without_reason`,
  los cuatro de `NAC.validate_global()`), que mandaban a una seccion inexistente en **cada
  version publicada desde la 2.5.0**; el campo `code` de cada hallazgo **no se toco**
  (promesa 4 de la seccion 12). Dos cosas que conviene no perder. La primera, medida antes
  de elegir el orden: **ninguna** asercion de la cadena compara el texto de esos mensajes
  ---las once que los tocan comparan el `code`--- y el contrato publicado no lleva esas
  frases, asi que la tanda mas urgente era tambien la mas barata. La segunda: dos destinos
  salieron de **medir** y estaban propuestos mal ---`sec 7.4` no es 15.3 (el manifiesto
  del contrato de extension es otro concepto que el slug de la v1.x; lo que `SPEC.md`
  declara es el atributo en 2.5.1 y el hallazgo en 10.1) y el orden de prioridad de los
  hint tags no es 17 (el de la 17 son los niveles de etiqueta de `narrate()`)---. Y el
  candado **dejo de ser un ratchet**: tres de sus ocho poblaciones quedan grabadas en
  **cero**, asi que refusa la **primera** cita muerta, y su parte F confronta los **31
  pares** en las dos direcciones ---el numero tiene que ser un encabezado y su titulo tiene
  que ser el citado--- con **piso** de poblacion, porque un escaner que dejara de encontrar
  pares no confrontaria nada y reportaria que todo coincide. El rojo paso de 13 conductas a
  **16**. Lo que este PATCH **no** hizo, declarado: volver normativa ninguna de las ocho
  capacidades del balde C ---eso crece el spec, sube version menor y son nueve traducciones,
  y es otra pregunta (D-41, apartado abierto).
* **La colección virtualizada entra por UNA puerta, y `declareVirtual` es el camino
  anterior --- decisión del dueño, 2026-11-27** (D-30, textual: *"PND-136 bendecir la
  2.7"*). La puerta es el **contrato de extensión de la sección 15**, el que la 15.12.1
  declaró en la 2.7.0; `NAC.declareVirtual(spec)` --- el primitivo de la 2.0 que resuelve
  la misma superficie por la puerta del DOM --- **no se quita ni se deprecia a una
  advertencia** (promesa 7 de la sección 12), y la 15.12.1 ahora lo **nombra** diciendo qué
  le falta: devuelve `null` para las dos fallas, así que no puede cumplir la regla 3 y un
  agente que maneja una colección a través de él sólo puede reintentar a ciegas. Los dos
  **no** son equivalentes. Un pedido de borrarlo contradice la promesa 7; un pedido de
  mandar una grilla de terceros por `declareVirtual` contradice esta decisión.
* **El interop MCP se publica: el paquete tiene CUATRO entradas desde la 2.9.0 ---
  decisión del dueño, 2026-11-27** (D-31, textual: *"PND-137 SI"*).
  `@nac3/runtime/mcp-interop` entrega la navegación cruzada entre aplicaciones, que es
  **opcional**: ningún nivel de conformidad la menciona, y un agente alcanza una app NAC3
  llamando `NAC.click` / `NAC.call` sobre el documento o por el intermediario de 11.1.
  Hasta ese día el archivo estaba en `main` con un encabezado que decía *"v2.3 PREVIEW,
  lives in branch feat/nac-interop-mcp"* y el build emitía tres bundles, así que
  `npm install` no traía nada --- el árbol insinuaba una capacidad que ninguna puerta
  entregaba. Publicarlo encontró dos defectos reales: terminaba en `})(window);` (el único
  de los cuatro que exigía navegador) y tres de sus cuatro funciones morían con
  `ReferenceError` sin documento en vez de negar con `no_document`, que es la regla que
  D-26 escribió para los primitivos. Su spec es `docs/NAC_INTEROP_MCP.md` y **no** está en
  `SPEC.md`: publicar un módulo no es volverlo normativo.
* **Lo que NO es parte del sistema** (decisión del dueño, 2026-10-24): el CRM y el
  intermediario de chat son **ejemplos de consumidor**, no el producto. No se los toma, no
  se los audita como parte de esto.
* **No hay datos propios:** sin base, sin cuentas, sin persistencia del lado del servidor.
  El respaldo del artefacto es la historia de git.

## 2. Las dos puertas de salida (contrato de entrega del dueño)

Un cambio **no está entregado** hasta que las dos puertas coinciden con el árbol:

* **Paquete:** `npm install @nac3/runtime` — se publica desde `runtime/` (publicado
  `2.11.2` el 2026-12-02 00:30 UTC **por CI**, Apache-2.0; antes `2.11.1` dos días antes).
  **La distancia entre lo publicado y el árbol es cero**, y las dos puertas coinciden: el
  dueño firmó el índice del contrato las dos veces (clave cifrada con passphrase, D-33) y
  la 2.9.1 salió por las dos, verificada desde afuera la misma noche --- el registro sirve
  29 de 29 archivos idénticos al árbol y el sitio sirve `v2.9.1 · stable` con la firma
  del índice verificando sobre los bytes que el servidor manda (10 entradas).
  **La 2.11.0 salió por las dos la noche del 2026-11-29**, y las dos se leyeron desde
  afuera en vez de deducirse: npm sirve `2.11.0` desde las 23:04:40 UTC con 29 de 29
  archivos idénticos al árbol (724404 bytes, servida 2 min 45 s después del `publish`, en
  el intento 11 de los 40 del candado), y el sitio sirve la cadena del contrato con **12
  entradas**, 36 artefactos coincidiendo byte a byte sobre los bytes que manda el
  servidor, y la firma del dueño verificando sobre ese índice. **La 2.11.1 salió por las
  dos la tarde del 2026-11-30**, y las dos se leyeron desde afuera: npm sirve `2.11.1`
  desde las 16:23:50 UTC con 29 de 29 archivos idénticos al árbol del commit de release
  (726870 bytes, servida en el intento 11 de los 40 del candado, los mismos 2 min 45 s que
  la anterior), y el sitio sirve `v2.11.1 · stable` con el camino inmutable
  `js/2.11.1/nac.js` respondiendo 200, la cadena del contrato con **13 entradas**, 39
  artefactos coincidiendo byte a byte sobre los bytes que manda el servidor, y la firma del
  dueño verificando sobre ese índice contra el testigo del repositorio ---provenance, no
  sólo auto-consistencia---. **Y la 2.11.2 salió por las dos la medianoche del 2026-12-02,
  y es la primera que sale sin que una mano humana toque ninguna de las dos puertas**: el
  dueño firma el índice del contrato y empuja, y de ahí en adelante no hay nadie. El job
  de npm **publicó solo** (run 46778049664; npm aceptó la publicación a las 00:28:06 UTC
  y el registro la sirvió a las 00:30:23) --- no se salteó: preguntó diez veces, las
  nueve primeras le contestaron que todavía no, y después su candado de
  post-publicación trajo de vuelta el tarball y comparó, **29 de 29 archivos idénticos al
  árbol, 0 líneas distintas, 731156 bytes**. El sitio sirve `v2.11.2 · stable` con el
  camino inmutable `js/2.11.2/nac.js` respondiendo 200, la cadena del contrato con
  **14 entradas**, **42 artefactos** coincidiendo byte a byte sobre los bytes que manda el
  servidor, y la firma del dueño verificando sobre ese índice contra el testigo del
  repositorio. Eso es lo que **PND-067 esperaba desde el 2026-11-27 para cerrar**: la
  escritura del token no la prueba ninguna sonda, la prueba una publicación. **La 2.9.1
  también se publicó a mano**, por la misma razón que la 2.9.0 y con otro diagnóstico:
  ver `PND-067` abajo. Dato operativo
  que conviene no perder: npm **acepta** una publicación y la procesa de forma asincrónica,
  y esa vez tardó **21 minutos** en servirla --- el candado de post-publicación esperó 10,
  se puso rojo y dijo exactamente eso (*"si npm publish reportó éxito, esto es mucho más
  probablemente esa ventana que una divergencia. HACER: esperar y volver a correr
  `npm run verify:npm`. NO HACER: publicar de nuevo"*), que es la forma correcta de estar
  rojo. Y el job de CI que debía publicarla **no pudo**: el registro contestó
  `404 Not Found - PUT`, que es lo que npm contesta cuando el token no tiene escritura
  sobre ese paquete. Se publicó por el camino a mano que el propio instructivo guarda para
  este caso, el dueño rehizo el token el 2026-11-28 y desde ese día el job **sondea la
  credencial en cada push** (`npm whoami`), así que un token que dejó de servir se descubre
  el mismo día y no en el próximo release ---que es el momento en que se descubrió este---.
  **Y en su primera oportunidad real hizo exactamente eso, con un diagnóstico distinto**
  (run 46174342122, 2026-11-28 18:15 UTC): el token que el dueño guardó ese día a las
  16:00 UTC **tampoco sirve**, y esta vez el registro contesta `401 Unauthorized` sobre
  `whoami` ---no acepta el token en absoluto, antes de cualquier pregunta de permisos---,
  mientras el de la madrugada contestaba `404` sobre el `PUT`, que es un token válido sin
  escritura. La diferencia dice dónde mirar: lo más probable es un token granular con un
  rango de IP permitido (anda desde la máquina del dueño y no desde el runner), o un texto
  pegado truncado. La credencial local está sana ---`npm whoami` contesta `yujin.app`---,
  así que lo único en duda es el valor guardado como secreto, y el rojo de ese job **no
  toca el deploy del sitio**: corre después. **Y volvió a pasar idéntico en la entrega de
  la 2.11.0** (run 46320300999, 2026-11-29 23:00 UTC): `E401` sobre `whoami`, el mismo
  diagnóstico por tercera vez, con el deploy en verde y sólo el job de npm en rojo ---
  que es la forma que D-32 pidió. **Y la quinta vez, en la entrega de la 2.11.1, fue la
  primera que no pudo ser un salteo** (run 46457488574, 2026-11-30 16:03 UTC): con 2.11.1
  en el árbol y 2.11.0 en el registro el job tenía que publicar de verdad, y murió igual en
  la sonda, `E401` sobre `whoami`, con un token que el dueño había rehecho esa mañana ---el
  cuarto, y el tercero consecutivo que el registro no acepta--- mientras la credencial de su
  máquina publicaba la 2.11.1 esa misma tarde. Eso deja una sola hipótesis en pie, y la
  receta siguiente **cambia** en vez de repetir el intento: un token *Automation* clásico,
  que no tiene campo de rango de IP, guardado sin prompt interactivo. **Y la sexta, la
  noche del 2026-11-30** (run 46524661692, 22:18 UTC): el mismo `E401` sobre `whoami` con
  el **mismo** valor guardado ---`gh api .../secrets/NPM_TOKEN` fecha el `updated_at` a las
  12:01:05Z, o sea el que ya había fallado a las 16:03---, así que no agrega información
  sobre la credencial: lo que confirma es **dónde** muere el job. La sonda corre **antes**
  del decididor, de modo que un push que no tiene nada que publicar ---2.11.1 en el árbol y
  2.11.1 en el registro--- **se pone rojo igual** en vez de saltearse. No es un defecto del
  árbol y no toca el deploy, que fue verde; es el precio de sondear la credencial en cada
  push, y conviene saberlo antes de leer un rojo de npm como una divergencia. El numero de
  negaciones **no se escribe como numero**, y por una razon que se midio sola: el push que lo
  registra crea la siguiente, asi que cualquier cuenta queda vieja por el acto de escribirla.
  Lo que rige es que el job **refusa cada vez que tiene la oportunidad** desde el 2026-11-28
  (`gh secret set NPM_TOKEN --repo yujinapp/nac-spec --body "<token>"`). **Y la que importa, la
  medianoche del 2026-12-01** (run 46554182332, 01:39 UTC, disparada a mano con
  `workflow_dispatch` porque el arbol esta en sincronia y ningun push la gatillaba): es la
  primera que **nombra un mecanismo** en vez de pedir otro token. El secreto si se
  reemplazo esta vez (`updated_at` 2026-12-01T01:30:44Z), la bateria de Windows y el
  deploy fueron verdes, y la sonda contesto el mismo `401 Unauthorized - GET /-/whoami`.
  Lo que agrega la medicion local: la credencial de esta maquina esta sana (`npm whoami`
  contesta `yujin.app`); `npm token list` muestra **cuatro** tokens clasicos de tipo
  Publish creados el 2026-05-11, 05-20, 06-11 y 09-10 y **ninguno creado el 11-28, el
  11-30 ni hoy**, asi que ninguno de los cuatro valores guardados era un token clasico de
  esta cuenta; el que si funciona lleva el prefijo `npm_` y tiene **40** caracteres, igual
  que los cuatro clasicos ---**todo** token de npm, clasico o granular, arranca con
  `npm_`---; y la redaccion del comando que el dueno pego muestra un valor que **arranca
  con `1` y termina con `1`**. Un solo mecanismo explica las cuatro negaciones: **lo
  guardado no es el token** (una transcripcion, o los corchetes angulares del placeholder
  ---los de la linea de arriba--- que quedaron literales), y no una restriccion de IP, que
  era la hipotesis en pie y hoy es la mas debil. La receta **cambia otra vez**, y esta vez
  saca la transcripcion del lazo en vez de confiar en ella: se guarda leyendo el
  `~/.npmrc` del dueno, sin pegar nada ---
  `gh secret set NPM_TOKEN --repo yujinapp/nac-spec --body ((Select-String -Path "$env:USERPROFILE\.npmrc" -Pattern '_authToken=(.+)$').Matches.Groups[1].Value.Trim())`.
  Dato colateral que le pone fecha de vencimiento al mecanismo: npm ya imprime que los
  tokens que saltean 2FA estan siendo restringidos para la publicacion directa
  (`gh.io/npm-gat-bypass2fa-deprecation`), asi que el token clasico de tipo Publish que
  publica hoy no va a publicar para siempre. **Y esa receta tambien se agoto, la madrugada
  del 2026-12-01** (run 46557646035, 02:05:44 UTC): el dueno guardo el secreto leyendo su
  propio `~/.npmrc` ---sin transcribir nada--- a las 02:02:10, el job arranco tres minutos
  despues y el registro contesto el mismo `401 Unauthorized - GET /-/whoami`. Lo que esa
  corrida agrega es que **el valor no se puede seguir culpando sin medirlo**: ese mismo
  token, leido de `~/.npmrc` y mandado a mano desde esta maquina, lo acepta el registro
  ---`curl -H "Authorization: Bearer <token>" https://registry.npmjs.org/-/whoami` contesta
  `{"username":"yujin.app"}`--- y sus bytes son limpios (prefijo `npm_`, 40 caracteres, sin
  CR ni espacios). O sea que la pregunta que el log no podia contestar es la unica que
  importa, y tiene dos respuestas con recetas **opuestas**: el secreto no es el token, o el
  token esta siendo rechazado. Desde esta ronda el job **imprime la huella** del valor
  guardado ---largo, si trae el prefijo `npm_`, y los primeros 16 digitos hex de su sha256,
  ninguno de los tres un secreto--- para que el dueno la enfrente contra
  las dos lineas de PowerShell que el paso imprime. Estuvieron escritas en POSIX
  (`printf | sed | sha256sum`) hasta el 2026-12-01, cuando el dueno corrio una y le
  contesto con tres `CommandNotFoundException`: `sed`, `printf` y `sha256sum` no son
  comandos en su shell, y `$(...)` no es sustitucion de comandos --- o sea que la unica
  receta que este job existia para entregar **no se podia correr en la unica maquina a la
  que estaba dirigida**. Hoy el paso imprime las dos lineas de PowerShell, y se verifico
  del modo que importa: se corrio **lo que el job imprime**, copiado tal cual, y devolvio
  `92dd75b1c6a53ada`, identico al que CI leyo del secreto. Huella igual = el
  secreto es el token y la salida es **trusted publishing (OIDC)** para este workflow, no
  otro pegado; huella distinta = el valor nunca llego entero. **Y el token de esta maquina
  hay que rotarlo**: para medir sus bytes esta sesion lo imprimio, asi que quedo en el
  transcripto. **La huella contesto en la primera corrida, y lo que dijo cierra el item:
  el job de npm quedo VERDE por primera vez en su vida** (run 46639522610, 11:52:02 UTC)
  ---`the stored secret: 40 characters, npm_ prefix: yes, sha256 head: 92dd75b1c6a53ada`,
  identico al de `~/.npmrc`, y `the registry accepts the stored token and reads it as:
  yujin.app`---. Asi que el secreto **era** el token correcto, y la hipotesis del pegado
  no explica esta negacion: GitHub fecha el valor en 02:02:10 y no se toco desde entonces,
  de modo que **el mismo valor** fue rechazado a las 02:05:44 y aceptado a las 11:52:02,
  nueve horas y cuarenta y siete minutos despues. Que paso en el medio es **del lado de
  npm y este repositorio no lo puede ver**; lo que la huella descarto es lo unico que si
  podia ver. **Y la escritura ---lo unico que ninguna sonda prueba--- quedo probada el
  2026-12-02** (run 46778049664, 00:28:06 a 00:30:23 UTC), que es el momento que esta
  linea venia esperando: con 2.11.2 en el arbol y 2.11.1 en el registro, el job tenia
  algo que publicar por primera vez desde que la sonda quedo verde, **y publico**. No se
  salteo: pregunto nueve veces, le contestaron nueve veces que todavia no, y la decima
  lo sirvio ---2 min 16 s despues de que npm aceptara la publicacion a las 00:28:06, mas
  rapido que los 2 min 45 s de las dos anteriores---, despues su candado de
  post-publicacion trajo de vuelta el tarball y comparo
  ---**29 de 29 archivos identicos al arbol, 0 lineas distintas, 731156 bytes**--- y
  cerro con `PUBLISHED @nac3/runtime@2.11.2`. Asi que las dos puertas de la 2.11.2
  salieron **sin mano humana en ninguna de las dos**, que es lo que D-32 habia pedido, y
  **PND-067 esta cerrado**. Lo que conviene no perder de las negaciones que lo precedieron: la
  unica hipotesis que la medicion local sostenia ---que lo guardado no era el token--- la
  **descarto la huella** (el secreto tenia el mismo sha256 que el `~/.npmrc` que
  publicaba a mano), asi que lo que paso entre el rechazo de las 02:05:44 y la aceptacion
  de las 11:52:02 del 2026-12-01 es del lado de npm y este repositorio no lo puede ver.
  Y esa entrega midió algo que el item daba por disponible: **el camino a mano
  que PND-067 guarda como escape no funciona en Windows**. `scripts/npm-publish-if-new.mjs`
  spawnea `npm.cmd` sin `shell:true`, y Node >= 20.12 refusa eso con `EINVAL`, así que el
  programa reporta `exited null` ---nunca arrancó--- y ningún candado lo vio porque sus 23
  aserciones cubren las decisiones, que terminan **antes** del spawn. La 2.11.1 se publicó
  con `npm publish --access public` directo en `runtime/`, o sea sin el decididor y sus
  cuatro refuses. **Arreglado esa misma noche (PND-184, cerrado):** el spawn va por shell
  en Windows ---el mismo patrón que `scripts/run-canvas-studio.mjs` ya documentaba--- y un
  spawn que nunca arrancó dejó de reportarse como un `exited null` de npm, que mandaba al
  lector a una salida inexistente. El rojo pasó de 23 aserciones a **30** y la nueva
  **llega al spawn**: corre el programa de verdad con un `npm` shim primero en el PATH, así
  que afirma que la línea arranca un ejecutable en esta plataforma ---con la mitad del
  arreglo revertida en los bytes, 4 de 30 en rojo con el `EINVAL` medido---. Dos cosas que
  conviene no perder: el shell trajo su propia negación, porque el registro es el único
  argumento que ese archivo no escribe él mismo y un shell no entrecomilla lo que une
  (hoy un registro con whitespace o un metacarácter es un refuse); y la rama *"npm nunca
  arrancó"* **no es forzable en Windows** ---romper el shell hizo que node cayera a
  `cmd.exe` y corriera una publicación real---, así que su caso corre sólo en POSIX, lo
  cubre la corrida de ubuntu de CI, y en Windows el archivo **imprime** que no lo cubre en
  vez de saltearlo en silencio.
  Lo que ese sondeo **no** prueba está dicho en el propio paso: que el token pueda
  *escribir*. npm no ofrece ninguna sonda de sólo lectura del permiso de publicación, y eso
  está **medido**, no supuesto: las dos candidatas se probaron el 2026-11-28 desde una
  máquina cuya credencial había publicado horas antes, y las dos mienten
  ---`npm access set status=public` contesta 403 (falso negativo) y `npm dist-tag add` sale
  0 sin llamar al registro cuando la etiqueta ya apunta ahí (falso positivo)---. El permiso
  de escritura lo prueba una publicación y nada más. Candado: `scripts/verify-npm-publication.mjs` **trae de vuelta el tarball
  publicado** desde el registro, verifica sus bytes contra el hash que el registro declara,
  lo desempaqueta y compara todos los archivos en las dos direcciones contra el árbol de
  **esa** versión. Corre en cada push, en `check:release` y en el `postpublish` del paquete.
* **Sitio:** el `<script>` de `https://yujin.app/nac-spec/`, desplegado por
  `.github/workflows/deploy.yml` en cada push a `main`. Después del deploy,
  `smoke-live-landing.mjs` y `verify-contract-api.mjs` verifican **desde afuera** que lo que
  el servidor entrega es este árbol --- **cuando el host los deja leer**, y eso no se asuma
  por ver el deploy en verde. El host contesta a veces con un desafío de bots: HTTP 200 con
  un interstitial de ~7 KB, nonce por pedido y sin `last-modified`, donde debería estar el
  archivo. Desde el 2026-11-27 (PND-157) los dos verificadores lo **clasifican** en vez de
  acusar: un cuerpo retenido es *"no pude leer"* y nunca *"el sitio sirve otro árbol"* ---la
  regla la escribe su productor único, `scripts/probe-identity.mjs`--- y cuando no se pudo
  leer nada el paso **no** queda rojo y el **resumen del run** declara que no se verificó
  nada desde afuera. El desafío tiene **dos caras** y las dos se midieron la misma noche: el
  interstitial, y un **403 liso** (el host bloqueó al runner un segundo después de que el
  smoke le hiciera cinco pedidos). La segunda no se puede dejar pasar sin más, porque un 403
  es también la cara de un defecto real ---una subida que dejó mal los permisos de `api/` le
  da 403 a cualquiera---, así que la diferencia la decide un **pedido de control** contra la
  base del mismo host: refusado el contrato **y** la base, es el prober; refusado el contrato
  **y** la base contestando, es el sitio, y se rechaza nombrando los permisos. Esa rama es
  segura por una razón que conviene no perder: un host que niega **todo** es un sitio roto y
  no llega hasta acá, porque el smoke corre antes y se cae en *"the landing page responds"*. Las dos reacciones son opuestas y la diferencia ya costó una entrega:
  el deploy del run 46084830967 se puso rojo seis veces sobre un sitio que estaba correcto
  (medido por hash desde la máquina del dueño dos minutos después), y como el job que
  publica a npm depende del deploy, la 2.9.0 no se publicó esa vez. **Y el hueco que esa
  clasificación dejaba abierto se cerró el 2026-11-28** (PND-158): clasificar bien el
  desafío es correcto, pero dejaba un estado nuevo ---con el host desafiando *todo*, un
  push terminaba verde sin que nada se hubiera verificado desde afuera---, así que la
  verificación externa de una entrega dependía de que el host tuviera ganas de contestarle
  a una dirección de datacenter. Hoy hay un canal que el desafío **no puede retener**:
  `scripts/verify-deploy-mirror.mjs` corre una **segunda pasada de rsync** sobre la misma
  conexión SSH que usó la subida, en modo seco y **por checksum**, y una pasada que no
  reporta nada significa que el servidor tiene byte a byte lo que se subió. El checksum no
  es opcional ahí: la subida corre `--no-times`, así que comparar por fecha reportaría
  todos los archivos y comparar por tamaño se perdería un byte cambiado ---eso es
  exactamente lo que fija el caso 5 de su rojo (`scripts/test-deploy-mirror.mjs`, 39
  aserciones, nueve casos medidos, rsync real por WSL)---. **Su primera corrida en
  producción fue roja, y el rojo era el verificador** (run 46165760696, 2026-11-28): la
  subida dejó los 29 archivos bien y la segunda pasada no encontró ninguna diferencia, pero
  el servidor escribió en stderr una línea que no es de rsync ---`tput: No value for $TERM
  and no -T specified`, el init del shell de cPanel que la cabecera de `deploy.yml`
  documenta desde el primer deploy; el paso ya pide `-o SendEnv=TERM` y el servidor no lo
  acepta--- y el verificador la leyó como parte del listado. Era el mismo modo de falla que
  PND-157 sacó una capa más arriba: confundir *"habló otra cosa"* con *"el árbol está
  mal"*. Hoy el veredicto se computa de **stdout** (el canal itemizado) y stderr se imprime
  como el shell remoto hablando ---seguro por una razón y no por preferencia: rsync reporta
  **sus** fallas por el código de salida, que se chequea antes---, y el fail-closed **no se
  movió**: una línea ilegible en stdout sigue refusando. El rojo encontró además un defecto
  propio: sin `-v`, un árbol idéntico no imprime **nada** en stdout, así que *"no hay
  diferencias"* era indistinguible de *"la comparación nunca ocurrió"*; hoy pide el listado
  y refusa cuando no está. **Con el arreglo puesto el paso pasó en producción** (run 46174342122, 18:15:04 UTC): imprimió la línea del shell remoto nombrada como tal y dio su veredicto ---el servidor tiene byte a byte el árbol que se subió---, y esa misma corrida el host **sí** le contestó al runner, así que el lado del visitante quedó verificado también. **Lo que esa pasada no dice,
  y lo dice ella misma en su veredicto:** no es lo que recibe un visitante ---no ve
  `.htaccess`, ni el prefijo de montaje, ni el cache del host---. Verifica la **entrega**,
  no el **servicio**. Así que el punto ciego cambió de forma y conviene nombrarlo con
  precisión: con el host desafiando al runner, lo verificado es que el servidor recibió
  este árbol, y lo que queda sin verificar es qué le entrega a un lector; el resumen del
  run ahora dice las dos cosas por separado en vez de una sola frase que no distinguía.

**Regla confirmada por el dueño el 2026-10-30** (*"se escribe que este sistema se sirve
bajo /nac-spec/ y no en otra raíz, y se le pone un candado que lo verifique"*,
`docs/DECISIONS.md` D-02): **este sistema se sirve bajo `/nac-spec/` y no se soporta en otra
raíz.** Las 273 páginas generadas cargan el runtime por ruta absoluta porque un solo
productor (`scripts/build-spec-html.mjs`) emite un prefijo para páginas que viven a seis
profundidades distintas; las 14 escritas a mano lo cargan relativo y sí abren en cualquier
raíz. Un árbol levantado en otra dirección **no** es una instalación degradada: es una
configuración que este proyecto no promete. El candado es `scripts/check-mount-path.mjs`
(las páginas, la resolución de los `<script>` relativos, y las diez declaraciones del
literal `/nac-spec/` —incluido el destino del `rsync`— enfrentadas entre sí) con su rojo
`scripts/test-mount-path.mjs`. Un pedido de hacer el árbol servible desde cualquier raíz
contradice esta decisión y se le trae al dueño antes de ejecutarlo.

**La publicación a npm dejó de ser a mano el 2026-11-27** (decisión del dueño **D-32**,
textual: *"PND-067 SI"*, cerrando el último criterio en rojo de PRE-3). El job
`publish-npm` de `deploy.yml` corre **después** del deploy y publica con
`scripts/npm-publish-if-new.mjs`, que pregunta al registro primero y **no hace nada**
cuando la versión ya está publicada --- lo que pasa en casi todos los push. Niega, en
cambio, un registro inalcanzable (jamás leído como "todavía no publicado"), un registro
que va adelante del árbol, la falta del commit `release(<version>)` (el testigo con el que
el candado posterior compara el tarball) y la falta del token, nombrando el secreto. Rojo:
`scripts/test-npm-publish-ci.mjs`, 23 aserciones contra un registro local.

El `NPM_TOKEN` ya está guardado (el dueño lo puso el 2026-11-27 y lo rehizo el 2026-11-28
cuando el registro le negó la escritura al primero). Si alguna vez falta, el job **avisa y
no publica, y no se pone rojo**: un secreto que falta es una decisión, no un defecto del
árbol. Si está pero el registro no lo acepta, **sí** se pone rojo y nombra el comando que
lo reemplaza. Y una distinción que conviene no perder: **la clave que firma el
contrato sigue offline y sigue sin ser un secreto de CI** (PND-034 opción A, y D-33 le puso
passphrase). CI puede publicar un paquete; no puede firmar un contrato.

## 3. La cadena es la batería de caracterización (no hay ambiente de prueba)

**Producción es el único destino** (decisión del dueño): no se propone armar un ambiente de
prueba. Por eso la cadena de `.github/workflows/deploy.yml` **es** la batería, y corre
entera **antes** del paso que despliega.

* Antes de empujar: **`npm run check:release`**.
* **Cada candado viene con su prueba en rojo al lado** (`test-*-gate.mjs`, `test-*.mjs`): un
  candado que nunca se vio fallar no es un candado. Si agregás uno, agregá su rojo.
* **Los dos huecos que este archivo declaraba ya no existen, y decirlo importa tanto como
  haberlos tenido.** (a) Los gates que necesitan navegador **sí corren en CI** desde el
  2026-11-24: el workflow instala Chromium (`npx playwright install --with-deps chromium`)
  y corre **catorce** pasos que necesitan navegador antes del upload --- eso cerró
  **PND-049**, y esta línea afirmaba lo contrario porque estaba copiada del texto del
  pendiente en vez de medida. **Desde el 2026-11-29 el número lleva su definición, porque
  sin ella se volvió a quedar viejo**: son los pasos entre la instalación de Chromium y el
  upload que necesitan uno --- **trece lo lanzan ellos mismos** (importan `playwright`) y
  el decimocuarto es el gate de niveles del CLI, que maneja el CLI con `--drive` y lo
  lanza adentro. Dos de los catorce son de la `2.11.0`: los recibos de Excalidraw y de
  Chart.js. El de la `2.9.1` es `e2e/injection-surfaces-check.mjs` (D-35): los dos
  defectos de inyección de la `2.9.1` sólo se pueden ver en un motor real, y cada aserción
  corre además contra el runtime con **ese** arreglo revertido en memoria, así que una
  mutación que no cambia nada pone el paso en rojo. (b) Los cinco scripts de etapa que nadie
  ejecutaba entraron a la batería (TF-C02 / C05 / C06). Hoy `check:release` tiene **75 pasos** y
  `check-chain-coherence.mjs` **refuse** un arbol donde las dos listas de la bateria
  ---la de `package.json` y la del workflow--- discrepen, asi que agregar un candado a una
  sola de las dos ya no es posible. **Re-medido el 2026-11-27**, despues de publicar la
  2.8.0 y con la firma del dueno puesta: **51 de 51 en verde, EXIT 0, 4 min 11 s** --- la
  primera vez que esta cadena no tuvo ningun rojo. Los cuatro pasos que la llevaron de 51
  a 55 son del mismo dia: el candado del **pin del runner** (PND-147, la primera vez que
  el ambiente queda enfrentado contra una declaracion) y el del **sitemap** (PND-063),
  cada uno con su rojo. Los dos que la llevaron de 56 a 58 son de la ronda de la tarde:
  el rojo del comando que cifra la clave de firma (D-33) y el del publicador a npm
  (D-32). **Medido esa tarde, de a un paso, sobre el arbol de la ronda: 57 de 58 en
  verde.** El unico rojo es el paso 15 --- la firma del indice del contrato ---, y es la
  forma normal de un corte aca: D-30 movio el texto normativo, el texto normativo es una
  entrada de la cadena del contrato, y una firma es lo unico que un build no puede
  producir por si mismo. Dato operativo que no cambia: la cadena esta unida por `&&`, asi
  que un rojo **tapa** a los pasos que vienen detras --- para contarlos todos con un rojo
  adentro hay que correrlos de a uno. Los tres que la llevaron de 58 a **61** son del
  2026-11-28: el **testigo del release** y su rojo (PND-159) y el rojo del **verificador
  del espejo** (PND-158, cuya mitad verde corre despues de la subida y por eso esta
  declarada en `POST_DEPLOY_ONLY` --- los pasos posteriores al upload pasaron de 3 a 4).
  Los cuatro que la llevaron de **62 a 66** son de la tarde del 2026-11-28, cada uno con
  su rojo: el candado de **greppabilidad** (PND-173 --- un archivo de código rastreado
  que git clasifica binario es un archivo que toda medición ad hoc del árbol saltea en
  silencio) y el de los **números de prosa** (PND-172 --- `CLAUDE.md` era la única
  frontera de este repositorio enfrentada contra nada, y en su primera corrida el
  candado encontró tres números vivos que el árbol contradice, uno de ellos el de esta
  misma frase). Y los tres que la llevaron de **66 a 69** son del 2026-11-29 (D-37):
  el rojo del **productor único de literales del runtime** (PND-174) y el candado de los
  **tres registros del vocabulario de atributos** con su rojo (PND-175) --- el segundo
  vocabulario de este protocolo que queda enfrentado, después del de roles. Y los **dos
  últimos** son del 2026-11-30 (D-39): el candado de las **referencias de sección del
  changelog** y su rojo (PND-176) --- la primera vez que los números de sección que el
  runtime cita quedan enfrentados contra el índice del texto normativo. Su rojo encontró un
  defecto del propio candado en la primera corrida: con el terminador del encabezado
  borrado, la búsqueda seguía y encontraba una línea reglada 300 líneas adentro del código
  vivo, así que reportaba un límite inventado como si fuera una medición. Hoy refusa.
  **Y el final de esta serie quedó enfrentado el 2026-11-30** (PND-182, cerrado): hoy
  la cadena nombra **74 scripts** y corre **75 pasos** ---la diferencia es
  `npm --prefix runtime test`, que es un paso y no un script---, y los dos números los mide
  `scripts/check-prose-numbers.mjs` contra `package.json`. Los tramos fechados de la serie
  quedan **como se escribieron**, porque son mediciones de su día, y por eso la cuenta de
  arriba cierra en 73 mientras los scripts son 74: uno entró sin que la serie lo registrara,
  que es justo el defecto que PND-182 nombraba. Lo que ya no puede pasar es que el final se
  quede viejo sin que nada avise. En la misma ronda ese candado pasó a mirar **dos**
  documentos: `docs/DISCREPANCIES.md` declara en su encabezado cuántas entradas tiene,
  cuántas cerradas y cuántas abiertas, los tres medidos, y el candado **refusa** una entrada
  cuya línea de estado no arranque con `ABIERTA` o `CERRADA` ---el estado de una entrada no
  era legible por máquina, así que *"cuántas están decididas"* sólo se podía contestar
  leyendo las veinticuatro (PND-183, cerrado). **Y los dos que la llevaron de 73 a 75 son
  del 2026-12-01** (PND-185 y PND-186, los dos cerrados): el candado que enfrenta
  `.gitignore` contra la lista de excludes del despliegue, con su rojo. Es el tercer
  vocabulario de este repositorio que queda enfrentado, y el primero cuyo tema es *qué no
  es parte del artefacto*: hasta ese día eran dos listas a mano del mismo hecho, **23
  patrones contra 5 excludes**, y la que lo volvió concreto fue `.tmp/` ---el directorio de
  scratch que la propia cadena escribe--- respondiendo **200** en el sitio. El rojo tiene
  **25 aserciones en 12 casos**, y uno de ellos nació de un defecto del propio candado en
  su primera corrida: con la línea de `pipefail` borrada, el chequeo **pasaba**, porque el
  comentario de arriba explica por qué la línea está ahí y la palabra seguía en el archivo.
  Hoy lee el bloque con los comentarios quitados; un candado que acepta la prosa como el
  código que revisa es el candado que no existe.
* **La cadena corre en las dos plataformas desde el 2026-11-27** (PND-148). Era el punto
  ciego que costo un deploy ese mismo dia: la bateria del runtime daba 45/45 en Windows y
  44/45 en Linux, y la diferencia no era el test sino un defecto real del paquete
  publicado. El deploy ahora **depende** de un job `battery-windows` que corre
  `npm --prefix runtime test` en `windows-latest` antes de que el job de Linux arranque,
  asi que un defecto de una sola plataforma frena la entrega en vez de llegarle a un
  adoptante. La mitad local sigue disponible y a proposito **fuera** de la cadena, para que
  la cadena nunca dependa de que Docker este levantado: `npm run test:linux-container`.
* Y lo que sigue siendo cierto, que es la razón por la que esta viñeta existe: **"la cadena
  está verde" no significa "todo lo que hay está probado"**, y no se dice como si lo fuera.
  Ejemplo medido el mismo 2026-11-25: el demo que es el único recibo de la sección 15 contra
  una aplicación real daba **33 de 37** y nadie se había enterado, porque un demo no está en
  la cadena (**PND-124**, arreglado).

## 4. Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Runtime fuente + versión autoritativa | `js/nac.js` |
| Paquete publicado (`dist/` lo genera `build.mjs`) | `runtime/` |
| Texto normativo + traducciones | `SPEC.md`, `i18n/<lang>/` |
| Candados, generadores y sus pruebas en rojo | `scripts/*.mjs` |
| Pruebas del runtime y de punta a punta | `runtime/test/`, `e2e/` |
| Portada y demos | `index.html`, `demos/`, `example-*.php` |
| Apps de adopción que se corren local (no se publican: el deploy excluye el directorio) | `packages/` --- `npm run studio` levanta la del lienzo |
| Documentos de proceso | `docs/` |
| Normas de programación (RFC, estilo, doctrina de pruebas) | `PROJECT.md` |

Documentos de la toma, en orden: `docs/INITIAL_SURVEY.md` (hechos de entrada) ·
`docs/ELIGIBILITY.md` + `docs/ELIGIBILITY_CRITERIA.md` (si el sistema se podía tomar) ·
`docs/FUNCTIONALITY_RECOVERED.md` (qué hace hoy) · `docs/EVIDENCE_N0.md` (recibos) ·
`docs/WORKING_AGREEMENT.md` (el contrato) · **`docs/SEMANTIC_TREE.md` (el mapa
recuperado del sistema, con la fuente de cada nodo)** · **`docs/STATUS.md` (el
estado vivo: cada número con el comando que lo produce y su fecha)** ·
**`docs/DISCREPANCIES.md` (lo que no coincide, con la evidencia de las dos
puntas, esperando la decisión del dueño)** · **`docs/DECISIONS.md` (lo que el
dueño ya decidió, con su frase textual y la fecha)**.

**Regla confirmada por el dueño el 2026-10-30** (*"Se queda como está"*,
`docs/DECISIONS.md` D-01): el **mapa** del sistema es `docs/SEMANTIC_TREE.md` y
no hay otro; `PROJECT.md` **no** es el mapa, es el manual de normas, y no se
convierte ni se reescribe; la puerta de entrada de cada sesión es **este**
archivo. Un pedido de mudar el mapa a `PROJECT.md` contradice una decisión del
dueño y se le trae antes de ejecutarlo.

**Los cuatro últimos son la lectura mínima antes de tocar código.** El mapa evita
descifrar un módulo de nuevo (regla 8); el estado evita citar un número viejo
como si fuera de hoy (regla 14); las discrepancias evitan "arreglar" en silencio
algo que el dueño todavía no decidió (regla 10), y las decisiones evitan
reabrir algo que ya decidió. Los cuatro se excluyen del despliegue del sitio:
son documentos de proceso, el de discrepancias nombra los puntos flojos del
sistema y el de decisiones cita al dueño textualmente. Esa lista de exclusión
se mantiene **a mano** y nada la verifica.

**Dónde nace un documento interno nuevo: `docs/internal/`.** Desde el
2026-11-07 el despliegue excluye **ese directorio entero** con una sola regla
anclada (`--exclude='/docs/internal/'`), así que un documento de trabajo que
nace ahí queda fuera del sitio **por omisión**, sin que nadie se tenga que
acordar. Ahí viven los documentos de trabajo que llevan lectura comercial,
nombran a una organización identificable o razonan sobre un acuerdo todavía no
firmado: la medición de visibilidad, la investigación de aocr.org, el traspaso
del 11-nov y la medición de los enganches que faltan en el contrato de
extensión (`CANVAS_HOOKS_AUDIT_2026-11-11.md`).
La exclusión es por directorio, así que un archivo nuevo ahí **no** cambia nada
de lo verificado. **Re-medido el 2026-11-25**, y esta vez contra un *checkout
limpio de HEAD* y no contra el árbol de trabajo (los directorios ignorados
nunca llegan al runner e inflaban cada número): con la exclusión suben **1182
archivos** y **ninguno** de `docs/internal/`, `/e2e/`, `/packages/` ni
`/.forge/`; sin las reglas suben 52 más; y `docs/ELIGIBILITY.md` sube en los
dos casos, que es lo que prueba que la sonda sí ve `docs/`. Dato que salió de
paso: `docs/internal/` **dejó de estar rastreado** en el commit `569a57d`, así
que su regla de exclusión es hoy un segundo cinturón sobre algo que ya no puede
llegar al runner. (La medición del 2026-11-07 decía 1313 y 1317 sobre el árbol
de trabajo; la de hoy la reemplaza. Y los **1182** quedaron viejos ese mismo
día, unas horas después: con la lista blanca de D-24 suben **901** --- ver abajo.)

**Y una trampa de la herramienta, que ya costó un archivo publicado.** Cuando
Forge abre un documento en el pizarrón (`yujin.pizarron.create-tab`), lo
**persiste solo** en `docs/<slug>.md` -- no en `docs/internal/`. Si el
documento es interno, hay que **moverlo en el mismo turno**, porque si no queda
publicado por omisión. Pasó dos veces: `lista-tmp.txt` quedó rastreado en la
raíz el 2026-11-24 y se sirvió en una URL adivinable hasta que el ensayo en
seco del `rsync` lo encontró (borrado en `593f2bf`, decisión D-23), y el
reporte de cierre del 2026-11-25 nació otra vez en `docs/` y se movió a mano.
Cómo se verifica en un segundo: `git status --short` después de abrir el
pizarrón.

**Y lo que esto no arreglaba, cerrado el 2026-11-25 por decisión del dueño
(D-24, **PND-068**): bajo `docs/` el default es ahora NEGAR.** Era el último
hueco de esta sección --- un documento interno escrito directo en `docs/`, no
bajo `docs/internal/`, se publicaba por omisión, y las exclusiones por nombre se
mantenían a mano sin candado. Ya no: el dueño decidió que son públicos **sólo
los diez documentos que el sitio mismo le señala a un lector** (los nueve que
declara su `sitemap.xml` más el que nombra el texto normativo), la decisión vive
en **un solo productor** (`scripts/check-docs-publication.mjs`, que emite el
filtro que consume el `rsync` del despliegue) y las cinco exclusiones por nombre
**se borraron** porque el default-deny ya las cubre. La lista es por **familia**
de documento, para que la copia traducida de `i18n/<loc>/docs/` no quede
publicada cuando el original se despublica. Medido antes y después con el ensayo
en seco: de **1154** a **901** archivos --- dejan de subir **253** (60 de
`docs/`, 70 traducciones, 123 capturas piloto de `evidence/`). Consecuencia que
conviene saber: la **dirección personal del dueño** estaba en cuatro de esos
documentos y hoy **no** la lleva ninguno de los 838 archivos que suben, con
candado de regresión. Lo que se publicó no se borró: `.htaccess` redirige las
URL despublicadas a la portada (301), verificado contra un Apache real ---
`npm run probe:htaccess`, diez pedidos, incluido que un faltante **fuera** de la
regla siga dando 404.

**Y lo que esta sección decía de `docs/` valía también para la otra mitad, que nadie
había enfrentado hasta el 2026-12-01** (PND-185 y PND-186, los dos cerrados): **lo que
git se niega a rastrear es lo que el sitio no publica**, y eso eran dos listas a mano del
mismo hecho --- `.gitignore` nombraba **23 patrones** y el paso de stage excluía **5** ---.
Lo que lo volvió concreto fue el verificador del espejo refusando **su primera diferencia
real** y nombrando `.tmp/npm-gate-witness-index`, que respondía **200** en el sitio. Pero
lo que había en el servidor era **peor que un borrador, y recién se pudo leer cuando el
otro arreglo de la ronda destapó el registro de la subida**: tres archivos, y dos de ellos
---`nac-mutated-xss.js` y `nac-mutated-selectors.js`--- son **copias byte a byte del
runtime publicado con los dos arreglos de seguridad de la 2.9.1 revertidos**, o sea el XSS
almacenado de `edit_field` y las 59 interpolaciones de selector sin escapar, servidos desde
el host canónico. Los escribe `e2e/injection-surfaces-check.mjs`, que es justamente el
recibo de esos dos arreglos. Hay **dos** correcciones y conviene no confundirlas: el
`exclude` es el cinturón (hoy los 23 patrones están cubiertos, con
`scripts/check-stage-excludes.mjs` enfrentando las dos listas en las **dos** direcciones,
así que un exclude agregado a mano exige su razón por escrito), y **la raíz es que ese
check escribe sus runtimes mutados en el temporal del sistema y no adentro del
repositorio** --- un runtime vulnerable por construcción no nace en el árbol publicable, y
no necesitaba estar ahí: la página lo carga de disco con `addScriptTag({path})`. Qué queda
**creído y no medido**: que los dos `.js` se podían bajar. No se pidieron antes del borrado
y ya no están; lo medido es el de sin extensión del mismo directorio contestando 200, y que
los tres estaban en el servidor (las líneas `deleting` del rsync). **Punto ciego:** cuánto
tiempo estuvieron arriba y si alguien los bajó --- desde acá no hay acceso a los logs del
host.

**Lo que sigue sin candado de este lado:** los nombres a nivel raíz
(`PROJECT.md`, `CLAUDE.md`, los runbooks) siguen excluidos a mano --- son pocos,
están en la raíz y nunca crecieron. Y `scripts/` se publica entero, que es otra
pregunta.

## 5. El orden del trabajo sale del registro, no de la impresión

Lo que se trabaja sale del **registro de pendientes** de Forge (`yujin.pending.list`), no de
lo que parezca urgente en la conversación. Dos reglas que ya costaron tiempo:

* **El estado de un pendiente se mide antes de trabajarlo, no se lee.** El texto de un item
  dice la verdad del día en que se escribió: si dice "esperando al dueño", se busca la
  decisión antes de creerle. Esto no es teórico: la semana del 2026-11-24 aparecieron
  **nueve** items que el registro daba por abiertos y que estaban resueltos.
* **El registro sólo lleva trabajo que se puede hacer desde acá** (decisión del dueño
  **D-34**, 2026-11-27, textual: *"Y borra todos los pendientes de otros repos"*). Los seis
  items que vivían en otro repositorio se borraron --- su texto queda en
  `docs/ARCHIVO_OTROS_REPOS_2026-11-27.json`, rastreado y no publicado --- y el registro
  quedó en **5 abiertos**. Los problemas que describían siguen existiendo: lo que salió es
  su seguimiento acá.
* Lo que aparece de paso —un secreto en el código, un camino muerto, una regla duplicada,
  una consulta sin índice— **se registra con su evidencia**, no se arregla en el momento.

## 6. El método: Urazuke -- **aparcado por decisión del 2026-11-27: sin tareas y con el interruptor apagado**

**Decisión del dueño, 2026-11-27** (*"por ahora cierra todos los pendings de urazuke. Mas
que cerrarlos, borrales."*, `docs/DECISIONS.md` **D-29**): los **25 peldaños abiertos** de
`WFL-001` (`PND-004` a `PND-028`) **se borraron del registro** --- borrados, no cerrados:
ninguno se recorrió, y un cierre habría afirmado que sí. La instancia `WFL-001` quedó
`closed`. El registro pasó de **44 items abiertos a 20**, medido con `yujin.pending.list`
antes y después. El texto de los 25 vive en
`docs/ARCHIVO_URAZUKE_WFL-001_2026-11-27.json` --- **rastreado y no publicado**, que
es la combinación que hace falta: bajo `docs/internal/` habría quedado fuera de git, y
desde D-24 un archivo bajo `docs/` está versionado y retenido a la vez. Es su único
respaldo: el registro de Forge no versiona. **No se tocaron** los tres peldaños ya cerrados como
entregados (`PND-002` N0, `PND-003` N1, `PND-073` D-02): registran trabajo que existe y
que este archivo cita.

**El método no quedó derogado: quedó sin tareas.** D-08 sigue en pie y el *"por ahora"* de
D-29 es el mismo de D-06. Si el dueño prende el interruptor, los peldaños se instancian de
nuevo con `yujin.workflow.start`; lo que no vuelve solo es el texto de los 25.

**La decisión que lo había reactivado, 2026-11-11** (*"Justamente me interesa prender la escalera urazuke.
Es el mayor jugo que le puede servir a alignerr para entrenar sus modelos para hacer
software."*, `docs/DECISIONS.md` **D-08**): la escalera **vuelve a estar vigente**, y el
motivo es externo al proyecto --- el recorrido mismo, con su veredicto de máquina por
peldaño, es lo que un entrenador de modelos puede usar.

**Pero el estado del sistema todavía es el de abajo, y por eso se lee igual.** Lo que se
apagó el 7-nov fue el interruptor de la configuración de Forge, y **sólo lo prende el
dueño** en *Ajustes > Urazuke*. Sondeado el 2026-11-11, `yujin.urazuke.status` seguía
contestando *"Urazuke is disabled for this Forge"*. Mientras siga así rige todo lo que
sigue: no hay recibos y los cierres van con la salida escrita. **No se asuma el estado
por haber leído la decisión: se sondea.** El plan recalculado con la escalera adentro
---~135 h de modelo, ~164 h del dueño, calibradas contra la corrida medida de
`C:/urazuke-exp`--- vivía en el reporte de traspaso del 11-nov, dado de baja del
árbol el 2026-11-13; el detalle queda en la historia de git.

**Decisión anterior, 2026-11-07** (*"Apaga el método urazuke, no le des bolilla por
ahora. Ya lo apagué del config."*, `docs/DECISIONS.md` D-06): el método está **apagado
en la configuración de Forge**. Suspendido *"por ahora"*, no derogado --- y **D-08
terminó ese *por ahora***. Mientras el interruptor siga apagado, `yujin.urazuke.*` y
**`yujin.evidence.run`** contestan *"Urazuke is disabled for this Forge"*, así que no se
los invoque esperando que respondan.

Lo que eso obliga, y hay que saberlo antes de cerrar algo: **el proyecto no puede
producir recibos de evidencia**, y el registro de pendientes exige la terna (prueba en
rojo + verde + regresión) para cerrar con `shipped`. Hay que usar la salida escrita del
propio registro (`sin_recibos_porque`), transcribiendo los comandos y sus resultados para
que el dueño los pueda correr tal cual --- y cada cierre así queda **contado como
excepción** en `pending stats`. Eso es la medida de la suspensión y conviene que se vea.

**Lo que NO cambió:** el trabajo sigue saliendo del registro y no de la impresión
(sección 5), y el contrato de convivencia (sección 0) rige entero. Lo que se apagó es la
escalera y sus recibos; lo que D-29 borró son sus tareas. (Hasta el 2026-11-27 esta línea
decía que las `[WFL-001]` seguían abiertas en el registro --- hoy no hay ninguna.)

Cómo era, para cuando se vuelva a encender: el proyecto corría la escalera Urazuke para un
sistema heredado (`WFL-001`), las tareas eran pendientes `[WFL-001]` que se cerraban **en
orden**, la estación y la consigna del peldaño se consultaban con `yujin.urazuke.status` /
`yujin.urazuke.step`, y un peldaño cerraba cuando Forge lo evaluaba **verde** con recibos,
nunca con un resumen del agente.

**Compuerta de dimensionamiento (G9):** antes de escribir código que soporte carga hay que
registrar la volumetría, la retención y el envoltorio de hardware (`yujin.sizing.*`). Los
números los da el dueño; no se inventan.
