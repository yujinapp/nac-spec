# Decisiones del dueño -- nac-spec (NAC3)

Estación: **N2 -- la lectura del sistema** (Urazuke, entrada de un legado).
Abierto el **2026-10-30**. Dueño: Pablo Kuschnirof. Escribe: Forge (el agente).
Discrepancias abiertas: `docs/DISCREPANCIES.md` · Mapa: `docs/SEMANTIC_TREE.md` ·
Contrato: `docs/WORKING_AGREEMENT.md`.

**Qué es este documento.** Cada discrepancia que el dueño decide se escribe acá
con **su frase textual** y la fecha. No se parafrasea, no se "mejora" la
redacción y no se agrega una decisión que el dueño no haya dicho. Lo que el
agente agrega va aparte, marcado como *consecuencia* (lo que la decisión obliga
a hacer) o como *abierto* (lo que la decisión **no** resolvió).

Las decisiones de alcance anteriores a esta estación -- qué es el producto, qué
no, las dos puertas de salida, que no hay ambiente de prueba -- están en la
tabla de decisiones de `docs/WORKING_AGREEMENT.md` y no se repiten acá.

---

## D-01 -- El rol de `PROJECT.md`: mapa del sistema o manual de normas

**Traída al dueño:** 2026-10-30, con las tres opciones y la evidencia de las dos
puntas (`docs/DISCREPANCIES.md` D-01).

**Decisión del dueño, 2026-10-30, textual:**

> Se queda como está.

**Qué eligió:** la opción 2. `PROJECT.md` **sigue siendo el manual de normas de
programación** del proyecto. No se convierte en el mapa del sistema y no se
reescribe.

**Consecuencia -- regla confirmada** (escrita al lado del nodo en
`docs/SEMANTIC_TREE.md` sección 0 y en la tabla de `CLAUDE.md` sección 4):

* El **mapa recuperado** del sistema es `docs/SEMANTIC_TREE.md`. Es el único.
* La **puerta de entrada** de cada sesión es `CLAUDE.md`, que remite al contrato,
  al mapa, al estado vivo y a las discrepancias. El peldaño N2 pedía que esa
  instrucción viviera en `PROJECT.md`; con esta decisión vive en `CLAUDE.md`, que
  es el archivo que una sesión lee primero de verdad.
* `PROJECT.md` **no se toca** por esta vía. Un pedido futuro de "poner el mapa en
  PROJECT.md" contradice esta decisión y se trae al dueño antes de ejecutarlo.

**Abierto -- lo que esta decisión NO resolvió.** `PROJECT.md` arrastra, medido el
2026-10-30, cuatro cosas que ya no son ciertas: declara la integración continua
como objetivo futuro (*"when GitHub Actions is wired"*) cuando hoy es la única
puerta a producción; conserva pasos de espejado a un repositorio que **es** este;
declara la última versión publicada como `2.5.0-alpha.5` cuando hoy es `2.5.2`; y
cita cinco documentos obligatorios que no existen (ese último punto es la
discrepancia D-08, todavía sin decidir). El dueño decidió el **rol** del
documento, no si se le corrige el contenido viejo: eso queda registrado como
pendiente con su medición -- **PND-072**, esperando su palabra (regla 9) -- y
**no se hizo de paso** (regla 3). `PROJECT.md` no se tocó en esta sesión.

---

## D-02 -- El sitio solo existe correctamente bajo `/nac-spec/`

**Traída al dueño:** 2026-10-30, con la medición corregida (273 páginas
generadas, **un solo productor**) y la evidencia de las dos puntas
(`docs/DISCREPANCIES.md` D-02).

**Decisión del dueño, 2026-10-30, textual:**

> A: se escribe que este sistema se sirve bajo /nac-spec/ y no en otra raíz, y
> se le pone un candado que lo verifique.

**Qué eligió:** la opción A. El **comportamiento actual es la especificación**
(regla 10 del contrato, aplicada en la dirección que el dueño eligió). **No se
regeneró ninguna página y no se tocó el generador** -- eso era la opción B, y
queda descartada.

**Consecuencia -- regla confirmada** (escrita al lado del nodo P8 en
`docs/SEMANTIC_TREE.md` y en `CLAUDE.md` sección 2):

* Este sistema **se sirve bajo `/nac-spec/` y no se soporta en otra raíz.** Un
  árbol levantado en otra dirección no es una instalación degradada: es una
  configuración que este proyecto no promete. Las 14 páginas escritas a mano --
  la portada y los 13 `example-*.php` -- sí abren en cualquier raíz, porque
  cargan el runtime por ruta relativa, y eso **sigue siendo cierto y
  verificado**.
* El candado es **`scripts/check-mount-path.mjs`**, y su prueba en rojo
  **`scripts/test-mount-path.mjs`** (21 casos, verde el 2026-10-30). Los dos
  entran a `npm run check:release` y a la cadena de despliegue como dos pasos
  nuevos, **antes** del paso que sube el árbol.
* Lo que el candado verifica, y es todo lo que afirma: **(1)** ninguna página
  lleva una referencia raíz-absoluta fuera del montaje; **(2)** todo `<script>`
  que una página carga está bajo el montaje o es relativo y **resuelve en
  disco**; **(3)** las **diez** declaraciones del literal `/nac-spec/` coinciden
  entre sí -- incluido el destino del `rsync` del despliegue, que es la otra
  punta del montaje. Lo que **no** afirma está escrito en su propia cabecera.

**Corrección de una medición propia (2026-10-30, mismo día).** Al implementar
esto, la punta *"el sitio promete"* de D-02 **no se sostuvo**. "All of them open
in your browser" es el título de la sección de demos de la portada, y sus
tarjetas enlazan las páginas `example-*.php`, que son exactamente las que cargan
el runtime por ruta relativa y **sí** abren en cualquier raíz. La promesa no
cubre las 273 páginas generadas. La discrepancia era **más chica** de lo que la
escribí: el sitio no promete algo falso; el requisito de montaje no estaba
escrito en ninguna parte ni verificado por nada. La decisión del dueño lo cubre
igual, y la portada **no se tocó**. Es la segunda medición propia que esta
entrada retira en el mismo día (la primera fueron las "260 páginas").

**Abierto -- lo que esta decisión NO resolvió.** Dos cosas aparecieron mientras
se escribía el candado y **no se arreglaron de paso** (regla 3); quedan
registradas con su medición:

* **PND-074** -- de las 812 referencias raíz-absolutas del árbol, **tres no
  resuelven**: dos `portal-tester.html` localizados (pt, fr) y
  `docs/README_TESTER_FORMS.html`. Es la misma forma del incidente de la hoja de
  estilo inexistente, del lado de los enlaces de navegación, donde no hay
  candado. El candado de montaje **declara explícitamente que no verifica
  resolución** y los nombra.
* **PND-075** -- dos páginas que no son producto viajan al servidor en cada
  despliegue (`e2e/fixtures/level-2-page.html`, un fixture de prueba, y
  `packages/nac-react-demo/index.html`, la entrada de Vite del código fuente).
  Las dos quedaron declaradas como **excepción explícita** en el candado, con su
  razón y su fecha, y el candado va **rojo** si una excepción deja de hacer
  falta -- la lista no puede sobrevivir a su motivo. Que se publiquen sigue sin
  decidirse.

---

## D-03 -- El posicionamiento: nac-spec **quiere** ser encontrable

**No viene de `docs/DISCREPANCIES.md`.** Las dos entradas anteriores son
discrepancias entre el código y el texto normativo; esta es una decisión de
**posicionamiento**, traída desde el registro de pendientes (**PND-078**), que
estaba abierto y bloqueado esperando exactamente esta palabra. Se escribe acá
porque el propio criterio de aceptación de ese pendiente mandaba registrarla en
este archivo, en cualquiera de las dos direcciones.

**Traída al dueño:** 2026-11-07, con la medición de visibilidad
(`docs/internal/medicion-de-visibilidad-de-nac-spec-7-nov-2026.md`): once
personas distintas en catorce días, todas cayendo en el repositorio de GitHub y
no en npm, contra una ficha de GitHub con cero etiquetas, cero sitio declarado y
una descripción sin un solo término que alguien buscaría.

**Decisión del dueño, 2026-11-07, textual:**

> Lo que más me interesa es armar una buena ficha en Github similar a npm,
> tienes creedenciales, pregúntame lo que necesites

**Qué eligió:** la rama afirmativa de PND-078. **La discreción deja de ser la
posición del proyecto.** La premisa que ese pendiente traía escrita --- *"hoy el
sistema es deliberadamente discreto, no se toca sin que el dueño lo pida"* ---
queda **retirada por el dueño**, que lo pidió.

**Consecuencia -- lo que se hizo el mismo día, y es todo lo que se hizo.** Tres
campos de metadata en `yujinapp/nac-spec`, cero líneas de código, cero archivos
del árbol tocados:

* **`homepage`** --- de vacía a `https://yujin.app/nac-spec/`. La ficha del
  repositorio no enlazaba al sitio del protocolo.
* **`topics`** --- de ninguna a **veinte**: `ai-agents`, `agentic-ai`, `llm`,
  `agent-protocol`, `voice-control`, `voice-ui`, `accessibility`, `a11y`,
  `screen-reader`, `web-automation`, `browser-automation`, `ui-automation`,
  `rpa`, `html-attributes`, `semantic-html`, `aria`, `specification`,
  `javascript`, `nac3`, `native-agent-contract`. Veinte es el techo que GitHub
  permite. El repositorio pasa a figurar en las páginas de tema donde la gente
  busca, que es el único índice de GitHub legible por una persona que todavía no
  conoce el nombre.
* **`description`** --- la frase del dueño, *"Human and Machine sharing same
  surfaces"*, **no se borró**: quedó como cierre de una descripción que primero
  dice qué es la cosa, en los términos que alguien escribiría en un buscador
  (*Native Agent Contract (NAC3): a few HTML attributes that let AI agents,
  voice runners, RPA bots and screen readers drive any web UI by name instead of
  by CSS selector. Spec + reference runtime (npm: @nac3/runtime). Human and
  machine sharing the same surfaces.*).

**Lo que NO se tocó** (regla 3, alcance exacto): el `README.md`, que ya está
bien hecho y es lo que la persona lee después de la ficha; `runtime/package.json`
y por lo tanto la metadata del paquete publicado; y la colisión de nombre
--- *"nac3"* ya pertenece al compilador NAC3 de ARTIQ/M-Labs y a una sigla de
materia universitaria brasileña ---, que esta decisión **no resuelve**: los
topics hacen al proyecto encontrable **por lo que hace**, no por cómo se llama.

**Corrección de una medición propia (2026-11-07, mismo día).** PND-078 afirmaba
que el paquete npm declara *"20 keywords incluyendo claude-code, voice, whisper,
elevenlabs"*. **Es falso para este paquete.** Medido en las dos puntas el mismo
día: `npm view @nac3/runtime keywords` devuelve **diez**, y
`runtime/package.json` declara las mismas diez, letra por letra. Las veinte con
`claude-code`/`whisper`/`elevenlabs` son del paquete de Forge, medido en la misma
sesión; se contaminaron los dos hallazgos al redactar. El contraste npm-cuidado
contra GitHub-vacío sigue siendo cierto en dirección y **no** en magnitud: la
línea base de *"similar a npm"* eran diez términos, no veinte. Efecto colateral
bueno de haberlo medido: el paquete publicado y el árbol **coinciden**, así que
esto no era una divergencia que el candado de publicación tuviera que atrapar.

**Abierto -- lo que esta decisión NO resolvió.** La imagen de vista previa
social del repositorio sigue vacía (se sube desde la interfaz web de GitHub; no
hay forma de hacerlo con las credenciales de línea de comando), así que un enlace
al repositorio compartido en una red social se ve como una tarjeta genérica. Y
que el proyecto ahora sea encontrable no cambia el dato duro de la misma
medición: **cero adoptantes**: cero bifurcaciones, cero issues en toda su
historia, y toda coincidencia de código en GitHub público que usa el paquete o
sus atributos está en cuentas del propio dueño.

---

## D-04 -- Los documentos internos de trabajo nacen fuera del sitio

**Traída al dueño:** 2026-11-07. Tres documentos de trabajo quedaron sueltos en
`docs/` sin versionar, y `docs/` **se publica por omisión** (PND-068): dos de
ellos llevan lectura comercial y uno nombra a una organización identificable.

**Decisión del dueño, 2026-11-07, textual:**

> no importa que se borre la medición, los documentos sin seguimiento haz lo que
> recomiendes

**Qué eligió:** delegar el criterio, **sólo para esos tres documentos**. No es
una decisión sobre la pregunta grande de PND-068 --- qué de todo `docs/` debe ser
público ---, que **sigue abierta y sigue siendo del dueño**. Y la primera mitad
de la frase cierra otra cosa: la medición de tráfico de GitHub caduca el
**2026-11-12** y el dueño decidió **no fijarla**.

**Consecuencia -- lo que se hizo.** Los tres documentos se mudaron a
**`docs/internal/`**, un directorio que el despliegue excluye entero con una
**sola regla anclada** (`--exclude='/docs/internal/'`). Se eligió una regla de
directorio en vez de tres exclusiones más por nombre para que el **próximo**
documento interno quede afuera por omisión y no por memoria de alguien ---
exactamente la trampa que PND-068 midió el 2026-10-30, cuando `DECISIONS.md`
necesitó la sexta entrada manual. Queda escrito en el propio workflow y en
`CLAUDE.md` sección 4. Se borraron además 4,9 MB de HTML de terceros que la
investigación de aocr.org había bajado al directorio raíz; nunca estuvieron
versionados.

**Verificado, no creído** (regla 5): se corrió el `rsync` del propio workflow en
seco, con la lista de exclusiones leída del YAML, con control positivo y prueba
en rojo. Con la exclusión: **1313** archivos y **ninguno** bajo
`docs/internal/`. Sin ella: **1317**, y la diferencia son **exactamente** esos
cuatro caminos. `docs/ELIGIBILITY.md` sube en los dos casos, que es lo que
prueba que la sonda sí ve `docs/` --- sin ese control el cero no habría valido
nada.

**Abierto -- lo que esta decisión NO resolvió.** Un documento interno escrito
directo en `docs/`, no bajo `docs/internal/`, **sigue publicándose por
omisión**, y los seis nombres de la lista siguen manteniéndose a mano sin
candado. **No se construyó candado a propósito**: lo que falta decidir es qué
debe ser público (**PND-068**), y un candado hecho antes de esa decisión clavaría
el criterio equivocado. Y los documentos de `docs/` que **ya** se sirven ---
treinta y pico de URLs adivinables --- siguen sirviéndose: regla 17, lo publicado
no se borra, se redirige, y eso todavía no se decidió.

## D-05 -- El posicionamiento se extiende a Forge y a Urazuke

**Continuación de D-03**, traída desde el registro de pendientes (**PND-081**
para Forge y **PND-082** para Urazuke), los dos abiertos y bloqueados esperando
exactamente esta palabra.

**Traída al dueño:** 2026-11-07, con la medición de las dos fichas
(`docs/internal/medicion-fichas-forge-urazuke-7-nov-2026.md`): el paquete de
Forge con 11.202 descargas en un mes y sus dos enlaces principales apuntando a
un repositorio privado que contesta 404 a quien no tiene acceso; la ficha de
Urazuke diciéndole al visitante *"nombre provisorio; en elaboración"* mientras su
README, su sitio y su etimología dicen lo contrario, sin sitio declarado, sin
etiquetas y sin licencia que GitHub reconozca.

**Decisión del dueño, 2026-11-07, textual:**

> Arregla todos los issues sobre Nac3, Forge y Urazuke

**Qué eligió:** ejecutar. Lo que en PND-081 y PND-082 estaba escrito como
*decisión previa del dueño* queda decidido en la dirección afirmativa, con una
sola excepción que el propio dueño separó en el mismo mensaje y sigue abierta
(el repositorio viejo, abajo).

**Consecuencia -- lo que se hizo el mismo día.**

* **Forge** (`yujinapp/yujin-forge`, commit `b76ab2b`): `homepage` pasa a
  `https://yujin.app/yujin-forge/` (verificado 200); `bugs` a la misma página
  más `contact@yujin.app`, que `docs/SECURITY.md` y `docs/PRIVACY_POLICY.md` ya
  publican; y el campo `repository` **se quitó** --- decisión del agente, escrita
  acá para que se pueda revisar: el código vive en privado, un campo ausente no
  afirma nada y uno que apunta a un 404 afirma algo falso. En
  `packages/nac3-rn`, `homepage` pasa de `https://yujin.app/forge` (404) a
  `/yujin-forge/`. El README publicado, que abría con *"Status: v1.0.51
  (2026-06-28)"*, declara la versión que es --- 1.28.0, publicada el 2026-11-04
  según el registro --- y las notas de abajo quedan **fechadas en la versión que
  las midió**, para no re-afirmar como actuales afirmaciones que nadie re-midió.
  **Nada de esto llega a npm hasta la próxima publicación:** el registro sirve el
  `package.json` del tarball, no el del repositorio.
* **Urazuke** (`pkuschnirof/urazuke`, por API): descripción sin el *"nombre
  provisorio; en elaboración"*; `homepage` a `https://yujin.app/urazuke/`
  (verificado 200, y su único canal real: cinco de las seis llegadas de catorce
  días vienen de ahí); **veinte etiquetas** donde había cero; y la wiki vacía
  deshabilitada. La **licencia** va por PR (`pull/37`, rama
  `ficha/licencia-detectable`, compuertas en verde) y no por API, porque es
  contenido del repositorio, porque su README dice textual que *"nadie más
  escribe en `main`"* y porque un push a `main` de ese repositorio despliega a
  producción: `LICENSE` pasa a ser el texto legal canónico de CC BY-SA 4.0 --- el
  que reconoce el detector de GitHub --- y `LICENCIA.md` conserva intacta la
  lectura en castellano con sus notas (alcance, marcas no licenciadas, clientes
  anonimizados). **La licencia no cambia; cambia cómo se declara.**
* **NAC3** (este árbol, commit `a2875df`): el único defecto de código del
  pedido, **PND-083**, cerrado. El candado de publicación informaba *"12
  line(s)"* por una sola línea agregada (comparaba por posición) y su rojo
  afirmaba *"the published npm package is NOT this tree"* sin decir que el
  testigo elegido no era el del contrato. Las dos cosas arregladas con sus
  pruebas en rojo (casos 12 y 13, probados rojos contra el código anterior).

**Cerrado de D-03:** la imagen de vista previa social, que D-03 dejó abierta por
no tener API, **la subió el dueño el 2026-11-07** en los dos repositorios.
Verificado: `usesCustomOpenGraphImage = true` en `yujinapp/nac-spec` y en
`pkuschnirof/urazuke`, las dos sirviendo PNG de 1280 x 640 (136 KB y 119 KB).

**Abierto -- lo que esta decisión NO resolvió.**

* **La publicación del paquete de Forge.** Hasta que el dueño publique, la página
  de npm sigue mostrando los enlaces muertos. Publicar un paquete con 11.202
  descargas al mes no lo decide el agente (**PND-081** sigue abierto).
* **La fusión del PR de Urazuke.** La insignia de licencia aparece al fusionar
  (**PND-082** sigue abierto).
* **Qué parte de Forge es pública.** Quien busca *"yujin forge"* en GitHub
  encuentra `pkuschnirof/yujin-forge`, un esqueleto de mayo de 0,12 MB.
* **El reparto de licencias de Urazuke** entre la prosa del método y los
  artefactos con forma de código (`build/*.mjs`, `gates/*.json`). El *compartir
  igual* sobre ejecutables le hace dudar a cualquiera que quiera meter los
  evaluadores en su propia cadena.
* **El repositorio viejo** `pkuschnirof/nac-spec` (**PND-080**), que el dueño
  separó explícitamente en el mismo mensaje como pregunta abierta: *"Cómo hacemos
  Eliminamos pkuschnirof/nac-spec ó lo ruteamos al nuevo?"*. Sin decidir **por escrito**, y **ejecutada de hecho el mismo día**:
  medido el 2026-11-27 contra la API de GitHub, el repositorio viejo está
  **archivado** (`archived: true`), su descripción y la primera línea de su
  README dicen *"HISTORICAL ARCHIVE -- NAC v1.0 (frozen 2026-05-10)"* y mandan
  a `github.com/yujinapp/nac-spec`, y su `homepage` apunta a
  `https://yujin.app/nac-spec/`. Último empuje: 2026-11-07, el mismo día de la
  pregunta. O sea que de las tres salidas que **PND-080** planteaba
  ---archivar, reapuntar o privar--- el dueño tomó las dos primeras y las
  ejecutó él mismo, como hizo con el interruptor de Urazuke (D-06). La
  decisión quedó escrita en el acto y no en una frase, y este párrafo es el
  registro de haberla medido.
* **El nombre.** El dueño pidió en la misma sesión *"considera ir reemplazando
  nac3 por nac-spec"*. Registrado con su análisis y su medición en **PND-084**,
  sin ejecutar nada: toca el ámbito de npm y los identificadores del protocolo,
  que es la clase de cambio que rompe adoptantes.

---

## D-06 -- El método Urazuke queda suspendido en este proyecto

**Traída al dueño:** no se trajo. El dueño lo decidió y lo ejecutó él mismo en la
configuración de Forge, en medio de la sesión del 2026-11-07.

**Decisión del dueño, 2026-11-07, textual:**

> Apaga el método urazuke, no le des bolilla por ahora. Ya lo apagué del config.

**Qué eligió:** suspender --- *"por ahora"*, no derogar. Se escribe acá porque
tiene dos consecuencias verificables que una sesión futura descubriría a los
golpes.

**Consecuencia.** Los verbos `yujin.urazuke.*` y **`yujin.evidence.run`**
contestan *"Urazuke is disabled for this Forge"*. O sea: **el proyecto ya no
puede producir recibos de evidencia**, y el registro de pendientes exige la terna
(prueba en rojo + verde + regresión) para cerrar con `shipped`. El cierre de
PND-083 de hoy tuvo que usar la salida escrita del propio registro
(`sin_recibos_porque`), con los tres comandos y sus resultados transcriptos para
que el dueño los pueda correr tal cual. Mientras la suspensión siga, **todo
cierre de código va a quedar contado como excepción** en `pending stats`. Eso no
es un efecto secundario molesto: es la medida de la suspensión, y conviene que se
vea.

**Lo que NO cambia:** las tareas `[WFL-001]` siguen abiertas en el registro
(PND-004 a PND-028) y el trabajo sigue saliendo del registro, no de la impresión
(sección 5 de `CLAUDE.md`). Lo que se apagó es la escalera y sus recibos, no la
disciplina del registro ni el contrato de convivencia.

---

## D-07 -- El nombre: `nac-spec` es el nombre público, el paquete sigue siendo `@nac3/*`

**Traída al dueño:** 2026-11-07, desde el registro de pendientes (**PND-084**),
donde el pedido quedó registrado con su medición y sin ejecutar nada. El pedido
original había sido *"considera ir reemplazando nac3 por nac-spec"*, y lo que se
le trajo fue que **no es una cosa, son tres**, con costos que se separan en dos
órdenes de magnitud: la vidriera (gratis y reversible), el ámbito de npm (rompe
adoptantes) y los identificadores del protocolo (rompe a todo adoptante).

**Decisión del dueño, 2026-11-07, textual:**

> 2) nac-spec como nombre público. Paquete sigue nac3.

**Qué eligió:** **la capa 1 sola.** `nac-spec` es el nombre con el que el
proyecto se presenta y por el que se lo busca; `NAC3` sigue siendo el nombre del
protocolo en el texto normativo; el paquete y los identificadores no se tocan.

**De dónde salió el reencuadre, para que no se reabra.** La medición del
2026-11-07 encontró dos cosas que apuntan en direcciones distintas. Buscar
*"nac3"* **no** devuelve este proyecto: el nombre ya pertenece al compilador NAC3
de ARTIQ/M-Labs y a una sigla de materia universitaria brasileña. Y `nac-spec`,
`nacspec` y `@nac-spec` están **libres** en npm (`npm view` → 404 los tres,
2026-11-07), así que quien busque ese término encuentra sólo a este proyecto. Pero
la misma medición mostró que **los que llegan no llegan por el nombre**: llegan
por lo que el sistema hace. Entonces el problema nunca fue cómo se llama el
protocolo, era que el *nombre* estuviera cargando con el trabajo de que lo
encuentren, y eso se resuelve en la vidriera y no en el contrato.

**Consecuencia -- lo que queda aplicado.**

* **Las etiquetas de GitHub** (`yujinapp/nac-spec`): `nac-spec` entró entre las
  veinte que GitHub permite, y salió `javascript`, que era la más genérica.
  Verificado releyendo `gh repo view yujinapp/nac-spec --json repositoryTopics`.
* **La descripción del repositorio** abre con `nac-spec` y nombra al protocolo
  enseguida: el nombre público primero, el nombre del protocolo después. Es
  metadata y se revierte con una llamada.
* **Los dos lugares donde el proyecto ya se publicaba así** quedan como estaban,
  porque ya eran correctos: el repositorio se llama `nac-spec` y el sitio vive en
  `/nac-spec/` (**D-02**).

**Pendiente -- lo que la decisión habilita y todavía no puede viajar.** Las
`keywords` y la `description` de npm **viajan adentro del paquete**: no se editan
desde la web, sólo publicando. Y `runtime/package.json` está bajo el candado que
compara el paquete publicado contra el árbol de **esa** versión, así que editarlo
con la 2.5.2 ya publicada pone en rojo cada empujón --- con razón. La mejora
queda medida y lista para viajar en el próximo cambio de versión (**PND-088**).
No se sube una versión sólo para esto: la versión se declara una sola vez y
arrastra los generadores, las 273 páginas, las nueve traducciones y la firma del
contrato.

**Lo que esta decisión NO hace, dicho por su nombre.**

* **No renombra el paquete.** `@nac3/runtime` sigue siendo el nombre publicado.
  npm no renombra: se publica un nombre nuevo y se deprecia el viejo, y los dos
  quedan para siempre. Y las **dos puertas de entrega** de este proyecto
  (sección 2 de `CLAUDE.md`) --- traer el tarball de vuelta y compararlo byte por
  byte, verificar el sitio desde afuera --- pasarían a ser tres o cuatro.
* **No toca los identificadores del protocolo.** `data-nac-id`, `data-nac-role` y
  los demás quedan congelados: 631 archivos del árbol los llevan, el `SPEC.md`
  declara que no se traducen --- idénticos letra por letra en las nueve
  traducciones --- y cambiarlos rompe a cualquier adoptante, que es lo que la
  **regla 10** del contrato de convivencia prohíbe hacer en silencio. Dato que
  conviene no perder: los atributos se llaman `nac`, **no** `nac3`, así que la
  colisión de nombre no los toca.
* **No cambia el texto normativo.** `SPEC.md` sigue llamando al protocolo NAC3.

**La medición que corrigió el precio, y que quedó registrada aparte.** Lo que se
le había dicho al dueño el 2026-11-06 --- que el paquete tenía 620 descargas en
un mes y el repositorio 492 clonados de unos 140 orígenes "que no son tu propia
cadena de despliegue" --- **era falso en su segunda mitad**. Medido día por día:
473 de las 620 descargas cayeron en dos días, los dos en que se trabajó el
candado que **baja el paquete publicado** para compararlo contra el árbol, y los
picos de clonados caen en los días de 14 y 7 corridas de la cadena. O sea que el
proyecto se fabrica sus propias descargas y no hay un solo adoptante externo
demostrable. Eso **abarata** renombrar, no lo encarece, y el dueño eligió igual
no renombrar: lo que sigue siendo caro --- dos nombres para siempre, dos puertas
que se vuelven cuatro --- es independiente del tráfico. La medición está en
**PND-076** y en `docs/internal/`.

---

---

## D-08 -- La escalera Urazuke se vuelve a encender, y la razón es externa al proyecto

**Traída al dueño:** no se trajo. El dueño lo decidió por su cuenta en la sesión
del 2026-11-11, mientras se recalculaba el pendiente para la postulación a
Alignerr. **Revierte D-06** --- que había suspendido el método *"por ahora"* el
2026-11-07 --- sin contradecirla: D-06 decía *por ahora*, y acá se terminó el
*por ahora*.

**Decisión del dueño, 2026-11-11, textual:**

> Justamente me interesa prender la escalera urazuke. Es el mayor jugo que le
> puede servir a alignerr para entrenar sus modelos para hacer software.
> Recalcula.

**Qué eligió, y lo que lo hace distinto de D-06.** La escalera vuelve a estar
vigente en este proyecto, y el motivo **no es** que el método mejore el software
de nac-spec: es que **el recorrido de la escalera es el producto**. Lo que un
entrenador de modelos puede usar no es el árbol terminado, es la traza: 25
peldaños, cada uno con su consigna, sus artefactos en rutas declaradas, y un
**veredicto de máquina** --- verde o rojo --- que no sale del resumen del agente.
Eso convierte a este proyecto en un generador de trayectorias etiquetadas, y es
la razón por la que se paga el costo del método en vez de ahorrarlo.

**Consecuencia inmediata, y hay que decirla porque todavía no está hecha.** Lo
que el dueño apagó el 2026-11-07 fue el **interruptor de la configuración de
Forge**, no una regla escrita. Sondeado el 2026-11-11 a las 17:5x UTC,
`yujin.urazuke.status` seguía contestando *"Urazuke is disabled for this Forge
(Settings > Urazuke)"*. **La decisión está tomada y el interruptor sigue
apagado**: lo prende el dueño en *Ajustes > Urazuke*, igual que lo apagó. Hasta
que lo prenda, `yujin.urazuke.*` y `yujin.evidence.run` siguen negándose y los
cierres siguen usando la salida escrita (`sin_recibos_porque`), contados como
excepción. Esta entrada queda escrita **antes** de que el interruptor cambie,
para que una sesión futura no lea la decisión y suponga el estado.

**Consecuencia sobre el plan, medida y no supuesta.** El reporte de handoff
declaraba la escalera como una banda **adivinada** de 60 a 100 horas de modelo.
En el mismo turno el dueño aportó el insumo que faltaba --- `C:/urazuke-exp`, el
experimento donde un sistema mucho más chico recorrió la escalera entera --- y
con eso la banda se reemplazó por una estimación calibrada contra una corrida
medida: el brazo C1 cerró **los 24 peldaños en 44 turnos y 2.790 minutos de
reloj** (46,5 h), partiendo de 36 archivos y 5.920 líneas y terminando en 550
archivos, 66.342 líneas y **101 candados**. Escalado a nac-spec --- 85.076 líneas
de código único, 48 scripts, 273 páginas generadas y diez idiomas --- la escalera
pasa a **~135 horas de modelo** y **~164 horas del dueño**, y el pendiente
completo pasa de ~230 a **~400 horas del dueño**. El detalle, peldaño por
peldaño, vivía en el reporte de traspaso del 11-nov, dado de baja del árbol el
2026-11-13; queda en la historia de git.

**Lo que esta decisión NO decide.** No decide el reparto de las siete superficies
(**PND-096**), que sigue siendo la pregunta que mueve el total entre 320 y 510
horas. No decide si nac-spec se postula efectivamente a Alignerr. Y no promete
que el método mejore el resultado: el experimento que lo mide **falsó su propia
hipótesis central** --- los dos brazos comparados satisficieron 27 de 27
criterios de aceptación, idéntico --- y eso viaja escrito en el reporte, porque un
comprador que lo descubra solo deja de creer el resto.

---

## D-09 -- Publicar los seis enganches del contrato de extensión antes de firmar

**Traída al dueño:** 2026-11-11, con la medición de lectura superficie por
superficie (`docs/internal/CANVAS_HOOKS_AUDIT_2026-11-11.md`, **PND-109** y
**PND-110**) y la pregunta de calendario: lo que entre al repositorio público
durante el término del contrato de Alignerr es de titularidad discutible, así
que los enganches se publican antes de firmar o no se publican.

**Decisión del dueño, 2026-11-11, textual:**

> Hazlo todo sin frenar, commit, push y publish haciendo prueba contra app real.

**Qué eligió:** los seis enganches se construyen y se publican, los seis, en una
sola versión, con el recibo contra una aplicación real que **PND-095** pedía
desde que la sección 15 existe. No eligió entre las dos salidas que la medición
ofrecía para E-3 (declarar el patrón del nodo espejo, que no toca código, o
agregar el noveno backend, que obliga a subir la versión de la especificación):
dijo *todo*, y el agente ejecutó la segunda, que es la que hace falta para que
el evento de una librería real -- el `moveend` de Leaflet -- entre al protocolo
sin pegamento escrito a mano. Por eso esta versión es **2.6.0** y la
especificación pasa a **2.6**: lo exige la propia 15.4.

**Consecuencia -- lo que se publicó** (RFC V26-01, `rfcs/README.md`):

* `NAC.plugins()` / `NAC.describePlugin(slug)` (15.10), `label` / `hint` /
  `params` tipados en el manifiesto (15.11), el backend `emitter-listen` (15.4),
  `NAC.registerApiHandle` + `args_order` para `sdk-call` (15.4), el espacio de
  códigos `plugin.` (15.9) y el arreglo de falla cerrada de
  `synthetic-mutation` (15.4, el defecto de **PND-110**).
* Recibos: `runtime/test/stage13-plugin-hooks.mjs` (67 verificaciones, con su
  rojo contra los bytes de 2.5.2) y `demos/v26-leaflet-plugin/` manejado por
  `scripts/run-demo-v26-leaflet-plugin.mjs` (37 verificaciones contra un Leaflet
  1.9.4 real, cada efecto comprobado dos veces: por el protocolo y por la API de
  la propia librería).

**Consecuencia -- tres discrepancias quedan cerradas por esta decisión, y hay
que decirlo porque la regla 10 las reservaba para el dueño.** Decidir *hacer
E-4* y *hacer E-6* es decidir **D-12** (el espacio de códigos de error de
plugin) y **D-13** (la referencia de React que la motivación de 15.1 nombraba y
el backend no alcanzaba). Y al reescribir la fila de `sdk-call` de la tabla 15.4
-- que E-4 obliga a reescribir -- el modo `read` quedó **declarado**, que es
exactamente lo que pedía **D-10**. Las tres se cierran en
`docs/DISCREPANCIES.md` citando esta entrada. **D-09** (el `NAC.set_source` que
15.7 cita y no existe) y **D-11** (el timeout de lectura declarado en 1000 ms
contra los 5000 del código) **no se tocaron** y siguen esperando al dueño.

**Abierto -- lo que esta decisión NO resolvió.**

* El reparto de las siete superficies (**PND-096**) sigue sin decidir. Lo que
  esta versión hace es **abaratarlas**: las horas de "puerta (b)" que cada ficha
  contaba por separado ya están pagadas una sola vez.
* La capa 3 (un agente Pilot real manejando el demo) **no se corrió** para
  V26-01. Está escrito así en el índice de RFCs, no insinuado.
* El calendario que motivó la pregunta sigue en pie: si el dueño firma, a partir
  de la fecha efectiva **no entra un commit más a nac-spec**, y lo nuevo vive en
  otro repositorio enganchado por este contrato -- que es, exactamente, lo que
  esta versión vuelve mecánicamente posible.

---

## D-14 -- Las ocho decisiones de la task force, delegadas en bloque

**Traída al dueño:** no se trajo. **El dueño la delegó**, el 2026-11-24, al
ordenar la task force sobre la lista integrada de bugs. Frase textual:

> «OK. Registra como quieras, pero empieza a resolver todo. NO paramos hasta que
> esté todo resuelto. Toma tú las decisiones que consideres más apropiadas en
> cada caso, no me preguntes. Avanza decididamente. Tests completos en cada
> tanda (con red mutations y navegando cada elemento nac) Go for it»

**Qué habilita, y qué NO.** La regla 10 del contrato de convivencia reserva al
dueño toda diferencia entre lo que el código hace y lo que el texto normativo
dice. Esta frase delega **esas decisiones** al agente para el alcance de la
task force, y queda escrita acá para que se vea que no se decidieron por cuenta
propia. Lo que la frase **no** delega --- y no se tomó --- es el ejercicio de la
autoridad del dueño fuera del trabajo: la firma del índice del contrato quedó
**sin hacer** aunque la clave privada está en la máquina y sin frase de paso
(**PND-119**), porque una firma es una atestación del dueño y no un paso del
build. Tampoco se hizo `git push`.

**Criterio que esta tanda se dio a sí misma, y aplicó en las ocho:** ante la
duda gana el adoptante. Nada que rompa a quien ya consume el paquete; cuando el
código y el texto discrepan se corrige el que no tenga adoptantes colgando; y
cuando una decisión cambia comportamiento observable, el comportamiento anterior
tiene que haber sido el defecto, no solo lo menos elegante.

**Las decisiones tomadas, una por una.**

* **D-14.1 -- El orden del respaldo de idiomas de `t()` (TF-A10).** Se deja
  **como está**: pedido → `es` → `en` → primero disponible. Preferir el
  castellano sobre el inglés contradice que el inglés sea el texto normativo,
  pero cambiarlo le cambia el texto visible a cualquier adoptante cuyo catálogo
  tenga castellano y no el idioma pedido, y eso es daño a cambio de coherencia
  conceptual. Lo que **sí** se arregló es que el orden no estuviera escrito ni
  probado en ninguna parte: ahora está fijado por prueba en
  `runtime/test/i18n-catalog.mjs`, de modo que no pueda cambiar por accidente ---
  que era el riesgo real.

* **D-14.2 -- `locale()` con un idioma inexistente (TF-A08).** Pasa a
  **rechazar**. Avisaba por consola y asignaba igual, que es lo peor de las dos
  cosas: el runtime quedaba reportando un idioma que no puede resolver, y ---
  silenciosamente --- un `ar` mal escrito dejaba de aplicar `dir=rtl` y la
  página renderizaba árabe de izquierda a derecha. Se puede rechazar sin dejar a
  nadie colgado porque la salida ya existía desde la 2.0:
  `setSupportedLocales()`, documentada como «extend supported list». Y el
  archivo ya era incoherente consigo mismo --- `setRTLLocales`,
  `setSupportedLocales` y `set_provenance_secret` lanzan.

* **D-14.3 -- `registerCatalog` pisando claves (TF-A09).** Pasa a **fusionar por
  idioma**, con `{ replace: true }` para la semántica anterior. Reemplazaba la
  entrada completa de una clave, así que corregir el inglés borraba los otros
  nueve idiomas, y la cadena de respaldo lo tapaba devolviendo castellano: el
  síntoma salía en otro idioma y otra pantalla. El runtime ya había decidido
  esta misma pregunta al revés una vez --- `syncPlugin` existe para reemplazar en
  vez de agregar, porque agregar era el default --- y el catálogo solo tenía la
  mitad destructiva.

* **D-14.4 -- Las dos definiciones de «visible» (TF-A12).** Se unifican en
  **una**, y la pregunta del agente es la que gobierna: «¿se puede percibir y
  operar esto?». `aria-hidden` entra porque NAC3 vive al lado del árbol de
  accesibilidad y un elemento sacado de ese árbol no es algo sobre lo que un
  agente pueda actuar; `opacity: 0` entra porque un usuario no lo ve. El hash de
  concurrencia usa el mismo predicado y queda un poco más estricto: un control
  que se desvanece ahora mueve el hash, lo cual es **más** correcto para un
  chequeo de concurrencia, no menos. De paso se cerró un alcance sin guarda
  (`ownerDocument.defaultView.getComputedStyle`) que hacía que una de las dos
  lanzara y la otra no.

* **D-14.5 -- El POST del editor con el texto del usuario (TF-A11).**
  **Apagado por omisión**, y declarable en `js/nac.js`
  (`NAC.editor_ai_endpoint`). El matiz que la lista ya había corregido se
  mantiene: la dirección era **relativa**, así que iba al origen del propio
  anfitrión y nunca fue una fuga a un tercero. Sigue estando mal por dos razones
  que sobreviven a esa corrección: una biblioteca no manda el texto del usuario
  a ningún lado sin que el anfitrión lo pida, ni siquiera a su propio servidor;
  y la única vía de configuración vivía en **otro archivo**, así que quien
  cargaba `js/nac.js` solo --- la forma documentada --- no podía ni redirigirlo
  ni apagarlo.

* **D-14.6 -- El borrado de DOM del anfitrión (TF-A01).** El runtime **no borra
  nada** por omisión. Eliminaba un nodo del documento del anfitrión por el
  nombre de una clase CSS del demo de este repositorio; la clase existe acá, lo
  que nunca existió es el acuerdo. Un anfitrión que quiera el borrado lo declara
  en el idioma del resto del protocolo: `data-nac-drop-placeholder` en el
  destino. Los dos demos de este árbol lo declaran, que es la simetría
  productor/consumidor de la regla 14 aplicada en el mismo commit.

* **D-14.7 -- Los 80 ms del arrastre (TF-A02).** Se vuelven **configurables** y
  el **default no se mueve**. Bajarlo a cero le cambiaría el tiempo de la caída
  a cualquier adoptante que hoy la tiene, y el que disfrutaba del pulso de foco
  lo perdería sin haberlo pedido. El defecto era que no se podía elegir, no el
  número.

* **D-14.8 -- El acotado silencioso de `reorder` y los tres límites (TF-A06,
  TF-A07).** `reorder` ahora informa `requested_index` y `bounded` además de
  `to_index`, de modo aditivo: «lo moví donde pediste» y «lo moví hasta donde
  llegaba» dejan de ser la misma respuesta. Y los tres acotados **estaban
  bien**: mover entre n tiene n posiciones, insertar en n tiene n+1. La decisión
  fue **no tocarlos** y escribir el motivo en los tres sitios, porque el defecto
  era que un lector no podía distinguir una asimetría deliberada de un error de
  copiado.

**Consecuencia.** Las ocho quedan con prueba y con mutante en rojo. **D-09** (el
`NAC.set_source` que 15.7 cita y no existe) y **D-11** (el timeout de lectura
declarado en 1000 ms contra los 5000 del código) se deciden aparte, en D-15,
porque son del texto normativo y no del runtime.

**Abierto.** `payload_schema` (TF-A15) y los dos interruptores de migración
(TF-A13) **no se decidieron acá**: son cambios del texto normativo publicado,
con RFC, catorce días de comentario público y nueve traducciones. Siguen
esperando, y la delegación del 2026-11-24 no alcanza para abrir un período de
comentario público en nombre del dueño.

---

## Nota sobre la numeración, antes de seguir

Este archivo salta de **D-09** a **D-14**. No falta nada: los números D-10 a
D-13 que aparecen citados en la prosa de D-09 son entradas de
`docs/DISCREPANCIES.md`, que tiene su propio espacio de numeración D-nn. Las
cinco entradas de abajo (D-12, D-13, D-15, D-16, D-17) son de **este** archivo
y las cita el código por esos nombres. Dos espacios de numeración con el mismo
prefijo es una trampa que ya estaba puesta; lo que se puede hacer sin romper
citas es decir dónde está.

---

## D-12 -- Los seis campos de evento heredados se congelan: la promesa de borrado se retira

**Traída al dueño:** no se trajo. Sale de la delegación del 2026-11-24 (**D-14**),
alcance TF-A03.

**Lo medido.** Seis campos de `detail` -- `from_nac_id` (cuatro sitios),
`over_nac_id`, `target_nac_id`, más los alias viejos `nac_id`, `id`, `step_id`,
`column_nac_id` y `filter_nac_id` -- venían con la promesa **«Will be removed in
v2.0»** impresa en la consola de cada adoptante. La v2.0 salió, y después la
2.1, la 2.2, la 2.3, la 2.4, la 2.5 y la 2.6: los campos siguen todos. Una
promesa que sobrevive tres majors no es una deprecación, es ruido que le enseña
al autor a ignorar el aviso.

**Lo que ningún documento había notado, y es la razón de la decisión:** los
campos **son claves de resolución**. El matcher que decide si un evento
pertenece a un elemento (`_eventMatchesElement`) los LEE. Borrarlos no retira
seis líneas: rompe en silencio `click()`, `wait_for()` y
`assert_event_fired()` en cualquier anfitrión que emita sólo el alias -- que es
exactamente el anfitrión para el que los alias existen.

**Qué se decidió.** Los ocho alias **quedan para siempre**. El canónico sigue
siendo el campo que hay que emitir, y el aviso lo dice **sin nombrar una versión
que no puede cumplir**. Cambió el texto del aviso y los comentarios de los tres
sitios; no cambió una sola línea de comportamiento.

**Recibo.** `runtime/test/frozen-promises.mjs`, sección 1: los ocho alias, uno
por uno, cada uno resolviendo un `click()` cuyo evento de completitud lleva
**sólo ese campo** y se dispara sobre el documento, así que `event.target`
tampoco puede resolverlo. Tres de ellos con su mutante: quitado el alias del
matcher, el click deja de resolver y muere por timeout. Más un candado de texto
sobre `js/nac.js`: ningún comentario ni mensaje promete ya el borrado en v2.0.

---

## D-13 -- Los dos interruptores de migración son permanentes

**Traída al dueño:** no se trajo. Delegación del 2026-11-24 (**D-14**), alcance
TF-A13.

**Lo medido.** `NAC.HARD_DEDUP` decía «The flag is removed in v2.6 (enforcement
becomes unconditional)» y `NAC.STRICT_VERSIONING` decía «Removed in v2.6
(becomes unconditional)». Las dos frases estaban escritas **corriendo dentro de
la 2.6**, con las banderas presentes y consultadas en ocho lugares.

**Qué se decidió: el borrado se retira, los dos escapes son PERMANENTES**, y los
dos defaults quedan en `true`. Dos razones medidas:

* Un anfitrión que puso `HARD_DEDUP = false` para pasar una migración empezaría
  a recibir excepciones **al actualizar, sin haber cambiado una línea propia** --
  la forma más limpia de romper a un adoptante.
* `STRICT_VERSIONING` incondicional obliga a que **toda** llamada a **todo**
  verbo mutante lleve un `expected_*`. Un adoptante que hoy maneja `click()` sin
  concurrencia optimista deja de funcionar en la actualización.

Y el escape es portante en este mismo árbol: `stage11-plugin-id-dedup.mjs` y
`stage12-snapshot-versioning.mjs` manejan los dos lados del interruptor, y
`roles-click.mjs` apaga `STRICT_VERSIONING` para poder manejar un click.

**Nota de corrección, y conviene que se vea.** La entrada **D-14** dejó escrito
que TF-A13 era «cambio del texto normativo publicado, con RFC, catorce días de
comentario público y nueve traducciones», y por eso la dejó esperando. Medido
hoy: **las dos banderas no aparecen en `SPEC.md`** (cero ocurrencias de
`HARD_DEDUP` y de `STRICT_VERSIONING` en el texto normativo). La promesa de
borrado vivía en comentarios de código y en el aviso de consola, no en la
especificación, así que retirarla **no es un cambio del texto normativo** y no
necesitaba el período de comentario. La afirmación de D-14 era falsa por no
haber medido; queda corregida acá en vez de editada allá.

**Recibo.** `runtime/test/frozen-promises.mjs`, sección 2: los dos defaults; el
escape de dedup manejado en los dos sentidos (con la bandera encendida la
página con dos raíces es rechazada, apagada registra); el escape de concurrencia
en los dos sentidos (`version_required` encendido, el click aterriza apagado); y
el candado de texto. Cuatro mutantes: cada default dado vuelta, el escape
soldado, y el aviso.

---

## D-15 -- `payload_schema` queda informativo: la pregunta abierta se cierra en «no»

**Traída al dueño:** no se trajo. Delegación del 2026-11-24 (**D-14**), alcance
TF-A15.

**Lo medido.** `payload_schema` se declara en los manifiestos y **nunca se
valida**: cero lecturas en `js/nac.js`, cero en `js/nac-v2-extensions.js`, seis
menciones en `SPEC.md`. La sección 5 ya lo declaraba informativo; la sección 13
lo tenía como pregunta **ABIERTA y sin fecha**, prometida para la 2.4 y nunca
entregada.

**Qué se decidió: no. Queda informativo, exigirlo no es parte del protocolo.**
Tres razones, por peso:

1. Un agente **no puede distinguir** un anfitrión que valida de uno que no, así
   que un esquema que exigen ALGUNOS runtimes es peor que uno que no exige
   ninguno: el agente tiene que validar antes de enviar en los dos casos -- que
   es lo que la sección 5 ya le dice.
2. Activarlo volvería **candidato al rechazo, al actualizar, a cada manifiesto
   que ya está en campo**: el campo se aceptó y nunca se verificó desde la 2.3,
   así que el esquema de nadie tuvo que estar bien nunca.
3. La gramática es un subconjunto con forma de JSON-Schema **justamente** para
   que un runtime no tenga que traerse un validador. Formalizarla deshace la
   razón por la que tiene esa forma.

**Lo mismo que D-13: la nota de D-14 decía que esto necesitaba RFC con catorce
días de comentario público.** Medido: el período de comentario que la sección
13.5 exige es «for any change that affects the public API or wire formats». Esta
decisión **no cambia** ni la API ni el formato: deja el campo exactamente como
está y cierra una pregunta, que es lo contrario de agregar una exigencia. Lo que
cambió en el texto es la fila de la sección 13 (de ABIERTA a DECIDIDA) y la
frase de la sección 5 que apuntaba a esa fila **como abierta** -- que al cerrarla
pasaba a ser falsa. Si el dueño considera que cerrar una pregunta abierta
igualmente merecía el período público, esta entrada es el lugar donde revertirlo
cuesta una línea.

**Recibo.** `runtime/test/frozen-promises.mjs`, sección 3: el esquema viaja
intacto por `NAC.manifest()`; `invoke()` despacha una carga que viola **todas**
las reglas declaradas (requerido ausente, largo excedido, enum ignorado, clave
no declarada) y el anfitrión la recibe textual; la llamada resuelve. Mutante: un
runtime con la validación puesta -- que es el futuro contra el que este candado
existe -- rechaza la carga y la prueba lo detecta.

---

## D-16 -- El tiempo de espera de una lectura de estado: se corrige el texto, no el código

**Traída al dueño:** no se trajo. Delegación del 2026-11-24 (**D-14**), alcance
TF-A20. Cierra la discrepancia **D-11** de `docs/DISCREPANCIES.md`.

**Lo medido.** La sección 15.9 publicaba «`timeout_ms` (default 5000 for verbs,
1000 for state reads)». **Ninguna versión implementó nunca los 1000.** El único
backend que puede dar timeout (`script-bridge`) lee
`binding.timeout_ms || 5000` y no mira quién lo llamó.

**Qué se decidió: gana el código.** Bajar el default de una lectura a 1000 haría
que un backend que contesta en 1.4 s **empiece a dar timeout sólo por
actualizar**, sin que cambie nada en el código del adoptante -- daño silencioso,
que la regla SQ 0.3 prohíbe. Al revés, una lectura que falla más lento de lo
anunciado cuesta **latencia**; la otra dirección cuesta **corrección**. Y es la
regla 10 del contrato aplicada tal cual: el comportamiento actual es la
especificación. El anfitrión que necesita que una lectura falle rápido lo declara
por binding (`timeout_ms`), que es donde la decisión le pertenece.

**Recibo.** `runtime/test/frozen-promises.mjs`, sección 4: el plazo que el
runtime **arma** se captura (se reemplaza `setTimeout` por un espía), así que los
5000 están medidos y no leídos de un comentario -- un verbo arma 5000, una
lectura de estado arma 5000 y nunca 1000. Un binding con `timeout_ms: 40` falla
en 40 ms, manejado de punta a punta. Mutante: el default de la lectura cortado a
1000 pone la prueba en rojo.

---

## D-17 -- El código alcanza al texto publicado: firma de manifiestos, `set_source` y el validador que sondea

**Traída al dueño:** no se trajo. Delegación del 2026-11-24 (**D-14**), alcance
TF-A16, TF-A17 y TF-A19. Cierra la discrepancia **D-09** de
`docs/DISCREPANCIES.md`.

**El patrón de las tres, y es el mismo:** la especificación publicaba una
capacidad y el runtime no la tenía. No son tres discrepancias de opinión: son
tres promesas incumplidas, y la única salida que no le miente a un adoptante es
**construirlas**, porque la otra -- borrar la promesa del texto -- le quita algo
que ya podía estar usando.

* **TF-A17 -- manifiestos firmados con HMAC (sección 7.2, publicada desde la
  1.9).** Ejemplo trabajado y todo: registrar el secreto del inquilino, pasar un
  bloque `provenance`, «el runtime calcula el HMAC esperado ... y rechaza los
  manifiestos cuya firma no coincide». Nada de eso existía.
  `sign_provenance` / `verify_provenance` firman el `detail.source` de un
  **evento** y nunca miraron un manifiesto. Ahora:
  `set_manifest_secret`, `sign_manifest`, `verify_manifest` y
  `manifest_provenance`, con la verificación **sincrónica** dentro de
  `register()`. El SHA-256 está escrito a mano a propósito: `register()` es
  sincrónico y lanza, así que montado sobre `crypto.subtle` sólo podría rechazar
  **después** de haber dejado el manifiesto vivo, que es daño silencioso con
  pasos intermedios. Seguridad del adoptante: sin secreto registrado no se
  verifica nada y `manifest_provenance()` contesta `verified: null`, que
  significa **nadie pudo saber** y no es sinónimo de `false`. Cierra la
  auditoría **N-36** y **PND-045**: una herramienta ya puede decidir el primer
  requisito del nivel 3.
* **TF-A19 -- `NAC.set_source(...)` (sección 15.7, publicada desde la 2.5).**
  El texto decía que un anfitrión «MAY override via the existing
  `NAC.set_source(...)` mechanism» y el mecanismo no existía: cero ocurrencias
  en `js/`. Toda llamada quedaba sellada `source:'agent', trusted:false`, así que
  un auditor no podía distinguir una persona de un robot. Es una **atestación
  del anfitrión**, no una medición -- el modelo de amenaza (7.3) ya concede que
  un agente con acceso de usuario puede hacer todo lo que el usuario puede,
  incluido llamar a esto --, así que cada cambio de la declaración emite
  `nac:source_changed` y el override queda él mismo en el registro. El default
  no se movió.
* **TF-A16 -- `validate_global(opts)` lee `probe` (secciones 5.2 y 10.1).** La
  firma publicada llevaba `opts?: {probe?: boolean}` desde la 2.5 y la función
  **no tomaba argumentos**: `{probe:true}` se aceptaba y se ignoraba, así que el
  chequeo de nivel 3 era el de nivel 2 con un umbral más estricto (auditoría
  **N-35**). `probe` ahora está **definido** e implementado, con dos grupos
  nuevos: `ambiguous` (un id declarado sobre dos o más nodos, así que `find()`
  lo resuelve por orden del documento) y `unreachable` (montado pero detrás de
  `aria-hidden`, de `inert`, o sin mostrarse, que es lo que `click()` rechaza).
  Los dos grupos existen siempre y están vacíos si no se sondea, así que un
  consumidor de la 2.5 lee el mismo informe.

**Consecuencia que no era opcional: la versión es 2.7.0 y la especificación
2.7.** Los dos códigos de hallazgo nuevos no pueden salir en un parche -- la
sección 10.1 publica que «finding codes are stable across patch releases; new
codes only in minor bumps» --, y seis funciones nuevas tampoco. El trabajo de
las tandas 1 a 4 estaba preparado como **2.6.1** y **nunca se publicó**: la
renumeración es anterior a cualquier `npm publish`. La entrada 2.6.1 **queda en
la cadena del contrato** en `api/v/2.6.1/`, porque la cadena es append-only
contra git HEAD y un candado refuta el purgado; así que la cadena lee
2.6.0 -> 2.6.1 -> 2.7.0 y la del medio es una entrada que nadie pudo instalar.

**Y el período de comentario público de catorce días.** La sección 13.5 lo exige
«for any change that affects the public API or wire formats». Medido contra ese
criterio: las tres **no cambian** la API publicada, la **implementan** -- las
tres firmas estaban publicadas (5.2, 7.2, 15.7) y lo que faltaba era el código.
Lo que el texto normativo ganó es la **semántica de `probe`**, que define un
parámetro ya publicado, y la cadena de respaldo de idiomas de la sección 4.3,
que escribe un comportamiento que el runtime resuelve desde la 2.0. Ninguna
agrega una exigencia nueva a un anfitrión. Las funciones de runtime que **no**
están en el texto (`set_manifest_secret`, `sign_manifest`, `verify_manifest`,
`manifest_provenance`, `get_source`) son superficie del runtime de referencia,
no del protocolo. Si el dueño lee el criterio más ancho que esto, lo que
corresponde es un RFC retroactivo antes de publicar a npm -- y conviene decirlo
ahora, porque **la publicación todavía no ocurrió** (PND-067, PND-119).

**Recibo.** `runtime/test/manifest-hmac.mjs` (60 verificaciones, 11 mutantes en
rojo: el dígito contrastado contra un vector fijo escrito en el archivo, contra
`node:crypto` y contra una reimplementación independiente de la serialización
estable; fail-closed; el adoptante sin secreto; las dos formas de llamada y
`syncPlugin`; el reenvío del secreto desde el módulo de extensiones).
`runtime/test/dispatch-source.mjs` (27 verificaciones, 6 mutantes).
`scripts/test-validate-global.mjs` (56 verificaciones, 11 mutantes).
`scripts/test-cli-levels.mjs` (34, con un navegador real: una página que firma
su manifiesto hace **pasar** el requisito de nivel 3, y una firma alterada no le
gana nada porque `register()` la rechaza en el navegador).

---

---

## D-18 -- Las dos frases de la sección 8 que pedían lo que no se puede dar

**Traída al dueño:** no se trajo. Delegación del 2026-11-24 (**D-14**), aplicada
a los dos pendientes que quedaban del bloque de la sección 8: **PND-046**
(auditoría N-37) y **PND-047** (auditoría N-38). Los dos estaban marcados
`user_blocked` con el cuerpo de la decisión ya redactado desde el 2026-10-26, y
los dos la delegación los alcanza: son diferencias entre lo que el texto
normativo dice y lo que el código hace.

**El patrón de las dos, y por eso van juntas.** Cada una es una frase de la
sección 8 que **ninguna página podía satisfacer**, por razones distintas, y en
los dos casos el validador de referencia ya hacía lo correcto y contestaba
`unverified` porque la frase no le daba resultado posible. No se reinterpretó la
frase -- eso es certificar contra un documento que nadie escribió -- se la
corrigió.

* **N-37 / PND-046 -- el nivel 2 pedía la forma HEREDADA del manifiesto.**
  Decía «Registers `tabs[]`, `fields[]`, `actions[]` arrays explicitly». Esas
  tres arrays son la forma heredada; la sección 4 documenta `elements[]` como la
  canónica. Leído literalmente -- que es como un validador tiene que leerlo --
  una página escrita como el documento manda NO alcanzaba el nivel 2, y la
  portada de este mismo proyecto es el caso: sus dos manifiestos usan
  `elements[]` y el validador la dejaba en FAIL. **Decidido:** la frase pide
  ahora que la superficie se declare EXPLÍCITAMENTE, en cualquiera de las dos
  formas publicadas. Lo que sigue fallando es lo que el requisito siempre quiso
  decir: un manifiesto que no declara ninguna de las dos y deja la superficie a
  la inferencia del DOM. El decididor se llama `manifest_declares_surface`
  porque ya no cuenta tres grupos.

* **N-38 / PND-047 -- el nivel 1 pedía un evento imposible.** Decía que todo
  elemento con rol `action` emite `nac:action:succeeded` DESPUÉS de su efecto.
  Cuando el efecto es navegar no hay después: la página se descarga y no queda
  nadie para emitir ni para escuchar. Medido el 2026-10-26: de los 39 elementos
  con rol action que declara la portada, **31 son enlaces planos**. **Decidido:**
  la frase exceptúa la navegación, y el elemento PUEDE emitir ANTES de navegar,
  que es lo que le permite a un agente esperar una confirmación. Lo que la
  decisión NO relajó, y es la línea que importa: una excepción que no midió nada
  no es un pase. Si ni una acción emitió, el veredicto queda `unverified`.

**El agujero gemelo, que la ficha no había visto.** Arreglar sólo la frase del
evento dejaba el nivel 1 igual de bloqueado, porque el requisito de al lado --
«`NAC.click(id)` funciona para cada id anunciado» -- tenía el MISMO problema: el
clic en un enlace aterriza (el elemento habría navegado; el validador cancela la
navegación en la fase de burbuja a propósito, para que la página sobreviva a la
medición) y después agota el tiempo esperando un evento de completitud que nadie
puede emitir. Se cerró también, con la misma línea de honestidad.

**Consecuencia medida, sobre la única página que nadie puede acusar de ser un
fixture conveniente:** la portada de este proyecto **ahora reporta NAC3
Conformance Level 2** con `npx nac3 validate <url> --drive`. Antes reportaba
nivel 1 con el requisito de nivel 2 en FAIL.

**El período de comentario público, otra vez.** Las dos frases RELAJAN el
requisito: ninguna página pierde un nivel que tenía y varias ganan el que la
redacción les negaba. El criterio de 13.5 («any change that affects the public
API or wire formats») no se toca -- no cambia una API ni un formato de cable --,
pero un nivel de conformidad es una afirmación pública, así que queda dicho acá
para que el dueño pueda revertirlo en una línea si lee el criterio más ancho.

**Recibo.** `scripts/test-cli-levels.mjs`, 42 verificaciones en navegador real:
una página que declara su superficie sólo con `elements[]` alcanza el nivel 2 y
el veredicto nombra la forma que leyó; una que no declara ninguna de las dos lo
pierde y el detalle dice que la superficie quedó a la inferencia, no que faltan
tres arrays; una página cuyas acciones son todas enlaces reales deja de ser
FALLADA y queda en `unverified` con el texto «an exemption is not a
measurement»; una página mixta -- un botón que emite y un enlace -- PASA, y el
detalle cuenta cuántas quedaron exceptuadas en vez de esconderlas en el pase.
Todo con el gate del contrato releyendo el mapeo: al cambiar las dos frases
cambiaron sus hashes y `scripts/contract-api.meta.json` exigió que alguien las
volviera a revisar, que es exactamente para lo que ese candado existe.

**Hallazgo nuevo que salió de esto, registrado y NO arreglado de paso (regla
3).** Con el sondeo andando de verdad, el validador encontró en la portada
**siete hallazgos `nac_id_declared_not_reachable`** -- `chat.lang`, `chat.tts`,
`chat.mic`, `chat.voice.always_on` y tres más: el panel de chat declara su
superficie en el manifiesto y la deja detrás de un contenedor oculto hasta que
alguien lo abre. No es un defecto del protocolo (por eso el hallazgo es
`warn`), pero bloquea el nivel 3, que pide cero hallazgos de cualquier
severidad. Queda como pendiente con su evidencia.

---

---

## D-19 -- Un id que nombra dos elementos se arregla donde hay generador, y se registra donde no

**Traída al dueño:** no se trajo. Delegación del 2026-11-24 (**D-14**). Salió de
cerrar **PND-030** y es el primer hallazgo del sondeo que **D-17** construyó,
apuntado a las páginas de este mismo proyecto.

**Lo medido, con la lista de excepciones vacía:** **211 elementos en 36 páginas**
llevaban un `data-nac-id` que otro elemento de la MISMA página también llevaba.
La sección 2 dice que un id nombra UN elemento y `find()` devuelve el primero,
así que esto no da error: hace que un agente opere el que el documento liste
primero, y reordenar el marcado cambia lo que hace el agente sin que nadie se
entere. Es, textualmente, el daño silencioso que el protocolo promete eliminar,
adentro del protocolo mismo.

**Dos causas, y la segunda es la fea.** Tres títulos `h4` se repiten dentro de
`SPEC.md` -- «Manifest declaration», «Why this matters», «Demos and tests» --, y
`slugify()` conservaba sólo `[a-z0-9]`, así que un encabezado escrito en árabe,
hindi, japonés o chino quedaba con el slug **vacío** y todos se llamaban
`spec.h4.`: diecisiete elementos bajo un nombre en la página árabe, quince en
otras tres.

**La decisión, en dos mitades, y la línea entre ellas es dónde hay un
productor.**

* **Donde hay generador, se arregla el generador.** `scripts/build-spec-html.mjs`
  desambigua ahora -- la PRIMERA aparición de un slug se queda con su id, así que
  ningún id que ya era único se mueve, y una repetición recibe `-2` -- y, cuando
  el título no tiene un solo carácter latino, cae a un hash corto **del texto del
  título**: lo único estable que hay, porque sobrevive a un reordenamiento del
  documento, que un contador posicional no. Las diez páginas generadas del SPEC
  pasaron de 82 elementos ambiguos a **cero**.
* **Donde no hay generador, se registra.** Los 129 restantes están en 26 páginas
  -- los manuales y las guías en nueve y diez idiomas, más dos demos -- que
  renderizó una herramienta que **no está en este repositorio**. Arreglarlas a
  mano produciría veintiséis artefactos que nadie puede regenerar, que es la
  forma exacta de las traducciones huérfanas de mayo que D-05 tuvo que limpiar.
  Quedan en **PND-122** con sus tres salidas y su medición.

**Lo que esta decisión NO toca,** y conviene que se vea: que un id **derive** del
título, de modo que renombrar un encabezado renombre el id. Esa es la auditoría
**N-28** en su forma original, es una pregunta de diseño del dueño, y sigue
abierta.

**Recibo.** `scripts/check-page-ids.mjs` + su rojo `scripts/test-page-ids.mjs`,
los dos dentro de `npm run check:release` **y** del workflow de despliegue -- el
candado de coherencia de la cadena no deja entrar uno sin el otro, y lo refutó en
el primer intento. Cubre 275 páginas y 33.122 ids. Verifica tres cosas: ningún id
repetido, ningún id que sea un prefijo y nada más (`spec.h4.` no es un nombre), y
ningún ancla HTML duplicada o vacía en un encabezado -- que es HTML inválido y
rompe el índice de la propia página. Y las dos reglas que mantienen honesta la
lista de excepciones: una página que no esté declarada y no esté limpia falla, y
una página declarada que resulte LIMPIA **también** falla. Tres entradas escritas
de memoria mientras construía el candado -- `ACCESSIBILITY`, `NAC_INTEROP_MCP`,
`NAC_V22_ROADMAP` -- las refutó esa segunda regla antes de que la lista se
midiera, que es exactamente para lo que está.

## D-20 -- `undrivable_until`: una superficie con compuerta se declara, y la negativa dice qué abrir

**Fecha:** 2026-11-25. **Decidida por:** Forge, bajo la delegación del dueño del
2026-11-25 (*"Toma tú las decisiones que consideres más apropiadas en cada caso,
no me preguntes. Avanza decididamente"*), y con la palabra del dueño que nombró
la salida: **«undrivable»**.

**El problema, medido.** Con el validador que sondea (D-17) apuntado a la portada
de este proyecto, el requisito L3-4bdc1b16 reportaba **siete hallazgos
`nac_id_declared_not_reachable`**: `chat.lang`, `chat.tts`, `chat.mic`,
`chat.voice.always_on`, `chat.log`, `chat.input` y `chat.send`. Los siete son
correctos y los siete eran **inútiles para las dos partes**. El panel está
cerrado a propósito. Un agente leía un manifiesto que anunciaba siete ids
direccionables, llamaba a `click()`, recibía `NacError('hidden')` y no tenía
nada que hacer con eso: la única cosa que necesitaba saber --- abrí el panel
primero --- era la única que el protocolo no tenía forma de decir. Y al autor le
quedaban dos salidas, las dos peores: dejar de declarar la superficie (peor para
el agente) o dejar de pintarla hasta que se abra, que es reescribir un widget
publicado y lo que la regla 7 del contrato prohíbe.

**La decisión.** Una entrada de `elements[]` puede declarar
`undrivable_until: '<nac_id>'`: el id que hay que operar antes de poder operar
este. Tres consecuencias, y ninguna afloja nada.

1. **`click()` sigue rechazando** el elemento mientras está oculto. De verdad es
   inalcanzable, y un campo que lo desbloqueara sería exactamente el daño
   silencioso que este protocolo existe para eliminar. Lo que cambia es el
   rechazo: `NacError('hidden')` lleva `.gate` y un mensaje que nombra el id a
   operar primero, y `nac:command:rejected` lleva lo mismo en `detail.gate`.
2. **El sondeo lo saca de los hallazgos.** Va al canasto nuevo `gated`
   (`nac_id_undrivable_until_gate`, severidad `info`), que no es un canasto de
   hallazgos: queda afuera de `ok`, de `has_errors` y del umbral de cero
   hallazgos del nivel 3. Declarar una superficie con compuerta es **cumplir**
   el contrato, y hacerlo no puede costar un nivel de conformidad --- ese es el
   incentivo que esta decisión construye.
3. **La declaración se verifica.** Una compuerta que ningún manifiesto declara,
   que no está montada o que es ella misma inalcanzable se reporta como
   `nac_id_undrivable_gate_unusable` con severidad **error**: más duro que la
   advertencia que reemplazó. Una entrada prometida que no abre es peor que no
   prometer nada, porque un agente se queda esperándola.

**Por qué no las otras dos salidas que PND-121 traía.** La (a) ---sincronizar el
manifiesto al abrir y cerrar con `syncPlugin`--- ponía ROJO el candado
`e2e/landing-nac-contract-check.mjs` por su regla 1 (todo id pintado tiene que
estar declarado), porque los elementos siguen en el DOM aunque estén ocultos:
para que funcionara había que no pintarlos hasta abrir, que es el rewrite. La
(b) ---declarar que la portada no persigue el nivel 3--- era barata y honesta,
pero deja al agente igual de ciego que antes. Esta decisión arregla la pérdida
de información, que era el defecto de verdad.

**Por qué entra en la 2.7.0 y no en una 2.8.0.** Dos códigos de hallazgo nuevos y
una sección normativa nueva obligan a un salto menor, y la 2.7.0 **nunca se
publicó** (npm sigue en 2.6.0 y nada se empujó al sitio). Sumarlos a la misma
minor sin publicar no cambia el significado de ninguna versión que alguien pueda
haber instalado; renumerar a 2.8.0 dejaría en la cadena una 2.7.0 que no existió
y que quiere decir otra cosa. Son cuatro códigos nuevos en esta release, no dos,
y el texto de la sección 10.1 lo dice con ese número.

**Recibo.** `runtime/test/undrivable-gate.mjs`: 24 verificaciones, 0 fallas, con
**seis rojos** que plantan el defecto real en los bytes del runtime en memoria
--- un runtime que ignora el campo, uno que no tiene compuerta que ofrecer en la
negativa, uno que deja que la declaración **desbloquee** el click oculto (el
agujero que importa), uno que confía en una compuerta sin verificarla, uno que
cuenta `gated` como hallazgo y uno que mira sólo el elemento. Más
`scripts/fixture-dom.mjs`, que ahora **provoca** el canasto nuevo: el generador
del contrato se negó a publicar un código que no pudiera leer de un reporte real,
y eso fue lo que obligó a enseñarle la condición al fixture.

---

## D-21 -- El verbo y el validador comparten UNA definición de inalcanzable

**Fecha:** 2026-11-25. **Decidida por:** Forge, bajo la misma delegación.
**Encontrada por** la batería escrita para D-20, no buscada.

**La discrepancia.** La sección 10.1 publica como un hecho que el canasto
`unreachable` es *"exactly what `NAC.click()` refuses with
`NacError('hidden')`"*. No lo era. Los dos chequeos de `click()` leían el
**elemento en sí** ---su propio `aria-hidden`, su propio rectángulo de tamaño
cero--- mientras que el sondeo lee `closest('[aria-hidden="true"]')`,
`closest('[inert]')` y el estilo computado. Así que los dos **discrepaban** sobre
un botón dentro de un panel oculto, que es la forma más común que hay: el
validador llamaba inalcanzables a los siete ids del chat de la portada y
`click()` habría disparado dentro del panel cerrado, donde ningún handler del
anfitrión corre y el agente se come los cinco segundos del tiempo de espera de
confirmación por un clic que nadie pudo ver. El daño silencioso, llegando como
un timeout en vez de como una razón.

**La decisión.** `_probeUnreachable` **es** la definición, para el verbo y para
el validador, así que una discrepancia entre los dos deja de ser expresable.
`click()` rechaza ahora también por ancestro.

**Es un cambio de comportamiento y se declara como tal.** Una página que
deliberadamente espere que un agente haga clic dentro de un contenedor
`aria-hidden` es la que cambia --- y esa página ya era inalcanzable para un
lector de pantalla y ya incumplía la frase que la especificación publicaba. Se
decidió en vez de registrarse porque el texto normativo **ya prometía** este
comportamiento y el código era la mitad equivocada: por la regla 10 eso es del
dueño, y la delegación del 2026-11-25 la cubre.

---

## D-22 -- El candado de ids medía la prosa que documenta el atributo

**Fecha:** 2026-11-25. **Decidida por:** Forge, bajo la misma delegación.
Cierra **PND-122** por una vía que no era ninguna de sus tres.

**Lo que estaba mal, y era mío.** `scripts/check-page-ids.mjs`, construido el día
anterior, buscaba `data-nac-id="..."` en cualquier parte del archivo. Medido
contra un navegador real el mismo día, eso contaba **la documentación del
protocolo como un uso del protocolo**: `docs/MANUAL_NAC3_FEATURES.html` daba 24
ids con tres duplicados y **pinta CERO** ---todos son ejemplos de código
escapados que enseñan el atributo--- y `demos/v24-04-snapshot-versioning` daba 6
con dos duplicados y pinta 3, porque una cadena de `querySelector` dentro de
`<script>` también parece un atributo para una expresión regular. **Cuatro de las
26 páginas de la lista de excepciones estaban ahí por un defecto que no tienen.**
Y dos de esas cuatro sobrevivieron a la corrección del escáner porque el candado
descartaba una página sin ids **antes** de revisar la lista.

**La decisión, en tres partes.**
1. El escáner **descarta** primero `<pre>`, `<code>`, `<script>`, `<style>`,
   `<textarea>` y los comentarios. La paridad entre eso y lo que un navegador
   pinta no se afirma: se **mide**, página por página, con
   `e2e/page-ids-browser-parity.mjs` --- 287 páginas, 32.498 ids pintados,
   acuerdo en las dos direcciones (ninguna ambigüedad inventada, ninguna
   ambigüedad real no vista).
2. Las **22 páginas que sí tenían el defecto** (119 elementos) se arreglan con un
   productor, no a mano: `scripts/normalize-page-ids.mjs`, determinista,
   idempotente y re-corrible sobre cualquier página del árbol. Deja la **primera**
   ocurrencia de cada id byte por byte, así que `find("x")` resuelve el mismo
   elemento que resolvía siempre y lo único que cambia es que los elementos que
   eran inalcanzables pasan a ser alcanzables. 237 ids renombrados, segunda
   pasada sin cambios.
3. La lista de excepciones queda **vacía**, y el comentario que la encabeza dice
   por qué va a seguir vacía. 298 páginas cubiertas, 31.237 ids, cero
   ambigüedades y cero excepciones.

**Por qué no la salida (a) de PND-122** ---escribir el generador que falta---: el
normalizador **es** un productor para el arreglo, con su rojo
(`scripts/test-normalize-page-ids.mjs`, 16 verificaciones, cuatro mutantes
probados), y escribir el renderizador completo de 24 manuales huérfanos es un
proyecto que nadie pidió. **Por qué no la (c)** ---declararlas fuera de alcance---:
el defecto era real en 22 de ellas y ahora no existe; declarar fuera de alcance
algo que se podía arreglar en una corrida es deuda con buena prensa.

**La pregunta de diseño de N-28 sigue abierta y sigue siendo del dueño:** que un
id **derive** del título significa que renombrar un encabezado renombra el id.
Ninguna de estas tres partes la toca.

---

## D-23 -- Dos cosas que llegaban al servidor y no son producto

**Fecha:** 2026-11-25. **Decidida por:** Forge, bajo la misma delegación.
**Encontradas** corriendo el `rsync` del propio workflow de despliegue en seco
contra un checkout limpio de HEAD --- algo que nadie había hecho desde una
máquina de desarrollo hasta que `rsync` resultó alcanzable por WSL, y que era un
punto ciego declarado del turno anterior.

**`lista-tmp.txt`, borrado del árbol.** 46 KB de texto plano: el volcado de un
documento de trabajo **interno** ---la lista integrada de bugs del 2026-11-24,
que se declara interna en su propia segunda línea--- quedó rastreado en la raíz
del repositorio en el commit `c734f47` y se publicaba en una URL adivinable.
Ninguna página lo enlaza. No se excluyó del despliegue: se borró, porque nunca
tuvo que estar commiteado. Es la clase de PND-068, pero esta no era una decisión
de nadie: era un archivo suelto que se llama «tmp».

**`/.forge/`, excluido del despliegue.** Cuatro archivos de configuración del
propio Forge ---definiciones de compuertas, overrides de prompts, config de
workflow--- que **tienen** que seguir commiteados (su propio encabezado dice que
una copia que no viaje con el repositorio se descongela en el próximo clone) y
que no son producto bajo ninguna lectura. Misma forma que `/e2e/` y `/packages/`
en PND-075: regla de directorio, anclada, para que el siguiente archivo de
herramienta quede excluido **por omisión** y no porque alguien se acuerde.

**Y el recibo que faltaba, que es la parte que no se pierde.** El ensayo en seco
mide hoy: con la lista de exclusión completa suben **1182 archivos** desde un
checkout limpio, **cero** de `docs/internal/`, cero de `/e2e/`, cero de
`/packages/`, y los seis documentos nombrados no suben --- con control positivo
(`docs/ELIGIBILITY.md` **sí** sube, que es lo que prueba que la sonda ve `docs/`)
y con su rojo (sin las reglas suben 52 archivos más). Dato nuevo: `docs/internal/`
**dejó de estar rastreado** en el commit `569a57d`, así que su regla de exclusión
pasó a ser un segundo cinturón sobre algo que ya no puede llegar al runner.

## D-24 -- Qué del archivo de proceso es público

**Traída al dueño:** 2026-11-25, con la medición de las tres puntas (los 9
documentos que el sitio declara, los 6 excluidos a mano, los 62 que se servían
igual) y con la recomendación de lista blanca. Es **PND-068**, abierto desde el
2026-10-30, y era la decisión que bloqueaba el candado de PND-120.

**Decisión del dueño, 2026-11-25, textual:**

> Por ahora serán públicos sólo los 9 que enlaza el sitio. Tu recomendacion
> completa

**Qué eligió:** la lista blanca, con la recomendación entera --- las capturas
piloto incluidas, las URL ya servidas redirigidas, y el candado recién ahora,
que es lo que faltaba para que tuviera un criterio que clavar.

**Cuáles son los nueve.** No son una interpretación: son los que **el sitio
mismo** le señala a un lector. Ocho los declara su propio `sitemap.xml`
(`scripts/build-sitemap.mjs`, las filas `doc`): el contrato de accesibilidad, la
interoperabilidad con MCP, los casos de estudio, el manual de pruebas, la matriz
de cobertura, el RFC que nombra la API de contrato, el reporte de cobertura y la
hoja de ruta. El noveno lo nombra el **texto normativo**: `SPEC.md` dice que *el
procedimiento es `docs/TRANSLATION_PASS.md`*.

**Consecuencia --- qué deja de subir, medido y no estimado.** Corriendo el
`rsync` del propio workflow en seco, antes y después: de **1154** archivos a
**901**. Dejan de subir **253**: **60** de `docs/`, **70** copias traducidas en
`i18n/<loc>/docs/` y las **123** capturas de corridas piloto de `evidence/`.
Nada más cambia y nada se agrega. La lista es por **familia de documento**, no
por nombre de archivo, justamente por esas 70: una lista por archivo habría
despublicado un documento y dejado sus siete traducciones arriba, que es la
misma fuga con acento.

**Consecuencia --- la dirección personal del dueño ya no se publica.** Estaba en
cuatro documentos (ocho archivos con sus renders): el plan de lanzamiento de
mayo y los tres guiones de grabación. Los cuatro dejan de subir. Medido después:
**cero** de los 838 archivos que suben lleva una dirección de correo personal, y
eso ahora es una **regresión con candado** (chequeo 7). La cita histórica del
dueño del 10 de mayo queda **intacta** en el documento interno donde está: no se
reescribe una frase suya para resolver un problema de publicación.

**Consecuencia --- regla 17 cumplida, y verificada contra un Apache de verdad.**
Lo que se publicó no se borra, se redirige: `.htaccess` manda las URL
despublicadas a la portada con un 301 en vez de un 404, con la condición *el
archivo no está*, así que la lista de qué se redirige no se escribe dos veces ---
la decide el mismo script. Verificado, no supuesto: `httpd:2.4` en contenedor,
el `.htaccess` del árbol, **diez** pedidos, incluido el que importa más --- un
archivo faltante **fuera** de la regla sigue dando 404 y no se lo come el
redirect (`npm run probe:htaccess`). Costo declarado: un 301 queda cacheado para
siempre en el navegador que lo vio; si un documento volviera a ser público en la
misma URL, ese cliente seguiría yendo a la portada.

**Consecuencia --- el hueco que se mantenía a mano se cerró.** Las cinco
exclusiones por nombre (el contrato, el mapa, el estado, las discrepancias, el
registro de decisiones) **ya no están** en el workflow: el default bajo `docs/`
es **negar**, así que el próximo documento interno queda despublicado por
omisión. `scripts/check-docs-publication.mjs` es el único productor de la
decisión y **rechaza** un árbol donde la lista dejó de describir al árbol, donde
el workflow dejó de consumir el filtro, donde una página publicada enlaza algo
que no se publica, o donde un archivo que sube lleva una dirección personal. Su
rojo es `scripts/test-docs-publication.mjs`, **16 casos**. La cadena pasó de 38 a
**40 pasos**.

**Abierto --- lo que esta decisión no resolvió.** Nueve enlaces de páginas
**públicas** apuntan a documentos que dejaron de publicarse: el checklist de
verificación humana (desde el contrato de accesibilidad y la matriz de
cobertura, en ocho idiomas) y el plan de lanzamiento de mayo (desde el manual de
pruebas). Hoy caen redirigidos a la portada, que es mejor que un 404 y peor que
un texto honesto. No se tocaron las páginas: son 40 archivos traducidos escritos
a mano y la regla 7 dice que no se reescribe lo que no se pidió. Quedan
**congelados** en el candado ---uno nuevo rechaza el push--- y registrados para
arreglar. Tampoco se resolvió que `scripts/` se publique entero, que es otra
pregunta y de otra forma.

## D-25 -- Qué superficie entra por qué puerta

**Traída al dueño:** 2026-11-25, como la decisión 2 de la ronda de 14
(`PND-125`). La compuerta era `PND-096` y arrastraba siete fichas, una por
superficie (`PND-098` a `PND-104`): grillas virtualizadas, agentes por captura
de pantalla, lienzos de mapa, reproductores de video y audio, visores de PDF
embebidos, interfaces de sólo voz, y XR y 3D. Se le llevaron las tres puertas
posibles --- primitivo propio, contrato de extensión, fuera de alcance
declarado --- con el costo medido de cada una y una recomendación por
superficie.

**Decisión del dueño, 2026-11-25, textual:**

> aplica toda tu recomendación a cada superficie. Adelante

**Qué eligió:** el reparto completo que se le propuso, superficie por
superficie. Seis de las siete quedaron asignadas; la séptima --- las interfaces
de **sólo voz** --- quedó deliberadamente **afuera de esta decisión** porque no
es una pregunta de ruteo sino de encuadre (si el manifiesto alcanza para operar
una aplicación sin ver nada, NAC3 deja de ser una capa de marcado y pasa a ser
una interfaz de capacidades), y se le pregunta aparte.

| Superficie | Puerta |
|---|---|
| **Grillas** virtualizadas (react-window, TanStack Virtual, ag-grid) | contrato de extensión |
| Lienzos de **mapa** (Leaflet, Mapbox GL, Google Maps) | contrato de extensión |
| Reproductores de **video** y audio alcanzables por script | contrato de extensión |
| Los **controles nativos** del navegador (la barra de `<video controls>`) | fuera de alcance, declarado |
| Visores de **PDF** embebidos: el visor nativo afuera, un visor con DOM por el contrato | fuera de alcance / contrato de extensión |
| **XR** y 3D (WebXR, Three.js, Babylon, Unity WebGL) | fuera de alcance, por su propio nombre |
| Agentes por **captura de pantalla** (computer use) | comparación **medida**, publicada con sus datos crudos |

**Consecuencia --- lo que esta decisión obligó a construir, el mismo día:**

* **El texto normativo.** `SPEC.md` **15.12**, con la tabla de puertas y seis
  subsecciones: la identidad que sobrevive al nodo en una colección
  virtualizada (15.12.1, con los dos códigos distinguibles
  `plugin.row_not_materialized` y `plugin.row_not_found`), la regla que decide
  las tres superficies de espacio continuo de una sola vez --- **una posición,
  un instante o un área es un ARGUMENTO declarado con su unidad, no un nombre**,
  y el efecto se confirma con el evento propio de la superficie y nunca con una
  igualdad sobre un valor que se mueve (15.12.2) --- los mapas (15.12.3), los
  reproductores con la línea entre el elemento y la barra del navegador
  (15.12.4), el PDF visor por visor (15.12.5) y XR por su nombre (15.12.6).
  **No agrega ningún primitivo ni ningún campo de manifiesto:** un manifiesto
  escrito contra 2.5 o 2.6 sigue valiendo sin cambios.
* **La vidriera, en diez idiomas.** Dos límites nuevos y direccionables (PDF y
  XR, que llevan los límites publicados de ocho a **diez**), tres superficies
  que entran por el contrato nombradas con su recibo, y el bloque de
  comparación. Diecinueve claves nuevas en los diez catálogos.
* **Dos plugins de referencia nuevos, con recibo corrido.**
  `demos/v27-virtual-grid/` --- diez mil filas sobre un virtualizador escrito a
  mano, **29 de 29** aserciones --- y `demos/v27-media-player/` --- el instante
  como argumento, la confirmación por el evento `seeked`, y la barra nativa
  **medida** en cero nodos direccionables, **25 de 25**. El mapa ya tenía el
  suyo (Leaflet 1.9.4, 37 de 37). Los tres no necesitan red.
* **La comparación es medida, no prosa.**
  `scripts/bench-screenshot-vs-protocol.mjs` corre el bucle de los dos caminos
  sobre páginas de este mismo árbol y publica los datos crudos en
  `bench/screenshot-vs-protocol.json`, enlazado desde la portada. Medido: abrir
  la fila 4000 de la grilla le cuesta al protocolo **3 pasos y 2,7 kB**, y al
  camino de píxeles **261 cuadros y 301 megapíxeles**. Y donde la captura
  **gana** aparece con su número: en la portada **36 de 73** elementos
  interactivos llevan nombre, y una cámara ve los 73.
* **El candado.** `scripts/check-surface-doors.mjs` es el único productor del
  reparto en forma legible por máquina y **rechaza** un árbol donde el SPEC, la
  portada, los diez catálogos, el registro de decisiones, los tres plugins de
  referencia y las cifras medidas dejen de coincidir --- incluidas las cifras
  que la prosa **cita** del banco. Su rojo es
  `scripts/test-surface-doors.mjs`. La cadena pasa de 40 a **42 pasos**.

**Abierto --- lo que esta decisión no resolvió, y queda registrado:**

* **La mitad de la comparación que necesita plata.** El banco mide el costo, no
  el acierto: si un modelo de visión completa la tarea, con qué frecuencia hace
  daño silencioso y cuánto cuesta la inferencia **no se midieron**, porque hacen
  falta la clave de un proveedor y gasto real. El JSON publicado lo declara en
  su propia sección `not_measured`, y queda en `PND-127`.
* **Las interfaces de sólo voz** (`PND-103`), que es la próxima pregunta.
* **Los 37 elementos interactivos sin nombre de la portada**, que salieron de
  paso al medir la cobertura. No se tocaron --- regla 3 --- y quedan
  registrados con su medición.

---

## D-26 -- Las interfaces de sólo voz: el intermediario documentado **y** el manifiesto declarado como superficie

**Traída al dueño:** 2026-11-25, como la decisión 3 de la ronda de 14
(`PND-125`), y aparte de D-25 a propósito: es la séptima superficie de la
compuerta `PND-096`, la única que D-25 dejó sin asignar, y la razón de dejarla
sola es que **no era una pregunta de ruteo**. Pregunta si el manifiesto por sí
solo alcanza para operar una aplicación sin ver nada; si alcanza, NAC3 deja de
ser una capa de marcado del documento y pasa a ser una **interfaz de
capacidades** con el documento como una de sus encarnaciones. Las dos
definiciones no se pueden afirmar a la vez. Se le llevaron las tres salidas con
su costo medido --- ampliar el encuadre (8 a 12 h), entrar por el intermediario
que ya existe (4 a 6 h), declararlo fuera de alcance (2 a 3 h) --- con la
recomendación de la del medio, por orden y no por valor: la grande se paga mejor
cuando hay un adoptante real que la pida.

**Decisión del dueño, 2026-11-25, textual:**

> Haz los dos por favor.

**Confirmación del dueño, mismo día, textual** (al retomar el turno que se había
cortado por tamaño, con el trabajo ya commiteado en `6d3771b`):

> mi respuesta fue errónea, haz los dos. Cuando quería redefinir el protocolo
> como interfaz de capacidades.

**Por qué esta segunda frase queda escrita al lado de la primera.** "Haz los
dos" se podía leer como elegir las dos salidas para no elegir; ésta dice cuál
era la que importaba. El dueño confirma que lo que pedía era el **encuadre** ---
el protocolo como interfaz de capacidades, la salida que esta ronda había
recomendado posponer --- y no sólo el intermediario barato. Lo construido
coincide con esa intención y **no se rehace nada**: la sección 19 y las tres
frases de la portada que se reescribieron en los diez idiomas son exactamente
ese cambio de definición, y el candado `check-surface-doors.mjs` rechaza un
árbol que traiga cualquiera de las tres de vuelta.

**Qué eligió:** las dos, no una. El intermediario documentado **y** el encuadre
ampliado, en el mismo commit. Es la única superficie de la tabla 15.12 que entra
por **dos puertas**, y queda escrito así:

| Lado | Puerta | Dónde |
|---|---|---|
| La **aplicación** | contrato de extensión, en el **perfil sin pantalla** | `SPEC.md` **sección 19** |
| El **agente** | el **intermediario** de la sección 11, con el manifiesto como instantánea | `SPEC.md` **11.1** |

**Y la pregunta de encuadre quedó contestada, porque era la mitad del pedido.**
El texto normativo ahora dice, en una sola frase y en un solo lugar: *NAC3 es un
contrato sobre **capacidades**; el documento es su encarnación más común --- la
que escriben todas las secciones anteriores a la 15 --- y no su definición*. Las
tres frases de la portada que definían el producto como marcado del DOM se
reescribieron en los diez idiomas:

* el encabezado de los límites decía *"NAC3 nombra lo que vive en el DOM"* y hoy
  dice *"NAC3 nombra lo que una aplicación declara: un nodo donde hay documento,
  un manifiesto donde no hay ninguno"*;
* la bajada del hero decía *"agregás unos pocos atributos de HTML"* y hoy
  distingue el caso con página del caso sin ninguna;
* la bajada de las superficies decía *"el marcado nombra lo que vive en el
  documento"* y hoy dice que el documento es el caso común y no la definición.

**Consecuencia --- lo que esta decisión obligó a construir, todo en el mismo
commit:**

* **`SPEC.md` sección 19, normativa, con cinco subsecciones**, y **ningún
  primitivo nuevo**: un manifiesto escrito contra la 2.5 o la 2.6 sigue valiendo
  sin cambios. Lo que agrega son cuatro funciones de lectura/declaración y tres
  reglas. El perfil es **opt-in** (`headless: true`) y nunca inferido.
* **Lo que estaba roto de verdad, y se midió antes de escribirlo.** De las tres
  piezas que faltaban, dos eran defectos del runtime publicado:
  1. **La procedencia se perdía en silencio.** Hasta la 2.6, el emisor de
     `nac:plugin:*` hacía `document.dispatchEvent` dentro de un `try/catch`: sin
     documento, **cada fila desaparecía y la llamada igual reportaba éxito**. Es
     exactamente el daño silencioso que la sección 7 existe para eliminar,
     cometido por el runtime mismo. Hoy hay un segundo canal
     (`NAC.setEventSink`) con los mismos nombres de evento y la misma forma de
     detalle, y lo que no llega a ninguno **se cuenta**
     (`provenanceStatus().dropped`).
  2. **Un primitivo del DOM sin documento se rompía con un
     `ReferenceError`**, no con una negativa. Peor: `validate_global()`
     devolvía `{ok: true}` para un árbol que no existe --- un verde falso. Hoy
     los ocho primitivos niegan por nombre con el código `no_document`.
  3. **Nada declaraba el perfil**, así que ni el agente ni el adoptante podían
     distinguir un manifiesto que necesita página de uno que no. Hoy
     `NAC.profile(slug)` lo **mide** de los enlaces, y `registerPlugin`
     **rechaza** en el banco un manifiesto que se declara sin pantalla y alcanza
     al DOM --- la cadena de estados entera, no su primer eslabón.
* **Dos códigos nuevos en el vocabulario cerrado de 15.9** (de diez a doce):
  `no_document` y `provenance_unobservable`. El segundo es la compuerta del
  perfil: dentro de él, sin documento y sin canal, la llamada se niega **antes
  del efecto**. Afuera del perfil **no cambia nada** --- la pérdida se cuenta
  pero la llamada pasa, porque negar para todos habría sido un cambio
  rompedor disfrazado de mejora de seguridad.
* **Un plugin de referencia con recibo corrido, y sin navegador.**
  `demos/v27-headless-voice/` --- una línea de turnos de una clínica: la
  aplicación es estado puro, el contrato viaja como **JSON**, y el intermediario
  (`voice-broker.mjs`) dice en su cabecera cuál de las cuatro piezas de la
  sección 11 reemplaza un despliegue y cuál conserva. **35 de 35 aserciones**, en
  un proceso **sin `document` y sin `window`**, cargando el runtime desde el
  artefacto publicado y no desde el fuente. Los otros tres plugins de referencia
  necesitan Chromium; este **no debe** usarlo, porque la ausencia de pantalla es
  la superficie bajo prueba. El recibo de una corrida sin pantalla es una
  **transcripción** y una **traza de auditoría**, no una captura.
* **Una batería nueva en el runtime**, `runtime/test/headless-profile.mjs`:
  **74 aserciones, 13 de ellas rojas** --- cada candado del perfil visto
  fallando contra un runtime mutado en memoria. La batería del paquete pasa de
  34 a 35 suites. El arnés de DOM aprendió una opción (`headless: true`) que
  entrega un sandbox **sin documento**: un stub que contesta "no hay elementos"
  sigue siendo un documento, y lo que se prueba es la ausencia.
* **La vidriera, en diez idiomas.** Una cuarta tarjeta de superficie
  (`nac_landing.surface.voice`) con su recibo, el enlace a la sección 19, y las
  tres frases de encuadre reescritas. Tres claves nuevas por catálogo.
* **El candado.** `scripts/check-surface-doors.mjs` --- el único productor del
  reparto --- crece de 42 a 91 comprobaciones y ahora **rechaza** un árbol donde
  la séptima fila exista en la tabla pero le falte cualquiera de las siete
  secciones normativas de sus dos puertas, donde la portada no la reclame, o
  donde el recibo que la tarjeta cita no sea el que su corredor produce. Su rojo
  es `scripts/test-surface-doors.mjs`.

**Abierto --- lo que esta decisión no resolvió, y queda registrado:**

* **No hay voz acá.** El reconocedor y el sintetizador siguen afuera de la
  especificación (sección 11) y esta decisión no los trae adentro. Un micrófono
  es lo único que un demo no puede fingir.
* **El `plan()` del intermediario es un emparejador determinista**, no un
  modelo. Lo que el protocolo fija es la **forma** de ese paso --- instantánea de
  capacidades adentro, intención estructurada afuera --- y eso es lo que el
  recibo ejercita. Si un modelo elige bien el verbo es otra medición, y necesita
  clave de proveedor y gasto real (`PND-040`).
* **El transporte.** Un plugin sin pantalla no es automáticamente remoto: cómo
  se alcanzan el agente y la aplicación sigue siendo del adoptante.

---

## D-27 -- El único adoptante es el dueño, y eso cambia qué cambios son aceptables

**Fecha:** 2026-11-25
**Decidió:** Pablo (dueño del proyecto)
**Frase textual:** *"quisiera solucionar TODOS los bugs, que no quede ninguno, y
agregar Toda la funcionalidad propuesta que se pueda, en /docs/internal hay
muchos docs con nueva funcionalidad quiero que la analices y que la metamos,
Quiero un super paquete, ya que el único adopter soy yo y los sistemas que
hago, aprovecho ahora"*

### Qué estaba en juego

El contrato de convivencia (`docs/WORKING_AGREEMENT.md`, regla 7) prohíbe
reescribir, y su fundamento está escrito: *"este sistema está publicado y tiene
adoptantes: «lo mejoré» y «lo rompí para un adoptante» son el mismo cambio visto
de dos lados"*. Esa regla venía frenando una clase entera de trabajo ---
cualquier cosa que agrandara la superficie del protocolo--- porque el costo de
equivocarse lo pagaba un tercero.

El dueño declara que ese tercero **no existe**: los adoptantes son él y los
sistemas que construye. Y hay una medición propia del proyecto que lo sostiene
en vez de dejarlo como una afirmación: **PND-076** mide que las descargas de npm
que se habían reportado como señal de adopción **cuentan robots**, así que la
premisa de la regla 7 nunca estuvo verificada del lado de los números.

### Qué se decidió

**La regla 7 sigue vigente en su letra --- nada se reescribe --- y pierde su
veto sobre lo ADITIVO.** La distinción es la que importa y es la que esta
entrada fija:

* **Sigue prohibido:** reescribir un módulo, cambiar el significado de un rol
  canónico, renombrar un evento publicado, retirar una promesa de la sección 12,
  romper un marcado que funcionaba.
* **Queda habilitado:** agregar vocabulario, agregar verbos, agregar eventos,
  agregar candados, y declarar como alias una ortografía heredada en vez de
  rechazarla.

Lo que esto NO es: una licencia para no tener cuidado. La primera cosa que la
decisión produjo --- la versión 2.8.0 --- es **enteramente aditiva**, y el único
cambio de comportamiento que lleva es que una negativa que antes tardaba cinco
segundos y culpaba a la página ahora llega al instante y nombra la causa.

### Lo que queda abierto, dicho de frente

Si mañana aparece un adoptante que no sea el dueño, esta entrada **no se
deshace**: lo publicado no se despublica. Lo que cambia es que la próxima
decisión de la misma clase vuelve a tener el costo que esta no tiene, y
conviene que eso esté escrito acá y no se redescubra.

---

## D-28 -- El vocabulario del protocolo: 52 palabras en uso que el texto no declaraba

**Fecha:** 2026-11-25
**Decidió:** el modelo, bajo la delegación de D-14 (*"Toma tú las decisiones que
consideres más apropiadas en cada caso, no me preguntes"*) y el encuadre de
D-27. Se registra acá, con su fundamento, porque son decisiones de **texto
normativo** y la regla 10 pide que una diferencia entre el código y el documento
la resuelva el dueño: lo que D-14 delegó fue la resolución, no el registro.

### El hueco, medido el 2026-11-25 sobre el árbol

| Qué | Antes | Después |
|---|---|---|
| Roles que declara el texto normativo | 20 | 65 |
| Roles distintos en uso en el árbol | 67 | 67 |
| En uso y declarados **en ninguna parte** | **52** | **0** |
| Eventos que el runtime emite | 121 | 121 |
| Eventos que el texto normativo nombra | 16 | **131** |
| Candados que enfrenten los registros de roles | 0 | 2 |
| Lo que el lint contestaba a un rol inventado al azar | `Total findings: 0` | lo reporta |

El hueco no era cosmético: `click()` elige el evento que espera a partir del rol
del elemento, y un rol que no conoce cae a la familia `action`. Un clic sobre un
widget que contesta `nac:map:marker_selected` esperaba cinco segundos
`nac:action:succeeded`, se le vencía el plazo, y reportaba que **el widget** no
había confirmado. El proyecto ya había pagado eso dos veces --- `field` en la
1.6.4, `sort-control` en la 1.6.6 --- y las dos veces arregló el rol, no la
clase.

### Las decisiones, una por una

**1. Se declaran 45 roles de superficie** (`SPEC.md` 1.2), agrupados por familia.
Aditivo: ninguna fila de la tabla vieja cambió de significado, y la promesa 3 de
la sección 12 ---el conjunto de roles canónicos no se encoge--- sigue en pie.

**2. Siete ortografías heredadas se declaran ALIAS, no errores** (`SPEC.md` 1.5):
`treenode`, `timeline-entry`, `input`, `textbox`, `panel`, `fab` y `dropzone`. El
runtime resuelve el alias **antes** de que cualquier otra cosa mire el rol, así
que una página escrita antes de la 2.8 recibe el evento correcto en vez del
respaldo de `action`. El lint lo reporta como `dom_role_legacy_spelling`
(severidad `warn`) para que un árbol se migre a propósito y no de golpe.

Las dos reglas que eligieron el ganador de cada par, para que no parezca gusto:
**todo rol canónico de más de una palabra lleva guion** (`breadcrumb-item`,
`accordion-toggle`, `sort-control`, `data-table`, `drop-target`), lo que decide
`tree-node` sobre `treenode`; y **el sufijo `-item` ya es canónico dos veces**
(`breadcrumb-item`, `pagination-item`), lo que decide `timeline-item` sobre
`timeline-entry`.

**3. Dos cosas que el manual interno llamaba «ortografías en conflicto» NO lo
eran, y eso se midió en vez de suponerse.** `breadcrumb` está sobre un `<nav>` y
`pagination-control` sobre el elemento del paginador: no competían con
`breadcrumb-item` ni con `pagination-item`, eran **los contenedores**, y los
contenedores nunca se habían declarado. Las dos quedan como roles.

**4. Cinco candidatos a alias se quedaron como roles propios, por una sola
razón: el runtime de referencia los consume.** `feedback` ---que parecía un
segundo nombre de `status`--- lo filtra `NAC.read_feedback()`, publicado desde la
1.3; y `label`, `row`, `toast`, `toast-region` y `banner` los consulta el propio
runtime por selector. **Un rol que la implementación lee es parte del contrato
aunque el documento no lo dijera**, que es la regla 10 aplicada a un rol en vez
de a una frase. Alias-ar `feedback` habría roto un verbo publicado.

**5. `canvas` se declara rol Y se declara insuficiente.** Su interior no está en
el DOM, así que se alcanza por el contrato de extensión de la sección 15, que es
la puerta que D-25 le asignó a esa superficie. Declararlo sin eso sería prometer
lo que no se puede cumplir.

**6. Se nombran los 131 eventos** (`SPEC.md` 6.4), con lo que significa cada uno,
en 23 familias. Cuatro pares duplicados quedan resueltos ---una ortografía
canónica, la otra sigue emitiéndose, porque las dos se publicaron--- y la
distinción entre una **finalización** y un **estado** queda dicha una vez y
aplicada en todas: `nac:carousel:advanced` es un verbo que terminó,
`nac:carousel:slide_changed` es la vista que se movió, y se mueve sola cuando el
autoplay corre.

**7. `payload_schema` no se reabre.** D-15 lo dejó informativo y esta ronda no lo
toca, aunque la delegación de D-27 alcanzaría: una decisión reciente del dueño no
se revisa porque el alcance se agrandó.

**8. El vocabulario se vuelve extensible desde afuera** (`NAC.register_role`,
`SPEC.md` 1.4). Esa es la puerta por la que entraron las 52 palabras: no había
ninguna legítima, así que la gente usó la única que estaba abierta, que era
escribir la palabra en el HTML y que nadie la mirara. Un rol registrado es
**del alcance de la página**, no una propuesta de agregarlo al documento, y no
lleva ninguna de las garantías de la sección 12.

### Los candados, con su rojo

* `scripts/check-role-registries.mjs` enfrenta los **cinco** lugares donde vive
  el vocabulario de roles. El manual interno había contado cuatro; el quinto
  apareció midiendo: `scripts/build-contract-api.mjs` publica la lista de roles
  leyéndola del `Set` del runtime, mientras el lint valida contra la tabla del
  texto normativo --- dos listas escritas a mano, las dos de carga, nunca
  enfrentadas. Lo que el candado verifica no es un conteo sino la **partición**:
  41 de los 65 roles no tienen evento de finalización y eso es correcto, así que
  un candado que reportara 65-contra-24 como deriva habría gritado sobre el
  estado bueno y lo habrían apagado. Su rojo es
  `scripts/test-role-registries.mjs`, 15 casos, 14 de ellos divergencias
  plantadas.
* `scripts/check-event-vocabulary.mjs` enfrenta los eventos **en las dos
  direcciones**. La segunda importa igual: un evento declarado y ya no emitido
  deja a un consumidor con un listener que nunca dispara y sin nada que lo diga.
  Nueve nombres se componen en el momento de emitir y **no están escritos a
  mano** en el candado: se derivan de los sitios donde se los llama, así que una
  variante nueva no se escapa por ser dinámica. Su rojo es
  `scripts/test-event-vocabulary.mjs`, 10 casos, cuatro de los cuales verifican
  que el candado **se niegue en vez de quedarse ciego**.

### Dos defectos que aparecieron escribiendo esto, y se arreglaron

* **La advertencia de ortografía heredada iba a romper al adoptante que el alias
  existe para proteger.** El primer borrador la empujaba a `findings`, y toda
  entrada de `findings` se emite como error **y hace lanzar a `register()`** bajo
  `STRICT_VALIDATION`, que es el default desde la 2.3. O sea: una página que usa
  una ortografía que la 2.8 declara legal habría dejado de registrarse al
  actualizar. Hoy se emite directo a severidad `warn`. Lo encontró
  `runtime/test/role-vocabulary.mjs`.
* **Un comentario del runtime nombraba `nac:action:rejected` y ningún sitio lo
  emite.** El comentario era el único lugar donde ese nombre existía --- el mismo
  defecto que un evento que la especificación nombra y el runtime no emite, una
  capa más abajo. Lo encontró el candado de eventos.

---

## D-29 -- La escalera Urazuke queda aparcada, y sus peldaños se borran del registro

**Traída al dueño:** no hizo falta traerla. La pidió él, el **2026-11-27**, al
final de la tanda que dejó la cadena entera en verde y la 2.8.0 desplegada.

**Decisión del dueño, 2026-11-27, textual:**

> por ahora cierra todos los pendings de urazuke. Mas que cerrarlos, borrales.

**Qué eligió:** que los **25 peldaños abiertos** de `WFL-001` (`PND-004` a
`PND-028`) **dejen de existir** en el registro de pendientes, no que se cierren
como entregados. La distinción importa y es suya: un cierre afirma que el
peldaño se recorrió, y ninguno de los 25 se recorrió --- estaban inertes desde el
2026-11-07, cuando apagó el interruptor del método (D-06), y la reactivación que
decidió el 2026-11-11 (D-08) nunca llegó a prenderlo, así que ni
`yujin.urazuke.*` ni `yujin.evidence.run` contestaban. Veinticinco items que no
se podían trabajar eran **el 57% del registro** (25 de 44) y escondían los 20 que
sí son trabajo.

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):**

* Los 25 se **borraron** del registro: 44 items abiertos pasaron a 20, medido con
  `yujin.pending.list` antes y después. El contador de ids (`next_id`) **no se
  tocó**, así que ningún número se reusa y una cita vieja de `PND-017` nunca va a
  resolver a otra cosa.
* Antes de borrar, el texto completo de los 25 --- con las cuatro notas de
  historia que tenía `PND-004`, la única que había sido trabajada --- quedó
  archivado en `docs/ARCHIVO_URAZUKE_WFL-001_2026-11-27.json`. Va **rastreado en
  git y no publicado**, y la combinación es deliberada: nació bajo
  `docs/internal/`, que es donde `CLAUDE.md` manda a escribir un documento
  interno, y ahí habría quedado **fuera de git** (está en `.gitignore` desde el
  commit `569a57d`) --- o sea, el único respaldo de ese texto habría vivido en un
  solo disco. Desde D-24, `docs/` **niega por omisión**, así que un archivo ahí
  queda versionado y afuera del sitio al mismo tiempo. Medido:
  `node scripts/check-docs-publication.mjs` lo cuenta entre los **122 retenidos**,
  no entre los 137 que suben. Ese archivo es **el único respaldo** de ese texto:
  el registro de Forge no versiona.
* La instancia `WFL-001` ("nac-spec-tooling -- normalización", `urazuke-legacy`,
  abierta el 2026-10-24) pasó a **`closed`**. Un flujo abierto sin ninguna tarea
  es un estado que el propio Forge no produce.
* **Los tres peldaños ya cerrados no se tocaron**, y eso fue decisión del agente
  bajo la delegación: `PND-002` (N0, elegibilidad), `PND-003` (N1, el contrato de
  convivencia) y `PND-073` (D-02, la ruta de montaje) registran trabajo que **sí
  se entregó** y que `CLAUDE.md`, `docs/EVIDENCE_N0.md` y este archivo citan.
  Borrarlos habría borrado la historia de algo que existe.

**Qué NO resolvió (abierto):**

* **El método no quedó derogado, quedó sin tareas.** El interruptor de *Ajustes >
  Urazuke* sigue apagado y D-08 --- que declaró la escalera vigente porque el
  recorrido con veredicto de máquina es lo que un entrenador de modelos puede
  usar --- **no fue revocada**: el *"por ahora"* de esta frase es el mismo que el
  de D-06. Si el dueño vuelve a prenderla, los peldaños se instancian de nuevo
  con `yujin.workflow.start`; lo que no vuelve es el texto de estos 25, que vive
  en el archivo de respaldo.
* **La salida escrita sigue siendo el único camino para cerrar con `shipped`.**
  Sin recibos de `yujin.evidence.run`, un cierre necesita
  `sin_recibos_porque` y queda **contado como excepción** en `pending stats`.
  Esta decisión no cambia eso: borrar los peldaños no prende los recibos.
* `PND-089` y `PND-107` **nombran** Urazuke y **no** se borraron: el primero es un
  enlace roto del sitio de Forge, el segundo es el acuerdo de Alignerr y su
  cesión de IP. Ninguno es un peldaño.

---

## D-29b -- Las cuatro decisiones de la ronda de consolidación del registro, delegadas en bloque

> **Nota de numeración, 2026-11-28.** Esta entrada se escribió como `D-30` y la
> entrada siguiente ---la colección virtualizada--- también, así que durante un
> día hubo **dos D-30** y una cita por número era ambigua. Ya había costado una
> cita cruzada: `docs/STATUS.md` atribuía la batería en dos plataformas
> (`PND-148`) a «owner decision D-30», que es *esta* entrada y no la que todo lo
> demás llama D-30. Se renumeró **ésta** porque es la que nadie más citaba, y
> queda `D-29b` en vez de un número nuevo al final para no romper el orden
> cronológico (D-29 es del mismo día). No se cambió ni una palabra de lo que el
> dueño decidió: la regla de este archivo es que una entrada no se edita después
> de escrita, y eso es sobre su CONTENIDO, no sobre un identificador duplicado
> que hace imposible citarla.

**Traída al dueño:** no hizo falta traerla. La delegó él, el **2026-11-27**,
después de que la 2.8.0 quedara entregada por las dos puertas.

**Decisión del dueño, 2026-11-27, textual:**

> Bien, revisa los pendientes de nuevo. Todo lo que tiene que ver con Alignerr
> y ejecuciones de benchmark cerrar. Los demás verificar y hacer ó preguntarme
> según lo que puedas decidir autonomamente.

**Qué eligió:** dos cosas distintas en una frase. (1) Que **todo lo de Alignerr
y de ejecuciones de benchmark salga del registro** --- tres items: el acuerdo de
contratista con su cesión de IP (`PND-107`), la re-medición de las 600 corridas
contra la 2.5.0 (`PND-040`) y la mitad del acierto de la comparación con captura
de pantalla (`PND-127`). Los dos últimos necesitaban claves de proveedor y gasto
real; ninguno bloqueaba una entrega. (2) Que el resto se **mida** contra el árbol
--- no que se lea el texto del item --- y que lo que se pueda decidir sin su
palabra se decida y se haga.

**Las cuatro que decidí bajo esa delegación**, cada una con la salida elegida y
por qué, porque la delegación no es una excusa para no dejar la huella:

* **`PND-063`, las nueve traducciones del SPEC: salida A, indexarlas.** El mapa
  publicado decía que no se indexaban *«while they remain partial»*, y eso era
  verdad cuando se escribió: las nueve eran un pase de mayo congelado en 34 de 83
  secciones. Lo volvió falso el acto de completarlas (D-05 opción B). Medido ese
  día por su propio productor: **506/506 unidades y 107/107 secciones** en las
  nueve. Nueve traducciones completas del texto normativo, publicadas y
  deliberadamente invisibles para un buscador, es lo contrario de lo que
  completarlas compró. Entran como **cluster `hreflang` recíproco** con el inglés
  (`x-default`). Tres sub-decisiones: el `hreflang` se declara en el mapa y no
  como `<link>` en las diez páginas (las dos formas son válidas y ésta no toca 526
  páginas generadas para decir algo sobre diez); **no** hay `canonical` cruzado al
  inglés, porque eso des-indexaría las nueve, que es justo lo que el cambio
  deshace; y cada `hreflang` se **lee** del `<html lang>` de la página, porque una
  segunda copia a mano de un hecho que el repositorio ya tiene es exactamente cómo
  la premisa anterior quedó vieja. **Lo que queda afuera y es suyo:** el mapa de la
  raíz (`yujin.app/sitemap.xml`) repite la misma premisa falsa en prosa y vive en
  `pkuschnirof/rpaforce`.

* **`PND-147`, el pin del runner: se le pone fecha, y la fecha es del proyecto.**
  El 27-nov un deploy murió en su primer paso porque la etiqueta `ubuntu-latest`
  rotó a 26.04. El ambiente era la única frontera de esta cadena que no estaba
  enfrentada contra una declaración. Ahora lo está, y la parte que podría mentir
  queda dicha: la fecha de revisión **2027-05-01** la eligió este proyecto, **no
  es un anuncio de GitHub** ni la fecha de retiro de la imagen 24.04 --- nadie acá
  la sabe, e inventarla habría sido peor que no tener candado. Lo que compra la
  fecha es que la pregunta se haga en una agenda en vez de hacerla un deploy roto.

* **`PND-148`, la batería en las dos plataformas: la mitad *enforced*, no la
  local.** El item dejaba la elección entre un paso con Docker en la cadena local
  y una matriz de dos runners en CI. Elegí CI: un defecto de una sola plataforma
  tiene que **frenar la entrega**, no depender de que alguien se acuerde de correr
  algo antes de empujar. El deploy ahora **depende** de un job `battery-windows`.
  La mitad local queda disponible (`npm run test:linux-container`) y a propósito
  **fuera** de la cadena, para que la cadena nunca dependa de que Docker esté
  levantado.

* **`PND-152`, los cinco roles de documento: salida (a), declararlos.** Es la
  única de las cuatro que toca el **texto normativo**, y por eso es la que más
  merecía una pregunta. La decidí porque D-27 ya había decidido lo que importaba:
  *«agregar vocabulario no contradice D-28»*. El hecho medido: el validador
  publicado, corrido sobre el árbol entero por primera vez, encontró **45 677
  elementos en 526 páginas** con un rol que la sección 1 no declaraba --- y los
  pintaba **un solo productor**, el generador que renderiza esta especificación
  como página NAC3. O sea que el documento que declara el vocabulario se servía
  marcado con palabras que él mismo no declaraba. La salida (b), despintarlos, era
  más barata y contradecía la decisión del 2026-11-27 sobre la portada. Sección 1
  pasa a declarar **70 roles**; la 6.4, **46** sin evento de finalización. Y el
  candado de vocabulario pasa a enfrentar **nueve** registros: el octavo es el
  marcado que el sitio sirve ---el que faltaba, y el más obvio--- y el noveno es la
  lista **en prosa** de la 6.4, que está escrita a mano con el número en palabras
  y tuvo que pasar de «cuarenta y uno» a «cuarenta y seis» en este mismo cambio.

**Lo que NO decidí, y queda para él:** los seis items que viven en **otro
repositorio** (`PND-064` en `rpaforce`, `PND-065`/`081`/`086`/`089`/`090` en el
producto Forge y su sitio) --- medidos tres veces cada uno, siempre con la misma
conclusión: no se pueden trabajar desde acá, y abrir un ticket al proveedor es
hablarle a un tercero en su nombre. Más `PND-136` (una **discrepancia**, y la
regla 10 dice que una discrepancia la decide el dueño), `PND-137` (publicar o no
el puente MCP cambia la superficie pública del paquete), `PND-067` (un
`NPM_TOKEN` como secreto del repo) y `PND-056` (la passphrase de la clave de
firma).

**Y lo que esta ronda no puede terminar sin él:** un corte de versión mueve la
cadena del contrato, así que la **firma del índice** vuelve a ser el único rojo de
la cadena. Es lo único que un build no puede producir por sí mismo:
`node scripts/sign-contract-api.mjs --sign`.
---

---

*Producido en la estación N2 de la escalera Urazuke. Una entrada de este archivo
no se edita después de escrita: si el dueño cambia de opinión, se agrega una
entrada nueva con la fecha nueva y la anterior queda como historia.*

---

## D-30 -- La colección virtualizada: cuál de las dos puertas es la puerta

**Traída al dueño:** 2026-11-27, con las tres salidas y la evidencia de las dos
puntas (`PND-136`, abierta el 2026-11-26 midiendo eProduction, donde toda la
superficie de listados es jqxGrid).

**Decisión del dueño, 2026-11-27, textual:**

> PND-136 bendecir la 2.7

**Qué eligió:** la salida (b). La puerta de una colección virtualizada es el
**contrato de extensión de la sección 15**, el que la 15.12.1 declaró en la
2.7.0 bajo D-25, y `NAC.declareVirtual(spec)` --- el primitivo brownfield de la
2.0 que resuelve la misma superficie por la puerta del DOM --- queda como **el
camino anterior, que sigue funcionando**. No es la salida que yo había
recomendado: mi lectura era (c), los dos con su alcance escrito, porque el único
recibo de la puerta bendecida corre sobre un virtualizador escrito a mano y no
sobre una librería de terceros. El dueño eligió una sola puerta, y la razón de
peso está en el texto: con un solo código para dos fallas, `declareVirtual` no
puede cumplir la regla 3 de la 15.12.1, así que los dos **no** son equivalentes.

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):**

* `SPEC.md` **15.12.1** nombra `declareVirtual` por primera vez: dice que es el
  camino anterior, que **no se quita ni se deprecia a una advertencia** (promesa
  7 de la sección 12: el código escrito contra él en la 2.0 sigue corriendo sin
  cambios), y dice qué le falta --- la distinción de las dos fallas, sin la cual
  un agente sólo puede reintentar a ciegas.
* Las **nueve traducciones** quedaron en 507 de 507 unidades: la unidad nueva se
  tradujo a los nueve idiomas, con los identificadores idénticos letra por letra
  (`declareVirtual`, `NAC.declareVirtual(spec)`, `{i}`, `null`) y los números
  intactos, que es lo que el candado de identidad verifica.
* El corte de versión **no se movió**: la 2.9.0 ya estaba cortada y sin
  publicar, así que esto entra en ella. La cadena del contrato sí se movió (el
  texto normativo es una de sus entradas), y eso obligó a **re-firmar**.

**Qué NO resolvió (abierto):**

* El único recibo de la puerta bendecida sigue siendo `demos/v27-virtual-grid/`,
  un virtualizador **escrito a mano**. El caso que motivó la puerta --- ag-grid,
  TanStack, jqxGrid --- no tiene recibo todavía. Eso no contradice la decisión:
  es trabajo que se puede pedir, y hoy no está hecho.

---

## D-31 -- El interop MCP: se publica como cuarta entrada del paquete

**Traída al dueño:** 2026-11-27 (`PND-137`, abierta el 2026-11-26: el pedido de
eProduction decía "accesibilidad agéntica", así que por dónde entra el agente
dejó de ser una pregunta teórica).

**Decisión del dueño, 2026-11-27, textual:**

> PND-137 SI

**Qué eligió:** la salida (a), que era la segunda mitad de mi lectura ((b) ahora,
(a) cuando alguien lo pida) y la que el dueño adelantó: el adoptante es él. El
interop **se publica**. `js/nac-mcp-interop.js` estaba en `main` con un
encabezado que decía *"v2.3 PREVIEW. Lives in branch feat/nac-interop-mcp"*, el
build emitía tres bundles y `npm install @nac3/runtime` no traía nada de esto.

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):**

* Cuarta entrada del paquete: `@nac3/runtime/mcp-interop`, con sus cuatro
  artefactos (`.mjs`, `.cjs`, `.browser.js`, `.d.ts`) y su tipado propio.
* **Dos defectos salieron de publicarlo**, los dos medidos antes de escribirlos:
  el archivo terminaba en `})(window);` --- el único de los cuatro que exigía un
  navegador, así que los bundles ESM y CJS no se podían ni cargar fuera de uno
  --- y las tres funciones que reportan por eventos del DOM morían con
  `ReferenceError` sin documento en vez de negar por nombre. Hoy niegan con
  `no_document`, que es la regla que **D-26** escribió para los primitivos del
  runtime; `list_remote_apps()`, que sólo lee estado, funciona igual.
* El encabezado dice qué es y qué **no** es: la navegación cruzada entre
  aplicaciones es **opcional** y ningún nivel de conformidad la menciona.
* Su batería (`runtime/test/mcp-interop-entry.mjs`, 38 aserciones) carga el
  bundle **construido**, no la fuente, y entró a `npm test`, que corre en las dos
  plataformas. Rojo medido con tres mutaciones: sin la entrada en `exports`, con
  el `(window)` de vuelta, y sin el guardia de `export_tree` --- 2, 8 y 2 fallas.

**Qué NO resolvió (abierto):**

* El interop no tiene recibo contra **dos aplicaciones reales**: su batería usa
  un NAC y un documento mínimos escritos en el propio archivo. Lo que prueba es
  el contrato de carga y el de nombres, no una sesión cruzada sobre HTTP.

---

## D-32 -- La publicación a npm pasa a CI

**Traída al dueño:** 2026-11-27 (`PND-067`, criterio 1, abierto desde el
2026-10-28 --- el único criterio de PRE-3 que seguía en rojo).

**Decisión del dueño, 2026-11-27, textual:**

> PND-067 SI

**Qué eligió:** que exista un `NPM_TOKEN` como secreto del repositorio y que
**CI publique**. Era lo único que faltaba para que *"una sola construcción
produzca los dos canales desde el mismo árbol y ninguno se publique a mano"*.

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):**

* `scripts/npm-publish-if-new.mjs`: pregunta al registro **primero** y no hace
  nada cuando la versión ya está publicada --- que es lo que pasa en casi todos
  los push, y un publicador que los pintara rojos se apaga en una semana. Niega,
  en cambio, cuatro cosas: un registro que no se puede alcanzar (jamás leído
  como "todavía no publicado"), un registro que va **adelante** del árbol (eso es
  una publicación a mano desde otro árbol, y cuál de los dos es la verdad no lo
  decide un script), la falta del commit `release(<version>)` --- que es el
  testigo con el que el candado posterior compara el tarball, y su ausencia es el
  caso del clon superficial --- y la falta del token, nombrando el secreto.
* El job `publish-npm` corre **después** del deploy: las dos puertas se mueven en
  un orden, el sitio primero y el paquete después, los dos del mismo commit. Si
  el deploy falla no se publica nada, que es el orden correcto --- un deploy se
  repite, un paquete es para siempre.
* Rojo medido (`scripts/test-npm-publish-ci.mjs`, 23 aserciones, registro local,
  sin red) con tres mutaciones: el registro inalcanzable leído como 404, la
  negativa del testigo anulada y el aviso de "ya publicado" silenciado.
* `runtime/PUBLISH_INSTRUCTIONS.md` reescrito: el procedimiento son cuatro pasos
  y ninguno es `npm publish`. El camino a mano queda escrito para el día que el
  token expire.

**Qué NO resolvió, y conviene no confundirlo:**

* **La clave de firma del contrato sigue offline y sigue sin ser un secreto de
  CI** (PND-034 opción A). CI puede publicar un paquete; **no puede firmar un
  contrato**. Son dos credenciales que contestan preguntas distintas y sólo una
  está ahora en GitHub.
* El token lo guarda el dueño: mientras el secreto no exista, el job avisa y no
  publica --- y **no se pone rojo**, porque un secreto que falta es una decisión,
  no un defecto del árbol.

---

## D-33 -- La clave de firma pasa a tener passphrase

**Traída al dueño:** 2026-11-27 (`PND-056`, abierto desde el 2026-10-26, cuando
medí que la firma era anterior al turno y tuve que **preguntar** quién la había
puesto: no había mecanismo que distinguiera al dueño de cualquier proceso con
consola en esa máquina).

**Decisión del dueño, 2026-11-27, textual:**

> PND-056 SI

**Qué eligió:** la opción A, cifrar la clave vigente. La alternativa honesta era
la B --- dejarla como estaba y escribir que la atribución descansa en el control
físico de la máquina --- y la rechazó.

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):**

* `scripts/sign-contract-api.mjs --encrypt-key`: toma la clave que ya existe y
  la reescribe cifrada con `aes-256-cbc`. **No rota nada**: la mitad privada es
  la misma, así que `api/trust.json`, la cadena y todas las firmas ya hechas
  siguen valiendo. La operación es de ida sobre el único archivo irreemplazable
  del proyecto, así que escribe un archivo hermano, lo **lee de vuelta**, prueba
  que la mitad pública es idéntica y que **no** abre sin la frase, y sólo
  entonces reemplaza el original.
* Rojo medido (`scripts/test-contract-signing-key.mjs`, 30 aserciones): 20 de
  las 30 fallaban contra la base. Niega sin passphrase nombrando la variable,
  niega una clave que ya está cifrada, niega mientras haya un temporal de una
  corrida interrumpida --- y **no lo borra**, porque podría ser la única copia de
  una clave ---, niega una ruta dentro del repositorio, y deja la clave byte a
  byte igual en los cuatro casos. La suite **genera su propia clave de descarte**:
  nunca lee ni copia la del dueño, que es justo el punto del item.
* Lo que falta es del dueño y es un comando: correrlo. Mientras no lo corra, la
  clave sigue en claro y esta decisión no está entregada.

**Qué NO resolvió (abierto):**

* Una passphrase en una variable de entorno la ve cualquier proceso **del mismo
  árbol de procesos** mientras está exportada. Esto sube el costo de firmar en
  nombre del dueño; no lo vuelve imposible. Lo que sí vuelve imposible es firmar
  leyendo un archivo del disco, que era el estado anterior.
* El defecto de numeración que este item arrastraba (dos hallazgos distintos
  llamados **N-47**) quedó corregido en el mismo cambio: el de la clave de firma
  es **N-55** en `docs/PENDING_AUDITORIA_2026-10.md`, con sus nueve campos.

---

## D-34 -- Los pendientes de otros repositorios salen del registro

**Traída al dueño:** 2026-11-27. Se la traje el día anterior como pregunta
("¿los saco del registro de nac-spec o preferís que sigan acá como
recordatorio?") y la contestó dentro del mismo mensaje de las cuatro decisiones.

**Decisión del dueño, 2026-11-27, textual:**

> Y borra todos los pendientes de otros repos.

**Qué eligió:** que los **seis** items que no se pueden tocar desde este
repositorio dejen de estar en su registro. Son `PND-064` (los scripts de build
de un repo privado servidos en rpaforce.com), `PND-065` (un defecto de la
herramienta Forge: el recibo `red_proof` no puede nombrar trabajo de otro
repositorio), `PND-081` (la ficha de npm de Forge manda a un 404), `PND-086`
(19 páginas del sitio de Forge enlazan un repositorio privado), `PND-089` (la
página de compuertas de Urazuke enlaza un registro de decisiones no publicado) y
`PND-090` (la descarga del escritorio, el manifiesto de winget y los mensajes de
error en diez idiomas, los tres apuntando a un repositorio sin acceso).

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):**

* Se **borraron**, no se cerraron --- igual que los 25 peldaños de D-29 y por la
  misma razón: un cierre afirmaría que el trabajo se hizo, y ninguno de los seis
  se hizo. El registro pasó de **11 items abiertos a 5**, medido con
  `yujin.pending.list` antes y después, y el contador `next_id` **no se tocó**,
  así que ningún número se reusa.
* El texto completo de los seis quedó en
  `docs/ARCHIVO_OTROS_REPOS_2026-11-27.json`, **rastreado en git y no
  publicado** --- la misma combinación que D-29 necesitó, y por el mismo motivo:
  es su único respaldo, porque el registro de Forge no versiona. Medido:
  `node scripts/check-docs-publication.mjs` lo cuenta entre los **123
  retenidos**, no entre los 137 que suben.

**Qué NO resolvió (abierto):**

* **Los seis problemas siguen existiendo.** Lo que salió del registro es su
  seguimiento acá, no el defecto: el sitio de Forge sigue enlazando un
  repositorio privado y la descarga del escritorio sigue dando 404. Si se
  trabajan, se trabajan en su propio repositorio y con su propio registro --- que
  es exactamente lo que esta decisión reconoce.

## D-35 -- Los nueve hallazgos de la revisión adversarial se arreglan todos, y dos de ellos eran decisión suya

**Traída al dueño:** 2026-11-28, al final de la revisión adversarial que él
mismo había pedido. Se la traje como dos preguntas al pie del informe: si
arreglaba el XSS en el momento o lo dejaba para una tanda, y si abría un
pendiente por hallazgo o los dejaba sólo en el documento.

**Decisión del dueño, 2026-11-28, textual:**

> Abre un pending de cada hallazgo y arreglalos todos y cierra cada uno luego
> de arreglado y testedado. Luego commitea implementa deploya y publica todo.

**Qué eligió:** los nueve, sin triage. Y eso resolvió de paso **dos** que el
informe había dejado explícitamente en sus manos, porque la regla 10 del
contrato de convivencia dice que una diferencia entre el código y el texto
normativo la decide el dueño y no se arregla en silencio:

* **El alcance de la 19.3** (hallazgo 3, `PND-162`). El texto nombra ocho
  primitivos y termina con *"y cualquier otro que resuelva un nombre
  consultando el documento"*. Medido ese día: 69 de los 151 exportados seguían
  muriendo con un `ReferenceError` crudo. Las dos salidas eran extender la
  guarda a la familia o **acotar la 19.3 a los ocho que nombra**. Eligió la
  primera, que es la que deja el código cumpliendo el texto tal como está
  escrito --- así que **el texto normativo no se tocó**, y no hace falta: hoy
  el código hace lo que la 19.3 ya decía.
* **El alcance del candado de higiene** (hallazgo 6, `PND-165`). `scripts/` se
  publica entero y estaba fuera del escaneo que promete cubrir el código
  publicado. Las dos salidas eran ampliar el candado o **excluir `scripts/` del
  despliegue**. Eligió la primera. La segunda pregunta --- si `scripts/` debería
  publicarse --- **sigue abierta y no la decidió esto**; lo que quedó cerrado es
  que mientras se publique, se escanea.

**Consecuencia (lo que la decisión obligó a hacer, el mismo día):** la
`2.9.1`, un PATCH sin capacidad nueva, con los nueve arreglados, cada uno con
su candado y --- donde el defecto se podía replantar --- con su mutación roja
corriendo en la cadena. Los dos de seguridad tenían PoC antes del arreglo y lo
tienen después como rojo: el XSS del editor (`PND-160`) y el bearer del host
viajando a donde apuntaba el peer (`PND-161`). El único agregado de API es
`NAC.documentPrimitives()`, que reporta una declaración. Ningún rol, evento,
atributo ni campo de manifiesto cambió.

**Lo que esta decisión NO decidió:** si `scripts/` se publica (arriba), y la
pregunta que el informe dejó como punto ciego --- la cadena de firma del
contrato frente a un atacante con escritura en el hosting, que es un replay de
una entrada ya firmada. Ésa sigue sin medir y está nombrada como tal.

---

## D-36 -- Los tres pendientes que esperaban su palabra se deciden delegados: ocho roles entran, uno se rechaza, y la ausencia de evento deja de ser un callejón

**Traída al dueño:** 2026-11-28. La sesión anterior le había traído tres
pendientes que el registro declaraba como `blocker_who` suyo, uno por uno y
con su medición: **PND-169** (24 de los 70 roles tenían evento de finalización
y 46 no, y cinco de esos 46 se clickean en cualquier aplicación real),
**PND-171** (nueve candidatos a rol, con cuántas veces aparece hoy cada
concepto escrito de otra forma, y la nota explícita de que decidía él y no el
modelo) y **PND-172** (dos números de `CLAUDE.md` que el código contradice,
en un archivo que él mismo pidió que no se toque sin traerle la contradicción
primero).

**Decisión del dueño, 2026-11-28, textual:**

> Ahora arregla todos los pending.

**Qué eligió, y por qué eso es una delegación y no una orden mecánica.** Los
tres estaban abiertos **esperándolo a él**, y los había leído el turno
anterior con sus opciones y su costo. "Arreglalos todos" sobre un registro
cuyos tres items dicen *lo decide Pablo* es la delegación que la sección "Cómo
trabaja el dueño" describe: alta autonomía, consulta sólo cuando la decisión
afecta **lo que el proyecto logra**. Así que las decisiones de detalle las tomó
el agente y quedan acá fechadas, con su razón, para que él pueda revertir
cualquiera --- y hay un punto natural donde revertirlas sin costo, porque la
publicación de una versión nueva **necesita su firma** sobre el índice del
contrato.

**Las diez decisiones que la delegación produjo, una por una:**

* **`cell` y `column-header` entran.** Había `data-table` y `row` declarados
  y la celda no tenía palabra --- mientras `NAC.dt_set_cell()` y
  `nac:dt:cell_edited` existen desde la 2.1: la implementación leía un
  concepto que el vocabulario no podía nombrar. Medido: 8263 `<td>`, ninguno
  direccionable; 1429 `<th>`, uno con rol. **No reabre D-30:** esa decisión es
  sobre la grilla virtualizada de terceros, que entra por el contrato de
  extensión de la sección 15; un `<td>` del DOM es otra superficie.
* **`menu-item` entra, y se opera.** Había `menu` sin palabra para su
  entrada, y el árbol tenía 113 escritas como `option`, cuya definición en 1.1
  dice *dentro de un campo*. Responde con el contrato `action`, igual que
  `button` desde la 2.7: una entrada de menú es un disparador de acción, y los
  eventos ya existían y ya se emitían. Una página que escribe `option` sigue
  funcionando: no se deprecia nada.
* **`image` entra.** `avatar` es una imagen especializada y el caso general no
  tenía nombre --- la misma forma de media familia que hizo necesarios a
  `list-item` y `heading` en la 2.9. Medido: cero `<img>` en este árbol, que
  es justamente por lo que se había pasado por alto.
* **`form` entra.** `region` es un área nombrable y no dice nada sobre el
  envío; el control que envía sigue siendo un `action`.
* **`badge`, `tooltip` y `progress` entran:** las tres anotaciones que un
  agente lee **antes** de operar un control. `badge` es el patrón más extendido
  de los nueve candidatos con diferencia (256 apariciones de una clase CSS
  contra cinco `status` declarados, y `status` es una región viva, no una
  cuenta pegada a un elemento). `tooltip` (12 `title=`) y `progress` (no
  existe en este árbol) se declaran **para las aplicaciones que los tienen**, y
  eso está escrito en su fila: son vocabulario sin consumidor acá, que es
  exactamente lo que el dueño pidió cuando dijo que quería un paquete completo
  porque el adoptante son sus propios sistemas.
* **`validation-message` se RECHAZA**, y el rechazo está escrito en el texto
  normativo para que no se reabra como descuido. La palabra para eso es
  `feedback`, que `NAC.read_feedback()` ya consume y que D-28 mantuvo a
  propósito como rol propio. Dos palabras para un concepto es la deriva que las
  siete ortografías de 1.5 existen para cerrar.
* **La ausencia de evento de finalización se resuelve con una puerta, no
  declarando eventos.** PND-169 pedía decidir *cuáles de los 46 reciben
  familia y con qué evento*, y la medición contestó algo que la pregunta no
  anticipaba: para cuatro de los cinco roles nombrados **el runtime no emite
  nada** --- no hay evento para la selección de una fila, de un item de lista,
  de un item de menú ni de un punto de gráfico. Declarar uno en `SPEC.md`
  habría sido el defecto peor: un evento que el documento nombra y ningún
  runtime emite es lo que `check-event-vocabulary.mjs` refusa en su segunda
  dirección, y con razón. El que sabe qué evento dispara su widget es el
  anfitrión, así que la 1.4.1 le da la misma clase de puerta que la 1.4 le dio
  al vocabulario de roles: `NAC.declare_completion_event(role, events)`.
* **Y sintetizar un evento se rechazó explícitamente.** La alternativa era que
  el runtime emitiera su propio acuse después del click, como ya hace desde la
  1.6.4 con los campos de tipo interruptor. Para una fila eso convierte el
  acuse en *"el click se entregó"* en vez de *"el widget confirmó"*: un falso
  positivo, o sea daño silencioso. Hoy el modo de falla es ruidoso y
  recuperable (un vencimiento que dice por qué); el otro no lo sería.
* **Los dos números de `CLAUDE.md` se corrigen, y la clase se cierra con un
  candado.** Eran 131 eventos contra 132 medidos y nueve familias públicas
  contra diez. Corregirlos era lo de menos: lo que faltaba era que
  `CLAUDE.md` --- el documento que toda sesión lee **antes** de su primera
  acción --- era la única frontera de este repositorio enfrentada contra nada.
  Hoy la enfrenta `scripts/check-prose-numbers.mjs`, con ocho números vivos y
  su rojo, y **en su primera corrida encontró un tercero** (la cadena había
  crecido a 64 pasos y la prosa seguía diciendo 62).
* **Lo histórico no se reescribe.** El 131 de D-28 **se deja como está** y se
  corrige con una errata fechada abajo, por la misma razón por la que esta
  entrada existe: un registro de decisiones que se edita hacia atrás deja de
  ser un registro.

**Consecuencia:** la `2.10.0`, un MINOR aditivo de punta a punta. 78 roles, 7
alias, 133 eventos, 53 roles sin evento de finalización declarado, y un verbo
nuevo en la API pública. Nada se renombró, nada quedó obsoleto y ningún
comportamiento por omisión se movió: una página escrita contra la 2.9.1 se
comporta idéntico. Las nueve traducciones siguen al 100% (524 unidades por
idioma, 21 nuevas cada una) con identidades intactas, y el recibo del verbo
nuevo es `runtime/test/declare-completion-event.mjs`: 70 chequeos con siete
mutaciones rojas plantadas en los bytes del runtime.

**Lo que esta decisión NO decidió:** si los otros ocho candidatos que la
medición de PND-171 no cubrió deberían existir (no se buscaron: la lista era la
que el dueño trajo), y si `scripts/` se publica --- que sigue abierta desde
D-35.

### Errata de D-28 (2026-11-28, PND-172)

El número de eventos que esta entrada declara dos veces --- **131**, en la
tabla del hueco y en la frase *"Se nombran los 131 eventos"* --- **nunca fue
correcto**. Medido: la sección 6.4 nombró **132** desde el día que nació
(`git show v2.8.0:SPEC.md` sobre 6.4 da los mismos 132 nombres que HEAD) y
`scripts/check-event-vocabulary.mjs` es byte a byte idéntico desde entonces,
así que la prosa estuvo corrida en uno desde el principio en vez de quedar
vieja. Se buscó una definición de "evento" que diera 131 y **no se encontró
ninguna** (ni excluyendo los nueve que se componen al emitir, ni por forma del
nombre: 29 de dos segmentos, 100 de tres y 3 de cuatro). El texto de D-28
**no se corrige**: editar hacia atrás un registro de decisiones lo deja de ser.
Hoy son **133**, con el que la 2.10.0 agregó
(`nac:completion_event_declared`).

---


## D-37 -- Los dos pendientes que la 2.10.0 abrió midiendo se cierran delegados: el vocabulario de atributos entra al texto normativo, y los tres parsers de un literal pasan a ser uno

**Traída al dueño:** 2026-11-29. La ronda de D-36 cerró cuatro pendientes y
**abrió dos** por la regla 9 del contrato --- lo que aparece de paso se
registra con su evidencia, no se arregla de paso: **PND-174** (dos parsers del
mismo literal del runtime, y uno no sacaba comentarios) y **PND-175**
(`data-nac-value` lo lee el runtime y `SPEC.md` no lo nombra ni una vez). Los
dos quedaron con su punto ciego declarado, y en los dos el punto ciego era lo
que decidía el tamaño.

**Decisión del dueño, 2026-11-29, textual:**

> firmado. Porqué no se cerraron 174 y 175? hazlos.

**Por qué esto es una delegación.** PND-175 cerraba diciendo, textual, *"QUE
HAY QUE DECIDIR (regla 10, es del dueño): si el atributo se declara en el texto
normativo (aditivo, no cambia conducta) o si se declara que NO es parte del
contrato y el runtime deja de leerlo"*. "Hazlos" sobre un item que dice *lo
decide el dueño* es la misma delegación que D-36, y vale la misma salvaguarda:
las decisiones de detalle quedan acá fechadas y con su razón, y hay un punto
natural para revertir cualquiera sin costo, porque publicar necesita **su
firma** sobre el índice del contrato.

**Lo que las dos mediciones encontraron, que es más de lo que los items
decían.** Ninguno de los dos puntos ciegos salió del tamaño con el que se
registró:

* El punto ciego de PND-174 preguntaba si había **otros tests** con el mismo
  parser ciego. Respuesta medida: en la batería del runtime, `roles-click.mjs`
  es el único que extrae un literal con nombre (los demás `matchAll` son
  parsers de selector del harness del DOM). Pero el barrido encontró un
  consumidor que el item no nombraba y que es peor que un test:
  **`scripts/build-contract-api.mjs`**, el productor del contrato publicado,
  usaba el mismo regex ciego --- y eso era un **defecto vivo**:
  `api/latest/contract.json` declaraba `roles[]` con **95 entradas para 78
  distintas** (`option` y `menu-item` tres veces cada uno, 13 más dos veces),
  derivado a la cadena del contrato. Se midió también **por qué ningún candado
  lo vio**: `check-role-registries.mjs` sólo afirmaba que cada rol publicado
  está *declarado* --- y un duplicado lo está --- e imprimía `OK ... 95 roles`
  sin confrontar 95 contra 78.
* El punto ciego de PND-175 preguntaba si había **otros atributos** en la misma
  situación que `data-nac-value`. Respuesta medida: el runtime lee o resuelve
  **44** atributos `data-nac-*` y escribe otros **7**; el contrato publicaba
  **49** desde un barrido de archivo entero sobre `js/nac.js` solo, ciego a
  comentarios; y el texto normativo nombraba **11**. Tres registros, ninguno
  de acuerdo con otro.

**Las siete decisiones que la delegación produjo, una por una:**

* **El vocabulario de atributos entra al texto normativo, aditivo** ---
  `SPEC.md` **2.5**, con 2.5.1 (los 44 que el runtime lee) y 2.5.2 (los 7 que
  sólo escribe, reservados). Se eligió **declarar** y no la otra opción que
  PND-175 ofrecía (que el runtime deje de leerlos), por una razón de tamaño:
  dejar de leer cambia conducta en 44 lugares de un runtime publicado, y
  declarar no cambia ninguna. Una página escrita contra la 2.9.1 se comporta
  idéntico.
* **La partición es mecánica, no editorial.** 2.5.1 es *lo que el runtime lee
  o resuelve por selector* y 2.5.2 *lo que sólo escribe*. Se eligió así porque
  es derivable del código y por lo tanto **candadeable**; una partición por
  intención ("lo que el autor escribe") no lo es. Tres de los de 2.5.1 los
  mantiene el runtime y no el autor, y eso lo dice su fila en prosa, no la
  estructura.
* **`data-nac-hint` se corrige a `data-nac-a11y-hint` en 15.11** (regla 10: el
  comportamiento actual es la especificación). Medido: `data-nac-hint` **nunca
  existió** en el runtime --- `git log -S'data-nac-hint' -- js/nac.js` está
  vacío --- y el atributo que sí existe, `data-nac-a11y-hint`, el texto
  normativo no lo nombraba nunca. Un adoptante que seguía el documento al pie
  de la letra no obtenía nada. La frase dice *desde la v1* y sigue siendo
  cierta: el atributo llegó en la v1.8.0.
* **`data-nac-confirmation-message` NO entra.** Lo anuncia el changelog de la
  v1.9.0 como atributo del anfitrión y **no lo lee nadie**, en ninguna versión
  desde entonces: su única aparición en el árbol es la línea del changelog. Se
  publicaba igual en `attributes[]` porque el barrido contaba comentarios. Por
  la regla 10 lo que manda es lo que el código hace, así que deja de
  publicarse y **no se declara**. Queda como discrepancia registrada, no como
  arreglo silencioso: tocar el runtime para que lo lea sería agregar conducta.
* **Un solo extractor de literales** --- `scripts/runtime-literals.mjs` ---
  importado por los tres consumidores. Se eligió esto y no "que el regex de
  cada uno saque comentarios", que era la opción (b) del item: tres copias que
  coinciden hoy son tres copias que pueden volver a divergir. Refusa cinco
  formas de literal roto, y una de ellas es nueva: un miembro repetido una vez
  que se sacan los comentarios.
* **El candado de roles gana la aserción que le faltaba**: `roles[]` sin
  duplicados y con el mismo tamaño que la tabla normativa. Es la mitad que no
  estaba, y arrancó **roja sobre el defecto real**, nombrando los 15 roles.
* **La 2.10.0 absorbe esto en vez de salir y dejarlo para una 2.11.0.** La
  versión **nunca se publicó** --- npm y el sitio sirven la 2.9.1, verificado
  desde afuera esa noche ---, así que la entrada de la cadena todavía no la vio
  nadie y reescribirla es lo que el propio constructor autoriza (`--force` *if
  this version never shipped*). El costo es una firma más, no dos releases.

**Consecuencia:** la `2.10.0` suma el vocabulario de atributos a las ocho
hojas y la puerta de D-36. Sigue siendo aditiva de punta a punta: ni un
primitivo nuevo, ni un campo de manifiesto nuevo, ni una conducta por omisión
movida. **Sí cambia un byte publicado**: `api/latest/contract.json` pasa de 95
a 78 roles y de 49 a 51 atributos, los 51 que las tablas declaran. Las nueve
traducciones siguen al **100%** (534 unidades por idioma, 11 nuevas cada una)
con identidades intactas. Los recibos son
`scripts/test-runtime-literals.mjs` (15 casos, y uno mide la receta vieja
moviéndose sobre los mismos bytes para que el arreglo no sea una afirmación) y
`scripts/test-attribute-registries.mjs` (17 casos, 14 divergencias plantadas y
dos que afirman lo contrario: que un atributo nombrado en un **comentario** no
entra al vocabulario).

**Lo que esta decisión NO decidió:** si `scripts/` se publica --- abierta desde
D-35 ---, si el changelog del runtime debería corregir su anuncio de
`data-nac-confirmation-message` (es un registro histórico, y el encabezado del
propio archivo ya dice que ante una divergencia gana el export), y si las
referencias a *"sec 3.1"* que ese changelog usa deberían re-numerarse a la
numeración de hoy.

---

## D-38 -- El lienzo de dibujo entra por el contrato de extension, y la tarjeta de limites de la portada se reescribe en diez idiomas

**Fecha:** 2026-11-29.
**Frase textual del dueno:** *"1) el lienzo de dibujo entra por el contrato de
extension y la tarjeta de la portada se reescribe en diez idiomas. Avanza con
todo el plan"*. Y, en el mismo turno, mientras el trabajo ya estaba en curso:
*"Una vez que canvas y sus dibujos internos puedan ser accesibles por NAC3 haz
un demo en el cual se acceda a canvas, se cree un lienzo y via NAC3 manipule las
propiedades de los objetos creados en el lienzo. Debe ser espectacular o nada."*

**Que decidio.** Las dos discrepancias que la medicion del 2026-11-29 dejo
abiertas ---**D-21** (el rol `canvas` afirma que 15.12 le asigno una puerta, y
la tabla no tiene su fila) y **D-22** (la portada publica que el dibujo **no** se
puede nombrar mientras el rol publica que si)--- se cierran por la **misma**
salida, que era la opcion (a) de cada una: la superficie **entra**, y la punta
que cede es la de la portada.

**Lo que se construyo, en el orden del plan ---el recibo primero y el texto
despues, que es el metodo que esta casa ya uso en la 2.9.1 y en la 2.10.0.**

* **Dos recibos contra libreria que este proyecto no controla.**
  `demos/v29-excalidraw-canvas/` ---un **Excalidraw 0.17.6** real: el agente
  dibuja un diagrama de doce objetos, lo enumera, y cambia color, tamano,
  posicion, etiqueta y seleccion de los objetos que dibujo--- da **47 de 47**, y
  `demos/v29-chartjs-canvas/` ---un **Chart.js 4.4.7** real: tres series y
  quince puntos, cada uno con el numero que el grafico pinto--- da **26 de 26**.
  Cada efecto se verifica **dos veces**: por el protocolo y contra la API de la
  propia libreria, asi que un verde quiere decir que la cosa paso en la
  aplicacion y no en nuestra contabilidad.
* **El indice del interior, como CONVENCION y no como primitivo nuevo**
  (`SPEC.md` **15.12.8**). Una ruta de estado `objects.index` que contesta una
  entrada por objeto ---identidad, nombre, clase, etiqueta, caja en las
  coordenadas de la aplicacion---, dos negaciones (`plugin.object_not_found` y
  `plugin.object_offscreen`) y una lista de verbos que un plugin **deberia**
  usar para que dos lienzos escritos por dos equipos se parezcan. **No agrega
  ni un primitivo, ni un backend, ni un campo de manifiesto**: 15.4 declara que
  agregar un backend sube la version del mecanismo, y nada de esto lo hace. Un
  manifiesto escrito contra la 2.6 sigue andando sin tocarlo.
* **Dos filas nuevas en la tabla de 15.12, no una.** El lienzo de dibujo entra
  por el contrato de extension; **el raster de un lienzo** ---leer el mapa de
  bits, OCR sobre el, apuntar por coordenada de pantalla--- queda **fuera de
  alcance, declarado**. Es la misma superficie vista de sus dos lados, y es lo
  que separa esto de un agente por captura de pantalla.
* **La tarjeta L1 de la portada reescrita en los diez idiomas**, mas una quinta
  tarjeta de superficie con su recibo. L1 dejaba al lector con *"el dibujo no"*
  y ahora dice cual es el limite de verdad: el raster. El candado refusa la
  vuelta de la frase vieja, igual que D-26 hizo con las tres frases que definian
  el protocolo como marcado del DOM.
* **El candado**: `scripts/check-surface-doors.mjs` gana las dos filas y los dos
  recibos, con su rojo al lado.

**Lo que la medicion corrigio sobre la marcha, y vale conservar.** Dos cosas
aparecieron construyendo y ninguna se podia razonar desde afuera: **Excalidraw
publica su cambio como un callback de prop, no como un emisor**, asi que la
fachada del adoptante convierte `onChange` en un `EventTarget` y el manifiesto
lo escucha declarativamente ---esta escrito en el demo en vez de escondido---; y
**`updateScene` aplica la escena de inmediato pero el estado de la aplicacion
---scroll y seleccion--- recien en el proximo render**: un `select` emitido
justo despues de un `scroll_to` leia el scroll **anterior** y reportaba un exito
que nadie podia ver. Los tres verbos que tocan estado de aplicacion ahora
vuelven cuando la aplicacion lo aplico de verdad.

**Lo que esta decision NO decidio.** Si `narrate`, `tree` y `context` deberian
contestar por el interior de un plugin: 15.12.8 **declara** que siguen ciegas y
el recibo lo mide, porque ensenarles a contestar cambiaria la conducta de tres
funciones publicadas que hoy devuelven un vacio conocido, y las tres exigen
documento igual (19.3). Y si el raster deberia tener alguna vez una puerta: hoy
es limite declarado, con candado.

---

## D-39 -- El changelog del runtime declara su propia numeracion; sus entradas no se renumeran

**Fecha:** 2026-11-30.
**Frase textual del dueno:** *"PND-176 la linea en la entrada. OK."*

**Que decidio.** La opcion (b) de **PND-176**: las referencias de seccion del
changelog de la cabecera de `js/nac.js` **se quedan como estan**, y el changelog
**declara en su entrada** que sus numeros son los que regian cuando se escribio
cada entrada. Ninguna entrada historica se edita.

**La medicion que lo justifica, corrida el 2026-11-30.** El changelog cita el
texto normativo por numero de seccion ---`(sec 3.1)`, `(sec 6.2.32)`--- y nada en
este arbol habia confrontado nunca esos numeros contra los encabezados que
`SPEC.md` tiene. **18 de sus 19 referencias nombran un encabezado que el
documento ya no tiene.**

El caso que decidio la salida es `sec 3.1`, citado **cinco** veces: lo que la
entrada de la v1.9.0 llamaba asi ---las pistas de accesibilidad, la etiqueta
braille, el motivo de salteo--- vive hoy en la **17** y, desde la 2.10, en la
**2.5**. Es **una referencia vieja apuntando a dos de hoy**, asi que renumerarla
no seria corregir un indice: seria **reescribir el registro**, que es lo que la
errata de D-28 ya decidio que esta casa no hace.

**Que se construyo.**

* **La declaracion viaja en el paquete.** No es una nota de repositorio: la
  cabecera de `js/nac.js` entra en tres de los archivos de `runtime/dist/`, asi
  que un adoptante que lee el runtime que instalo se entera de por que una
  referencia no resuelve, en vez de descubrirlo contra el documento. Por eso
  esta decision salio como la version **2.11.1** y no como un cambio de
  documentacion suelto: cambiar los bytes de `js/nac.js` sin subir la version
  dejaria al sitio sirviendo un runtime que no es el que npm declara para la
  2.11.0, y la cadena del contrato grabo el hash de ESE archivo.
* **Un candado, porque una regla que vive en un comentario que cualquiera borra
  no es una regla.** `scripts/check-changelog-references.mjs` exige la frase
  declaratoria y confronta las referencias contra el indice de `SPEC.md`. Su
  rojo es `scripts/test-changelog-references.mjs`, **8 casos**, y **tres son
  sobre los modos de falla del propio candado** y no del arbol: un indice de
  encabezados que vuelve vacio, y un limite entre el changelog historico y el
  codigo vivo que no se puede encontrar. El tercero se gano el lugar: agarro al
  candado reportando un limite **300 lineas adentro del codigo vivo** como si
  fuera el final del changelog.
* **Dos poblaciones, separadas a proposito.** El changelog termina en la v1.9.0
  y esta congelado por naturaleza: el candado exige que su cuenta **no se mueva**
  (un cambio ahi quiere decir que se edito una entrada, y eso es justo lo que
  esta decision no eligio). El cuerpo del archivo es otra cosa.

**Lo que esta decision NO decidio, y aparecio midiendola.** El cuerpo de
`js/nac.js` ---comentarios al lado del codigo tal como esta hoy, no un registro
historico--- tiene **57 referencias sobre 22 secciones distintas** que tampoco
resuelven. Esas las sigue un lector del fuente de hoy, asi que no las cubre el
mismo argumento. **No se arreglaron** (decidir que quiere decir cada una de las
22 es trabajo sobre el texto normativo, y el alcance de esta ronda era el
changelog): quedan en **PND-181** esperando la palabra del dueno, y **ratcheadas**
por el mismo candado, que refusa la 58va ---y refusa tambien que el numero baje
sin que alguien lo actualice, para que no se podrido en silencio.

---

## D-40 -- `objects.index` publica la etiqueta tal como se tipeo Y tal como quedo maquetada, y el nombre sale de la primera

**Fecha:** 2026-11-30.
**Frase textual del dueno:** *"PND-179 publicar los dos campos."*

**Que decidio.** La opcion de los dos campos de **PND-179**: el indice del
interior del plugin de referencia de 15.12.8 publica `label` ---**lo que se
tipeo**, que es el dato--- y `label_wrapped`, que aparece **solo cuando** la
aplicacion lo maqueto distinto.

**El defecto, medido el 2026-11-30 construyendo el estudio del lienzo.**
`object.label` escribia una etiqueta y `objects.index` la devolvia **distinta**.
Excalidraw re-maqueta el texto de una etiqueta ligada al ancho de su contenedor
y guarda la forma **maquetada** en `text`, dejando lo tipeado en `originalText`;
el plugin publicaba `text`. Asi que una etiqueta escrita como
`Approved + notified` en una caja de 200 unidades volvia con un salto de linea
donde habia estado el segundo espacio: **el verbo reportaba ok, el indice
contestaba una cadena que el agente nunca escribio, y la comparacion de las dos
fallaba por un motivo que el contrato no nombra en ninguna parte**. Es la misma
familia que el defecto de scroll/seleccion que la propia 2.11.0 arreglo: la
forma de un exito que nadie puede verificar.

**Por que los dos campos y no uno.** Reportar lo que la aplicacion tiene puede
ser lo correcto ---15.12.8 dice que el indice describe el estado de la
aplicacion, no la intencion del agente--- y lo tipeado es lo que un agente puede
comparar. Las dos lecturas son ciertas, asi que el indice lleva las dos. Lo que
**no** es preferencia es cual de las dos alimenta el **nombre**: la **regla 3**
de 15.12.8 dice que la identidad sale de los datos y nunca de la pantalla, asi
que el nombre derivado lee lo tipeado. Leer la forma maquetada haria que el
nombre automatico de un objeto dependa **del ancho de su propia caja** la
primera vez que una palabra sola sea mas ancha que la caja, que es exactamente
la deriva que esa regla prohibe.

**Un dato que aparecio construyendo y no razonando.** El editor **no reemplaza**
el espacio donde corta: le **agrega** un salto de linea, asi que la forma
maquetada lleva los dos caracteres. O sea que las dos formas **no se derivan una
de otra por ninguna regla que a un agente se le pueda contar** ---que es la
razon por la que el segundo campo es informacion y no ruido.

**El alcance, dicho con precision.** Esto es el **plugin de referencia** del
demo, no el paquete publicado: llega a un adoptante por el sitio y no por
`npm install`. `SPEC.md` 15.12.8 **no se toco**: su regla 2 ya dice que una
entrada lleva `label` cuando la aplicacion lo tiene y que PUEDE llevar las
propiedades que la aplicacion considere parte del objeto, asi que el campo nuevo
es una convencion del plugin y no vocabulario nuevo del protocolo.

**Recibos.** `demos/v29-excalidraw-canvas/` paso de **47** a **52 de 52** en un
Chromium real, cinco aserciones sobre este defecto ---y la **primera de las
cinco afirma que el editor de verdad partio el texto**, porque una etiqueta que
entrara en la caja no afirmaria nada. Las dos mitades del arreglo se revirtieron
en los bytes del plugin y las aserciones nuevas se pusieron en rojo: **3 de 52**
con el indice volviendo a publicar la forma maquetada, **2 de 52** sin el segundo
campo, y el archivo quedo byte a byte igual al de antes de la prueba. El estudio
(`packages/nac-canvas-studio/`) da **48 de 48** y su comparacion, que antes
normalizaba los espacios **a proposito y con el motivo escrito al lado**, ahora
es **exacta**: normalizarla otra vez taparia el defecto si volviera.

**Lo que esta decision NO cubrio, declarado.** El caso del corte **dentro de una
palabra** ---el unico que movia el nombre derivado--- no se reprodujo en
navegador. El arreglo lo vuelve imposible por construccion (el nombre lee lo
tipeado, y hay un solo productor), pero eso es una lectura del codigo y no una
corrida.

---

## D-41 -- Una cita viva nombra su seccion por **titulo** y el numero la acompana; donde el texto normativo no la tiene, la cita lo dice

**Fecha:** 2026-12-01.
**Frase textual del dueno:** *"Todo de acuerdo con tu recomendación. Procede"*,
sobre las dos reglas y el orden de cinco tandas de
`docs/internal/PND-181_OPCIONES_Y_RECOMENDACION_2026-12-01.md` (explicado en
`docs/internal/PND-181_EXPLICADO_2026-12-01.html`).

**Que decidio.** La opcion **b2** de **PND-181** / **D-23**, con su regla de
desempate y con la tanda 1 saliendo como PATCH **2.11.2**:

1. **La regla de cita.** Una referencia **viva** ---un comentario al lado del
   codigo de hoy, un mensaje que el runtime emite, una referencia cruzada de
   `SPEC.md`--- nombra su seccion por **titulo**, y el **numero la acompana**:
   `SPEC "Event detail shape" (6.1)`. Donde el texto normativo **no tiene**
   seccion para eso, la cita **lo declara** en vez de apuntar a un numero.
2. **La regla de desempate del balde B**, que reemplaza cinco decisiones por
   una: un comentario apunta a donde la **conducta** esta declarada;
   `2.5.1` ---la tabla de atributos--- se cita **solo** cuando el comentario es
   sobre el atributo en si.
3. **El orden:** primero los cuatro mensajes emitidos, como PATCH; despues el
   balde A (mecanico), el balde C en modo (b), el balde B con la regla de
   desempate, y las tres referencias de afuera del cuerpo.

**Por que b2 y no (a) re-numerar.** El **numero es la parte que se podre**: se
renumera cada vez que el documento crece, y la prueba no es un argumento ---las
**dos** citas muertas de `SPEC.md` **consigo mismo** nacieron con el vocabulario
de atributos de la **2.10**, un mes antes de encontrarse. Re-numerar deja el
arbol correcto hoy y la decimoseptima cita muerta en el proximo bump. Lo que
vuelve **segura** la mitad del numero es que el candado ya resuelve numeros
contra el indice: confrontar el **par** convierte una renumeracion olvidada en
un rojo mecanico en vez de un lector mandado a otra parte. Y en el balde C la
opcion (a) **no existe**: no hay numero al que apuntar.

**La parte con victima, y por que fue primera.** Cuatro de las 51 referencias
vivas no eran comentarios sino **texto que el runtime le entrega a un
adoptante** (`duplicate_plugin_no_instance_id`, `drag_type_unknown` x2,
`skip_without_reason`, los cuatro emitidos por `NAC.validate_global()`), y viajan
en las tres entradas del paquete y en **cada version publicada desde la 2.5.0**.
Medido el 2026-12-01 antes de decidir el orden, fue tambien la mas barata:
**ninguna** asercion de la cadena compara el **texto** de esos mensajes ---las
once que los tocan comparan el campo `code`--- y el contrato publicado **no
lleva** esas frases (`api/*.json`: cero apariciones; el contrato publica su
propia prosa por codigo), asi que corregirlas no pone nada en rojo ni agrega
trabajo de firma. El `code` de cada hallazgo **no se toco**: es la parte con
promesa de estabilidad (seccion 12, promesa 4) y la parte que una integracion de
CI mira.

**Consecuencia -- el candado dejo de ser un ratchet.** Tres de las ocho
poblaciones de `scripts/check-changelog-references.mjs` quedan grabadas en
**cero**, asi que refusa la **primera** cita muerta en vez de aceptar N y
refusar la N+1. Su parte F nueva confronta cada par
`SPEC "<titulo>" (<numero>)` en las **dos** direcciones ---el numero tiene que
ser un encabezado y el titulo de ese encabezado tiene que ser el citado---, con
**piso** de poblacion, porque un escaner que dejara de encontrar pares no
confrontaria nada y reportaria que todo coincide. **31 pares** confrontados. El
rojo pasa de 13 conductas a **16**, y las tres nuevas se confirmaron rojas con
esa mitad revertida.

**Consecuencia -- 21 de los 54 sitios declaran un hueco en vez de un numero.**
El concepto que nombran no aparece **ni una vez** en el texto normativo: el
buffer de replay de eventos, el registro de tipos de arrastre,
`recommended_remediation`, la bandera `undoable`, el preflight ARIA, las
utilidades de test harness, el primitivo de reset de un plugin y
`system_map_layers()`. **Ninguno cambio de conducta.** Una cita que declara un
hueco es una afirmacion **cierta** donde un numero muerto era falsa, y vuelve
las ocho capacidades **contables** ---el mismo movimiento que hace 15.12.8 al
declarar lo que `narrate`, `tree` y `context` no pueden ver adentro de un plugin.

**Dos destinos salieron de medir y no de razonar, y los dos estaban propuestos
mal.** `sec 7.4` **no** es 15.3: el manifiesto de plugin del contrato de
extension es otro concepto que el slug de la linea v1.x, y lo que `SPEC.md`
declara es el **atributo** (2.5.1) y el **hallazgo** (10.1). Y el orden de
prioridad de los hint tags **no** es 17: el orden de prioridad que la 17 declara
son los niveles de etiqueta de `narrate()`, que es otra cosa ---asi que esa cita
quedo declarando que el orden es runtime-only.

**Consecuencia -- `SPEC.md` 2.5.1, dos filas corregidas y ninguna conducta
movida.** `data-nac-a11y-hint` dice ahora que esta tabla declara el **atributo**
y que el vocabulario de tags y su orden son runtime-only; `data-nac-plugin-id`
nombra el hallazgo que levanta y apunta a 10.1. Es la misma correccion que hizo
D-37 cuando `data-nac-hint` resulto no haber existido nunca: **se corrige el
documento**, que es la regla 10 aplicada y no una excepcion a ella.

**Lo que esta decision NO cubrio, abierto.** **Declarar** en el texto normativo
alguna de las ocho capacidades runtime-only del balde C. Eso hace **crecer** la
especificacion ---version menor, nueve traducciones detras--- y es una decision
de producto distinta; la lista queda medida en D-23 para cuando el dueno la
quiera. Las dos que un adoptante querria poder exigir son el **buffer de replay**
y el **preflight ARIA**.
