# Discrepancias -- nac-spec (NAC3)

Estación: **N2 -- la lectura del sistema** (Urazuke, entrada de un legado).
Fecha: **2026-10-30**. Autor: Forge (el agente). Dueño: Pablo Kuschnirof.
Mapa recuperado: `docs/SEMANTIC_TREE.md` · Estado vivo: `docs/STATUS.md` ·
Decisiones del dueño: `docs/DECISIONS.md` · Contrato:
`docs/WORKING_AGREEMENT.md`.

**Qué es este documento.** La lista de todo lo que encontré donde el código, la
configuración, la documentación y lo que el dueño dijo **no coinciden**. Cada
entrada trae la evidencia de las dos puntas y **no está resuelta**: por la regla
10 del contrato, una diferencia entre lo que el código hace y lo que el texto
normativo dice es una **decisión del dueño**, no un bug que el agente arregla en
silencio. Acá no se arregló nada.

**Cómo se traen.** Por decisión del dueño (2026-10-30) las discrepancias se le
traen **en el momento y de a una**, no en lotes. Este documento es el registro
completo para que ninguna se pierda; la conversación va de a una. La línea
*estado* de cada entrada dice cuáles ya se le llevaron y cuáles decidió; las
decididas quedan con su frase textual en `docs/DECISIONS.md`.

**Decididas hasta hoy (2026-10-30):** 2 de 8 -- D-01 y D-02. Las otras seis
siguen esperando su palabra y **ninguna se tocó**.

**Agregadas el 2026-11-28:** tres más, **D-15 a D-17**, las tres del vocabulario
de roles. Aparecieron verificando una medición hecha **fuera** de este
repositorio sobre el corte de vocabulario de la 2.8: ocho números reclamados, se
re-midieron los ocho acá, y **cinco reprodujeron exactos, uno no, y dos
reprodujeron sólo a medias**. Las tres
entradas nuevas son lo que la medición dejó esperando una decisión del dueño, no
lo que no coincidió --- eso está en `docs/STATUS.md` sección 2 con su comando. Y
una cuarta cosa que esa ronda midió salió **verde** y por eso no es una entrada:
el candado del rol desconocido **sí** tiene su prueba en rojo al lado, en cinco
lugares distintos, y están nombrados al final de la sección 3. Las tres nuevas del
2026-11-29 son **D-18 a D-20**, las tres del vocabulario de ATRIBUTOS, que hasta
ese día no tenía ningún registro enfrentado; dos quedaron decididas el mismo día
por **D-37** y la tercera (D-20) el 2026-11-30 por **D-39**. Las nuevas se
registraron también como pendientes (**PND-169**, **PND-170**, **PND-171**) porque
ninguna se tocó.

**Agregadas el 2026-11-30:** dos, las dos salidas de la ronda de D-39 y D-40 ---
**D-23** (los 57 comentarios **vivos** de `js/nac.js` que citan secciones que no
existen, que es una población distinta de la de D-20; quedó ABIERTA como
**PND-181** y la cerró **D-41** el 2026-12-01) y **D-24** (el índice del interior devolvía la etiqueta
maquetada, cerrada el mismo día por **D-40**).

**El total de este documento se mide, no se lleva de memoria, y desde el
2026-11-30 el estado de cada entrada también.** Hoy:
`grep -c '^### D-' docs/DISCREPANCIES.md` -> **24 entradas**,
`grep -c '^**Estado:** CERRADA' docs/DISCREPANCIES.md` -> **22 cerradas** y
`grep -c '^**Estado:** ABIERTA' docs/DISCREPANCIES.md` -> **2 abiertas**.
Los tres números están enfrentados contra el archivo por
`scripts/check-prose-numbers.mjs`, que además **refusa** una entrada cuya línea
de estado no arranque con una de las dos palabras --- así que una entrada nueva
sin estado legible no puede entrar, que es lo que hacía incontable este
documento. Lo que PND-183 había medido el 2026-11-30 se corrige acá en una
punta: la línea estaba en cuatro formas, pero **no faltaba en ocho entradas**
---las veinticuatro la llevaban--- sino que ocho la escribían con el marcador
adentro de la negrita (`**Estado: CERRADA ...**`), que es lo que un `grep` por
`^**Estado:**` no ve. El efecto medido era el mismo y la causa era otra.

**Agregada el 2026-11-27:** una más, **D-14** --- las dos puertas de una colección
virtualizada ---, y queda CERRADA el mismo día por la decisión **D-30** del dueño.
Vivía sólo en el registro de pendientes (`PND-136`) desde el 2026-11-26, que es
el defecto que este documento existe para no tener: el propio item decía *"va a
docs/DISCREPANCIES.md"* y nadie la escribió acá. Total hoy: **14 entradas, 8
decididas**.

**Agregadas el 2026-11-11:** cinco más, **D-09 a D-13**, todas del contrato de
extensión de la sección 15 (el camino por el que una superficie nueva vive en
otro repositorio). Aparecieron midiendo los enganches que faltan a pedido del
dueño; la medición completa está en
`docs/internal/CANVAS_HOOKS_AUDIT_2026-11-11.md`. Total hoy: **13 entradas, 7
decididas** -- las dos del dueño (D-01, D-02), las tres que cerró su decisión
D-09 (D-10, D-12, D-13) y las dos que cerró la task force bajo la delegación del
2026-11-24: **D-09** (por la decisión D-17) y **D-11** (por la D-16), las dos el
2026-11-25.

**Lo que no está acá.** Los hallazgos donde **una sola punta tiene razón** no
son discrepancias: son hallazgos, y por la regla 9 van al registro de pendientes
con su evidencia. Están listados al final, en la sección 2, con su número.

---

**Agregados el 2026-11-15:** tres hallazgos mas, **H-9 a H-11**, los tres del
CLI y su lint estatico. Aparecieron preparando el manual de tareas sobre el
paquete puro (`docs/internal/MANUAL_TAREAS_PAQUETE_NAC3.html`) y los tres se
midieron **ejecutando** el CLI contra fixtures armados a proposito, no leyendo.
**Ninguno se arreglo**: las fuentes del paquete de tareas son identicas a las
del arbol salvo cinco lineas de comentario donde el nombre propio quedo
sustituido, y eso es de la preparacion del zip, no de estos hallazgos.

## 1. Discrepancias (deciden el dueño)

### D-01 -- `PROJECT.md`: el método espera un mapa, el repositorio tiene un manual de normas

| Punta | Qué dice | Evidencia |
|---|---|---|
| El método | `PROJECT.md` es el mapa recuperado del sistema (dominios, actores, procesos, entidades, pantallas, integraciones, trabajos programados), de 300 líneas como máximo, y la puerta de entrada de cada sesión | consigna del peldaño N2 |
| El repositorio | `PROJECT.md` es un documento de orientación y **normas de programación**: topología de repositorios, proceso de RFC, doctrina de pruebas, estilo de código, ciclo de trabajo. 361 líneas. Última revisión declarada: **2026-05-25** | `PROJECT.md` leído entero hoy |

Además, medido hoy, el documento arrastra cosas que ya no son ciertas: dice que
la integración continua es un objetivo *"when GitHub Actions is wired"* y hoy
está cableada y es la única puerta a producción; conserva pasos de espejado a un
repositorio que **es** este; declara la última versión publicada como
`2.5.0-alpha.5` cuando hoy es `2.5.2`; y cita cinco documentos que no existen
(ver D-08).

**Qué hay que decidir.** Tres opciones:

1. `PROJECT.md` **se convierte** en el mapa que pide el método, y las normas se
   mudan a un documento propio.
2. `PROJECT.md` **queda** como el manual de normas, el mapa vive en
   `docs/SEMANTIC_TREE.md` (donde ya está) y la puerta de entrada de cada sesión
   sigue siendo `CLAUDE.md` (donde ya está), que remite a los dos.
3. Se corrige únicamente lo que quedó viejo adentro de `PROJECT.md`, sin cambiar
   su rol.

**Mi recomendación: la 2, más la 3 como pendiente aparte.** Reescribir
`PROJECT.md` sería exactamente lo que la regla 7 prohíbe —reemplazar un
documento que existe y que alguien puede estar leyendo— y el mapa ya está
escrito al lado sin destruir nada. Lo que sí hay que hacer es corregir lo viejo,
porque un documento que dice "la cadena todavía no existe" en un proyecto donde
la cadena es la única puerta a producción desinforma a quien lo lee primero.

**Estado:** CERRADA por la decisión del dueño del 2026-10-30, textual: *"Se queda como
está"* -- la opción 2. `PROJECT.md` sigue siendo el manual de normas; el mapa es
`docs/SEMANTIC_TREE.md` y la puerta de entrada de cada sesión es `CLAUDE.md`.
Escrita en `docs/DECISIONS.md` y como **regla confirmada** al lado del nodo
(`docs/SEMANTIC_TREE.md` sección 0, `CLAUDE.md` sección 4). **La parte 3 quedó
abierta ese día y se cerró el 2026-11-27:** el contenido viejo de `PROJECT.md`
(la cadena declarada como objetivo futuro, el espejo de changelog en una ruta
borrada en mayo, la versión `2.5.0-alpha.5` y dos documentos declarados
obligatorios que nunca existieron) se corrigió bajo la delegación del dueño de
ese día, con **PND-072** y con D-08 -- cuatro afirmaciones y la fecha de
revisión, nada más: ni una sección reordenada, agregada ni quitada (regla 7).
Cada corrección dice en su propia línea que es una corrección y de qué fecha,
porque una tabla que se arregla en silencio vuelve a envejecer sin que nadie se
entere.

---

### D-02 -- El sitio solo existe correctamente bajo `/nac-spec/`

**Corrección de una medición propia (2026-10-30, misma fecha).** La primera
versión de esta entrada decía "260 páginas" sin distinguir de dónde salía cada
una, y al re-medirla para traerla al dueño el número no se reprodujo. Se retira
y se reemplaza por la medición de abajo, que además cambia la forma del problema:
**no son las páginas, es un generador** (regla propia: una medición que no se
reproduce se retira, no se redondea).

| Punta | Qué dice | Evidencia |
|---|---|---|
| El código, lo generado | **273 páginas** cargan el runtime por **ruta absoluta** (`/nac-spec/js/nac.js?v=...` y `/nac-spec/js/nac-v2-extensions.js?v=...`): 235 bajo `i18n/`, 21 bajo `docs/`, 11 bajo `guides/` y 6 en la raíz | `grep -rl "/nac-spec/js/" --include="*.html" --include="*.php"`, 2026-10-30 |
| El código, lo escrito a mano | las **14 páginas de entrada** -- `index.html` y los 13 `example-*.php` -- lo cargan por **ruta relativa**, así que esas sí funcionan en cualquier raíz | `grep -rlE "src=[\"'](\.\./)*js/nac(-v2-extensions)?\.js"`, 2026-10-30 |
| El productor | la ruta absoluta la emite **un solo lugar**: `scripts/build-spec-html.mjs`, líneas 344-345. Las 273 páginas son su salida, no 273 decisiones | leído hoy |
| El sitio | "All of them open in your browser" (sección de demos de la portada) | `index.html` |
| El recibo de N0 | servido desde la raíz en una máquina local, esos documentos cargan **sin runtime** (404 en los dos scripts) | `docs/EVIDENCE_N0.md`, 2026-10-24 |

El defecto equivalente del lado de las hojas de estilo **ya se cerró** con un
candado (`check-stylesheet-links.mjs`, a raíz de PND-053: una hoja inexistente
pedida por 262 páginas durante cuatro meses). Lo que queda abierto es la parte
del runtime, y ningún candado la cubre.

**Por qué la ruta absoluta está ahí, y no es un descuido.** Las páginas generadas
viven a profundidades distintas (`i18n/ja/docs/x.html`, `guides/y.html`, `z.html`).
Una ruta relativa correcta no es un literal: es un prefijo que depende de la
profundidad de cada archivo. La absoluta es la forma de no calcular eso, al
precio de clavar el sistema a `/nac-spec/`.

**Qué hay que decidir.** O el comportamiento actual **es** la especificación
—este sistema se sirve bajo `/nac-spec/` y no se soporta en otra raíz, lo cual
se escribe y se termina la discusión— o el generador pasa a emitir un prefijo
según la profundidad y el árbol se puede servir desde cualquier lado.

**Mi recomendación: declarar que el comportamiento actual es la especificación,
y agregar el candado que lo verifique.** Nadie pidió servir esto desde otra raíz,
y el cambio no es gratis: toca el generador y **regenera 273 páginas publicadas**
en nueve idiomas, que es superficie publicada moviéndose por un beneficio sin
adoptante. Lo que sí hace falta es que esté escrito y verificado, porque hoy se
descubre levantando el árbol en otra raíz y viendo dos 404.

**Estado:** CERRADA por la decisión del dueño del 2026-10-30, opción A, textual en
`docs/DECISIONS.md` D-02: *"se escribe que este sistema se sirve bajo /nac-spec/
y no en otra raíz, y se le pone un candado que lo verifique"*. El comportamiento
actual **es** la especificación; el candado es `scripts/check-mount-path.mjs`
con su rojo `scripts/test-mount-path.mjs` (21 casos), los dos en
`npm run check:release` y en la cadena de despliegue. **Cero páginas movidas y
el generador sin tocar.**

**Una punta de esta entrada se retira.** Al implementar la decisión, *"el sitio
promete"* no se sostuvo: "All of them open in your browser" titula la sección de
**demos** de la portada, cuyas tarjetas enlazan los `example-*.php` -- las
páginas de ruta relativa, que sí abren en cualquier raíz. La promesa nunca cubrió
las 273 generadas. La discrepancia real era más chica: el requisito de montaje no
estaba escrito ni verificado. Lo que **no** cerró la decisión quedó registrado y
sin tocar: **PND-074** (tres referencias raíz-absolutas que no resuelven) y
**PND-075** (dos páginas que no son producto se publican en cada despliegue).

---

### D-03 -- Cinco etapas de prueba existen y no están en el candado

| Punta | Qué dice | Evidencia |
|---|---|---|
| El código | hay 19 suites en `runtime/test/`; el comando `npm test` corre **14** | medido hoy |
| Las que quedan afuera | `stage1-audio`, `stage3-backend`, `stage4-calls`, `stage6-ack`, `stage6b-longtail` | medido hoy, contra `runtime/package.json` |
| El recibo de N0 | las cinco **pasan** corridas a mano | `docs/EVIDENCE_N0.md`, 2026-10-24 |

Esto ya está declarado como hallazgo F-4 de la elegibilidad y está escrito en la
regla 11 del contrato: "la cadena está verde" no es lo mismo que "todo lo que
hay está probado".

**Qué hay que decidir.** Entran al candado (y entonces una de ellas puede frenar
un despliegue), se borran, o se declaran material de archivo que nadie promete
mantener verde.

**Mi recomendación: entran al candado.** Pasan hoy, así que el costo de
incorporarlas es cero y lo que se gana es que dejen de poder romperse sin que
nadie se entere. Si alguna resulta frágil, esa de por sí es información.

**Estado:** CERRADA el 2026-11-27 **por medición, no por decisión**. La
recomendación ("entran al candado") es lo que ocurrió, y ocurrió sin que esta
entrada se enterara: las cinco etapas están dentro del `test` de
`runtime/package.json`, que la cadena corre entera vía
`npm --prefix runtime test`. Re-medido hoy con `.tmp/verify-d03.mjs`:
**38 archivos de suite en `runtime/test/` y 38 en el comando**, cero huérfanos
en las dos direcciones, y las cinco nombradas aquí ---`stage1-audio`,
`stage3-backend`, `stage4-calls`, `stage6-ack`, `stage6b-longtail`--- las cinco
dentro. No queda nada que decidir: el estado que la discrepancia describía
terminó.

---

### D-04 -- Las nueve traducciones están al 100% en el texto normativo y desparejas en los documentos secundarios

| Punta | Qué dice | Evidencia |
|---|---|---|
| La decisión del dueño (2026-10-27) | las nueve traducciones se completan al **100%** y se regeneran en cada versión | `docs/WORKING_AGREEMENT.md`, tabla de decisiones |
| El texto normativo | **cumple**: 283 de 283 unidades y 83 de 83 secciones en los nueve idiomas, sin huérfanos | medido hoy con el medidor del proyecto |
| Las guías | **cumplen**: 22 archivos en cada uno de los nueve | medido hoy |
| Los documentos secundarios (`i18n/<idioma>/docs/`) | **no**: español 30 archivos, francés y portugués 29, alemán / italiano / japonés / chino 20, hindi 6 y **árabe 0** | medido hoy |

La decisión del dueño se tomó hablando del texto normativo. Nada dice qué pasa
con los documentos secundarios, y ningún candado los mira.

**Qué hay que decidir.** La regla del 100% se extiende a `docs/`, o se congela
lo que hay declarándolo, o se retiran las copias parciales.

**Mi recomendación: declarar el alcance de la regla —texto normativo y guías— y
congelar `docs/` como está, con un candado que impida que la portada ofrezca un
idioma para un documento que en ese idioma no existe.** Traducir 30 documentos
secundarios a nueve idiomas es un costo grande para material que no es
normativo; lo que no se puede dejar así es ofrecer un idioma y entregar otra
cosa.

**Estado:** CERRADA el 2026-11-27 bajo la delegación del dueño del 2026-11-26,
con la recomendación escrita arriba ---**declarar el alcance de la regla del 100%
y congelar `docs/` como está**--- y con una medición que cambió la segunda mitad
de esa recomendación: **el candado que pedía ya existe y ya está en la cadena.**

Lo que se midió hoy, y es lo único que decidía si esto era un problema o una
asimetría sin consecuencia:

* **Dónde podía doler.** De las diez familias de documento que **D-24** dejó
  públicas, por los nueve idiomas, hay 90 casillas: **59 existen y 31 no**
  (árabe falta en las diez, hindi en seis, y `RFC_V24-04` y `TRANSLATION_PASS`
  no tienen ninguna traducción). Eso confirma la desparejez, y no la convierte
  en promesa incumplida por sí solo.
* **Qué OFRECE el sitio.** Las nueve banderas de la portada apuntan **solo** a
  `i18n/<loc>/SPEC.html` ---el texto normativo, que sí está al 100% en los
  nueve--- y no hay portada localizada ni selector de idioma en las páginas de
  documento: `docs/ACCESSIBILITY.html` no lleva `hreflang` ni un solo enlace a
  `i18n/`. O sea que **nadie ofrece un documento en un idioma en el que no
  existe**.
* **Y lo que lo mantiene así no es la suerte.** `scripts/check-tree-links.mjs`
  rechaza un árbol cuyas páginas nombren un archivo que el árbol no tiene, está
  **dentro de `check:release`** y hoy pasa en verde. Ese es exactamente el
  candado que esta recomendación pedía escribir, y ya estaba escrito para otro
  motivo (dos defectos de la misma forma medidos el 2026-11-07, uno de ellos
  **las nueve páginas traducidas nombrando un directorio que no se localiza**).

**La decisión, entonces:** la regla del 100% cubre **el texto normativo y las
guías**, y los documentos secundarios de `i18n/<loc>/docs/` quedan **congelados
como están**. Traducir treinta documentos no normativos a nueve idiomas es un
costo grande para material que ninguna página ofrece, y lo que no se podía
dejar pasar ---ofrecer un idioma y entregar otra cosa--- ya lo niega un candado
de la cadena. Queda escrito en `CLAUDE.md` sección 1, al lado del nodo (regla 4).

---

### D-05 -- Un demo publicado viola el contrato que demuestra

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | los roles válidos son **20**, y `textbox` no es uno de ellos (el rol de un campo es `field`) | `SPEC.md` sección 1, y el catálogo publicado `api/latest/contract.json` |
| El runtime | `STRICT_VALIDATION` viene en **true** desde la versión 2.5: un rol desconocido hace que `register` **tire** `manifest_role_unknown` | `js/nac.js`, leído hoy |
| El demo | `example-v20-page-b.php` registra tres elementos con `role: 'textbox'` | leído hoy, líneas 161-166 |

Consecuencia: esa página publicada rompe al cargar. Ya estaba en el relevamiento
de N0 como hallazgo 2, medido en un navegador el 2026-10-24.

**Qué hay que decidir.** Acá el texto normativo gana sin discusión —`textbox` no
existe en el contrato—, así que lo único que decide el dueño es **si se toca una
página publicada y cuándo**: se corrige el rol, se retira el demo, o se deja
roto a propósito y se documenta.

**Mi recomendación: corregir el rol.** Son tres líneas, el cambio no toca
ninguna otra página, y lo que está en juego es la credibilidad del argumento
central del proyecto: un sistema que promete no fallar en silencio tiene una
página de ejemplo que falla al cargar.

**Estado:** CERRADA el 2026-11-27 **por medición, no por decisión**. La página
ya no rompe al cargar, y no porque se la haya tocado: la decisión **D-28**
(2026-11-25) declaró `textbox` como uno de los **siete alias** de `SPEC.md`
1.5 ---la ortografía de ARIA para lo que NAC3 llama `field`---, y el runtime
resuelve el alias ANTES de la validación estricta. Verificado reproduciendo el
manifiesto de la página letra por letra sobre el runtime 2.8.0 en el arnés sin
navegador: `register()` devuelve `true` y no tira `manifest_role_unknown`. Lo
que queda del hallazgo es un **aviso** del lint estático
(`dom_role_legacy_spelling`) sobre los tres `data-nac-role="textbox"` del
marcado, que es exactamente lo que 1.5 diseñó: la ortografía vieja sigue
funcionando y el lint dice a cuál migrar. Un arreglo "de paso" de esas tres
líneas ya no corrige un defecto; cambia una página publicada para silenciar un
aviso, que es otra decisión y no esta.

---

### D-06 -- La especificación exige diez idiomas por etiqueta; 46 de 80 etiquetas de los demos traen dos

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | cada `label_i18n` **DEBE** cubrir los diez idiomas de NAC3 | `SPEC.md` 4.3 |
| El mismo texto, más abajo | `i18n_strict: 'permissive'` permite cobertura parcial durante una migración, y "los manifiestos de producción **deberían** traer los diez" | `SPEC.md` 4.3 |
| Los demos de referencia | 80 bloques `label_i18n` en total: **34 traen los diez** y **46 traen exactamente dos** (español e inglés). La distribución es limpia: no hay intermedios | medido hoy con un medidor de descarte |

Por archivo: `js/example.js` 18 de 44 con diez; `example-v20-full.php` 7 de 8;
`example-v23-shadow-open.php` 4 de 4; `example-v20-cross-page.js` 3 de 3;
`example-v23-shadow-closed.php` 2 de 2; y con **cero** de los diez:
`example-v20-page-a.php` (6), `example-v20-page-b.php` (11) y
`example-v20-primitives-showcase.php` (2).

**Qué hay que decidir.** ¿El "DEBE" de los diez idiomas aplica a los demos que
el proyecto publica como referencia, o los demos son material de demostración
donde dos idiomas alcanzan? Si aplica, faltan 46 etiquetas por completar y
corresponde un candado.

**Mi recomendación: aplica.** Son la referencia que un adoptante copia: si la
referencia trae dos idiomas, el adoptante trae dos. Pero no lo haría ahora: es
trabajo de traducción sobre páginas publicadas, y conviene que entre como un
bloque propio con su candado, no "de paso" (regla 3).

**Estado:** ABIERTA --- no traída todavía.

---

### D-07 -- La doctrina de tres capas de prueba está escrita y la cadena no la ejecuta

| Punta | Qué dice | Evidencia |
|---|---|---|
| `PROJECT.md` 3.1 | "100% tests" son **tres capas** obligatorias en cada versión alpha o posterior: unitaria, visual con Playwright y capturas, y conducida por un agente Pilot real. Ninguna es opcional | `PROJECT.md`, leído hoy |
| El mismo documento | nombra el ejecutor `scripts/run-all-demos.mjs` | ídem |
| El código | **ese ejecutor no existe.** Sí existen 16 ejecutores por función (8 de demo y 8 de pilot) bajo `scripts/`, y evidencia guardada para 8 bloques bajo `evidence/` | medido hoy |
| La cadena | no llama a **ninguno** de los 16 | `.github/workflows/deploy.yml`, leído hoy |

Es decir: las tres capas existieron como trabajo hecho y quedaron como evidencia
fechada, pero nada las vuelve a correr. La capa 1 sí está en el candado (14
suites, 386 verificaciones en verde hoy).

**Qué hay que decidir.** La doctrina se cumple y la cadena pasa a ejecutar las
capas 2 y 3, o la doctrina se corrige para decir lo que de verdad se exige en
cada versión (capa 1 en cada cambio; capas 2 y 3 como evidencia fechada por
bloque).

**Mi recomendación: corregir la doctrina, y agregar un ejecutor que enumere las
capas 2 y 3 fuera de la cadena.** La capa 3 necesita un agente real y plata por
corrida: ponerla en cada push no es sostenible, y una regla que no se cumple es
peor que una regla más chica que sí. Lo que no puede quedar es la frase
"ninguna es opcional" al lado de una cadena que no corre dos de las tres.

**Estado:** CERRADA el 2026-11-27 bajo la delegación del dueño del 2026-11-26
("toma tú las decisiones que consideres más apropiadas en cada caso"), con la
recomendación escrita arriba y una corrección que la medición de hoy impuso:
la punta que decía "la cadena no llama a **ninguno** de los 16" **ya era falsa**
---la cadena corre hoy dos ejecutores de demo como pasos propios
(`run-demo-v26-leaflet-plugin`, `run-demo-v28-register-role`) más cinco
comprobaciones de navegador. Lo hecho: (a) `PROJECT.md` 3.1 deja de decir
"ninguna es opcional" y escribe el reparto medido ---capa 1 en cada push (38
suites), capa 2 con un ejecutor por demo (13, de los cuales los que cuidan una
superficie publicada están en la cadena), capa 3 con agente real y gasto por
corrida, o sea evidencia fechada por bloque y no compuerta de push---; (b) el
ejecutor que esta sección nombraba desde mayo y no existía, `scripts/run-all-demos.mjs`,
existe: enumera lo que hay en disco, corre las tres capas por familia y dice de
cada ejecutor si la cadena ya lo corre; (c) de paso quedó corregida una
afirmación falsa que nadie había nombrado ---el documento prometía que el
ejecutor falla "si alguna captura se desvía más allá de la tolerancia", y
**ningún** ejecutor compara capturas contra una base: se capturan como
evidencia. Lo que hace fallar a un ejecutor es una aserción, nunca un píxel.

---

### D-08 -- Cinco documentos citados como obligatorios no existen

| Punta | Qué dice | Evidencia |
|---|---|---|
| `PROJECT.md` 2.4 | lista los documentos que **deben** actualizarse en cada transición de RFC, e incluye `docs/USER_MANUAL.md`, `docs/TECHNICAL_DESIGN.md` y el espejo `packages/nac/CHANGELOG.md`. Dice: "si un documento de esta lista todavía no existe, créalo en el mismo commit" | `PROJECT.md` |
| El relevamiento de N0 | cita como documentación del adoptante `docs/REACT_GUIDE.md`, `docs/ANGULAR_GUIDE.md` y `docs/ADOPTION_GUIDE.md` | `docs/INITIAL_SURVEY.md` v1 |
| El código | **ninguno de los seis existe.** Las guías reales son `guides/REACT.md` y `guides/ANGULAR.md`; el changelog vive solo en `runtime/CHANGELOG.md` | verificado hoy, uno por uno |

**Qué hay que decidir.** Se crean los que faltan (el manual de usuario y el de
diseño técnico son dos de los artefactos que el método pide más adelante, en el
peldaño 20), o se corrige la lista para que nombre lo que existe.

**Mi recomendación: corregir las referencias ahora y crear los manuales cuando
el método los pida.** Una lista que nombra documentos inexistentes se vuelve
ruido y se deja de leer entera, que es lo que le pasó a esta.

**Estado:** CERRADA el 2026-11-27 bajo la delegación del dueño de ese día
("avanza con todas las tareas que puedas autónomamente hacer decidiendo todo sin
mi palabra"), **por la recomendación escrita arriba**: se corrigieron las
referencias y los manuales se crearán cuando el método los pida.

Re-medido antes de editar, y la medición cambió el tamaño del hallazgo: de los
seis documentos que esta entrada nombraba, `PROJECT.md` hoy cita **tres**
(`docs/USER_MANUAL.md`, `docs/TECHNICAL_DESIGN.md` y el espejo
`packages/nac/CHANGELOG.md`) -- los nombres `docs/REACT_GUIDE.md` y
`docs/ANGULAR_GUIDE.md` ya no están en el archivo, y `docs/ADOPTION_GUIDE.md`
tampoco. Y los otros **diecisiete** documentos que esa misma tabla nombra sí
existen, uno por uno. Así que la lista no era ruido entero: eran tres filas.

Qué quedó escrito en su lugar: el changelog es `runtime/CHANGELOG.md` y nada más
(el espejo vive en una ruta que el propio `PROJECT.md` sección 1 dice que se
borró en mayo); el manual de usuario son los documentos que un lector tiene hoy
(`docs/NAC_TEST_MANUAL.md` y `docs/MANUAL_NAC3_FEATURES.html`); el diseño
técnico son `SPEC.md` y `docs/SEMANTIC_TREE.md`. Cada corrección dice en la
propia fila que es una corrección y de qué fecha, porque una tabla que se
arregla en silencio vuelve a envejecer sin que nadie se entere. Entregado con
PND-072.

---

### D-09 -- La sección 15.7 cita `NAC.set_source(...)` y ese mecanismo no existe

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | 15.7: la procedencia de una acción de plugin trae `source: 'agent'` por omisión, y *"los anfitriones que envuelven el runtime en una UI de usuario **PUEDEN** sobreescribirlo por el mecanismo existente `NAC.set_source(...)` (sec 7)"* | `SPEC.md` línea 1600 |
| El código | `NAC.set_source` **no existe**: cero ocurrencias en `js/` y en `runtime/`, salvo esa misma línea del SPEC (y su copia en `runtime/SPEC.md`). `_v25_emitProvenance` escribe `source: 'agent'` y `trusted: false` **fijos**, sin forma de sobreescribirlos | `js/nac.js`, leído el 2026-11-11 |

**Consecuencia medible:** toda llamada de plugin queda sellada como de agente y
no confiable. Un registro de auditoría no puede distinguir a una persona
tocando la barra de un lienzo (a través del plugin) de un agente haciendo lo
mismo.

**Qué hay que decidir.** Se implementa `set_source` (y entonces el texto queda
cumplido), o se corrige 15.7 para que no prometa un mecanismo que no existe.

**Mi recomendación del 2026-11-11 era corregir el texto ahora y registrar el
mecanismo como pendiente** -- implementar una API nueva sin adoptante que la
pida es construir de más; prometerla por escrito ya es deuda.

**Estado:** CERRADA el 2026-11-25 por la decisión **D-17**, bajo la delegación del
dueño del 2026-11-24 (`docs/DECISIONS.md` D-14), y **al revés de esa
recomendación**: se implementó `NAC.set_source(...)`. La razón del cambio de
criterio, que es el dato útil: la recomendación trataba la promesa como deuda de
texto, y medida de nuevo es una promesa que un adoptante **ya pudo leer durante
dos releases**. Borrarla le quita algo que creía tener; construirla no le quita
nada a nadie, y el default no se movió. Es una atestación del anfitrión, no una
medición -- el modelo de amenaza de 7.3 ya concede que un agente con acceso de
usuario puede llamarla --, así que cada cambio de la declaración emite
`nac:source_changed` y queda en el registro. Recibos:
`runtime/test/dispatch-source.mjs`, 27 verificaciones y 6 mutantes en rojo.
Entregada en 2.7.0.

---

### D-10 -- El modo `read` de `sdk-call` está implementado y no está declarado

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | 15.4: `sdk-call` tiene `mode` con dos valores -- `assign` (asignar el path al valor de los argumentos) e `invoke` (llamarlo como función) | `SPEC.md` tabla de 15.4 |
| El código | El repartidor implementa **tres** modos: `assign`, `invoke` y `read`, que devuelve el valor del path sin llamarlo. Y el propio `read()` del runtime trae un comentario que lo nombra: *"para sdk-call con mode:read, el valor crudo es el valor del path"* | `js/nac.js`, leído el 2026-11-11 |

**Por qué importa:** `read` es justamente el modo que hace falta para leer el
estado de una librería desde un plugin -- el centro de un mapa, la posición de
un video, la página de un PDF. Está en el código, funciona, y un adoptante que
lea el texto normativo no sabe que existe.

**Qué hay que decidir.** Se declara el tercer modo en 15.4 (el código ya lo
hace; sería el texto alcanzando al código, regla 10), o se quita del runtime
-- que rompería a cualquiera que ya lo use.

**Mi recomendación: declararlo.** Es comportamiento publicado desde la 2.5 y la
regla 10 dice que el comportamiento actual es la especificación.

**Estado:** CERRADA el 2026-11-11 por la decisión **D-09** del dueño
(*"Hazlo todo sin frenar..."*, `docs/DECISIONS.md`). No se decidió por separado:
E-4 obligaba a reescribir la fila de `sdk-call` de la tabla 15.4, y la fila
reescrita **declara los tres modos**, `read` incluido. El texto alcanzó al
código, que es lo que esta entrada recomendaba. Publicada en 2.6.0.

---

### D-11 -- El tiempo de espera de una lectura de estado: el texto dice 1000 ms, el código usa 5000

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | 15.9, código `timeout`: *"un backend no respondió dentro de su `timeout_ms` declarado (por omisión **5000 para verbos, 1000 para lecturas de estado**)"* | `SPEC.md` sección 15.9 |
| El código | El único backend con tiempo de espera es `script-bridge`, y usa `binding.timeout_ms || 5000` **sin distinguir** si lo llamó un verbo o una lectura de estado. Los otros tres backends de estado no tienen tiempo de espera declarado | `js/nac.js`, leído el 2026-11-11 |

**Consecuencia medible:** una lectura de estado que no contesta cuelga cinco
segundos y no uno. Con `expect()` reintentando, eso multiplica la espera de una
confirmación.

**Qué hay que decidir.** El código honra los 1000 ms de las lecturas, o el
texto pasa a declarar 5000 para las dos cosas.

**Estado:** CERRADA el 2026-11-25 por la decisión **D-16**, bajo la delegación del
dueño del 2026-11-24 (`docs/DECISIONS.md` D-14): **gana el código**, el texto de
15.9 pasa a declarar 5000 para las dos cosas y nombra el `timeout_ms` por
binding como la forma de pedir menos. Lo que decidió la dirección: bajar el
default de una lectura a 1000 haría que un backend que contesta en 1.4 s empiece
a dar timeout **sólo por actualizar**, sin que cambie nada en el código del
adoptante -- daño silencioso. Al revés sólo cuesta latencia. Recibo:
`runtime/test/frozen-promises.mjs` sección 4, donde el plazo que el runtime
**arma** se captura con un espía sobre `setTimeout`, así que los 5000 de las dos
rutas están medidos y no leídos de un comentario; con su mutante en rojo.
Entregada en 2.7.0.

---

### D-12 -- La lista de códigos de error es cerrada en el texto y abierta en el código

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | 15.9 presenta **diez** códigos y dice *"`NAC.call` / `read` / `subscribe` rechazan con un `NacError` cuyo `code` **es uno de** los siguientes"* | `SPEC.md` sección 15.9 |
| El código | `call` levanta a `NacError` **cualquier** código que el backend ponga en `err._code`, sin validarlo contra la lista | `js/nac.js`, leído el 2026-11-11 |

**Por qué importa, y no es un detalle:** esa vía no declarada es hoy el **único**
mecanismo por el que un plugin puede distinguir *"esa fila no está montada"* de
*"esa fila no existe"* -- que es literalmente lo que exige la aceptación de
PND-099 (grillas virtualizadas). Funciona por accidente de implementación, no
por contrato: un adoptante no sabe que existe y un runtime futuro que respete la
lista cerrada lo puede clavar sin romper nada escrito.

**Qué hay que decidir.** Se declara el espacio de códigos de plugin (con su
prefijo, para que no colisione con los diez), o el runtime clava la lista y los
plugins pierden el error de dominio.

**Mi recomendación: declararlo con prefijo.** Es barato y desbloquea la
superficie más común de las siete.

**Estado:** CERRADA el 2026-11-11 por la decisión **D-09** del dueño. Se
declaró con prefijo, que es lo que esta entrada recomendaba: 15.9 publica el
espacio reservado `plugin.`, el runtime levanta esos códigos tal cual y
**rechaza** como `invalid` cualquier otro, preservando el refusado en
`err.offending_code`. Publicada en 2.6.0 (RFC V26-01, enganche E-6).

---

### D-13 -- La motivación de 15.1 nombra un caso que el backend implementado no alcanza

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | 15.1, entre los cuatro casos que la sección existe para resolver: *"invocar `excalidrawAPI.setElements(...)` sobre una referencia de React"* | `SPEC.md` sección 15.1 |
| El código | `sdk-call` resuelve su `path` **contra el objeto global** (`window`) y nada más, y en modo `invoke` pasa **exactamente un argumento**. Una referencia de React no vive en `window`, así que ese caso no se puede expresar sin que el adoptante publique a mano una función de pegamento global | `js/nac.js`, leído el 2026-11-11 |

Es la más débil de las cinco: es prosa de motivación contra implementación, no
una cláusula normativa incumplida. Se registra igual para que no se pierda,
porque es el mismo hueco que encarece cuatro de las siete superficies nuevas
(ver E-4 en `docs/internal/CANVAS_HOOKS_AUDIT_2026-11-11.md`).

**Qué hay que decidir.** Se agrega una vía para alcanzar un handle que no está
en `window` (y mapeo de argumentos posicionales), o se corrige la motivación
para que no nombre un caso que el backend no cubre.

**Estado:** CERRADA el 2026-11-11 por la decisión **D-09** del dueño. Se agregó
la vía: `NAC.registerApiHandle(name, obj)` publica el objeto -- una referencia de
React, el handle de un visor, una instancia de mapa -- y el binding lo nombra con
`handle`; `args_order` agrega el orden posicional. El caso que 15.1 nombraba
desde la 2.5 ahora se puede expresar, y el demo de Leaflet lo ejercita contra un
objeto que nunca aterriza en `window`. Publicada en 2.6.0 (enganche E-4).

---

### D-14 -- `declareVirtual` (2.0) y la puerta de la 15.12.1 (2.7) resuelven la misma superficie

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | 15.12.1 (2.7.0, decisión **D-25**) manda la colección virtualizada al contrato de extensión de la sección 15, y su regla 3 es explícita: alcanzar una fila que el DATO tiene y el DOM no es una llamada de plugin, y el plugin **DEBE** distinguir las dos fallas con dos códigos propios --- `plugin.row_not_materialized` (existe, no está montada, reintentable) y `plugin.row_not_found` (no existe, reintentar nunca va a funcionar). Textual: *"un código para las dos es el defecto que esta regla prohíbe"* | `SPEC.md` 15.12.1 |
| El código | `declareVirtual(spec)` (línea 1197) y `_resolveVirtual(slug)` (línea 1213), de la **2.0**, resuelven la misma superficie por la puerta del DOM: un patrón de slug con `{i}`, un conteo y un resolvedor. Y `_resolveVirtual` devuelve `null` en los dos casos --- cuando ningún patrón coincide **y** cuando el índice está fuera de rango (líneas 1223 y 1236) | `js/nac-v2-extensions.js`, leído el 2026-11-26 |

Apareció midiendo eProduction, donde jqWidgets jqxGrid cubre toda la superficie
de listados. **No es un bug que se arregla** (regla 10): la 15.12.1 legisla sobre
un *plugin* de la sección 15, y `declareVirtual` no es un plugin --- es el
primitivo brownfield de la 2.0 que la 15.12.1 nunca revisó. Las dos puntas son
coherentes consigo mismas. Lo que faltaba era la decisión de **cuál es la
puerta**, porque un adoptante con una grilla se encontraba con dos mecanismos y
el texto normativo nombraba uno solo.

**Qué hay que decidir.** (a) `declareVirtual` queda como la puerta DOM declarada
y se le pide la distinción de dos códigos --- cambia el contorno de una función
publicada desde la 2.0; (b) se declara el camino anterior hacia el plugin de la
15.12.1, sin borrarlo (promesa 7 de la sección 12); (c) quedan los dos, cada uno
con su alcance escrito.

**Estado:** CERRADA el 2026-11-27 por la decisión **D-30** del dueño, que eligió
**(b)**: se bendice la puerta de la 2.7. `SPEC.md` 15.12.1 nombra
`declareVirtual` como el camino anterior que sigue funcionando y dice qué le
falta; las nueve traducciones quedaron al 100%. Mi recomendación había sido (c)
y el dueño eligió (b) --- queda escrito porque la diferencia importa: con un solo
código para dos fallas los dos mecanismos no son equivalentes, y (c) habría
dejado eso como una cuestión de gusto.

---

### D-15 -- El texto declara 70 roles y sólo 24 tienen evento de finalización; cinco de los 46 restantes se clickean en cualquier aplicación real

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | `SPEC.md` 1.1 declara **20** roles núcleo y 1.2 declara **50** de superficie --- **70 distintos**, sin solapamiento ni repetidos. La 6.4 nombra los eventos y dice, en prosa y con el número escrito en palabras, que **46** de esos roles no tienen evento de finalización. Ninguna de las dos secciones dice que esos 46 no se puedan clickear | medido el 2026-11-28 acotando la extracción a los encabezados de 1.1 y 1.2 (un regex de filas sobre todo `SPEC.md` da **101** e incluye `postmessage`, `replace`, `save`, `text`, `present`: no son roles) |
| El código | `_CLICK_EVENT_FAMILY` (`js/nac.js` 3749-3813) tiene **24** claves, idénticas en contenido **y en orden** a `click_observable_roles` de `runtime/dist/cli-levels.json`. Un rol fuera de esas 24 cae en `js/nac.js:4026` al respaldo `_CLICK_EVENT_FAMILY['action']`, espera `nac:action:succeeded` durante `config.default_timeout_ms` = **5000 ms**, no lo oye, y reporta que el widget no confirmó | `node scripts/check-role-registries.mjs` -> *"the click maps partition the canonical roles exactly / 24 with a completion event + 46 declared without one = 70"*, gate PASSED |

**Las dos puntas son coherentes consigo mismas, y eso es lo que la hace una
discrepancia y no un bug.** La partición 24/46 está **declarada**, enfrentada en
nueve registros y con su rojo (`scripts/test-role-registries.mjs`, 30 pasadas, 29
divergencias plantadas): el proyecto decidió a propósito que un candado que
gritara "70 contra 24" habría gritado sobre el estado bueno. Para los cuarenta
roles de documento y de contenedor ---`paragraph`, `heading`, `region`,
`skeleton`--- no tener evento de finalización es correcto: nadie los clickea.

**Lo que no cierra son cinco.** `row` (38 apariciones), `list-item` (9973),
`menu` (21), `chart-point` (44) y `timeline-item` (38) se clickean en cualquier
aplicación real, y hoy un agente que los clickea paga los cinco segundos del
respaldo y recibe una acusación contra la página. Ese es **exactamente** el modo
de falla que D-28 describe como ya pagado dos veces (`field` en la 1.6.4,
`sort-control` en la 1.6.6) y las dos veces arreglado de a un rol en vez de por
clase. `draggable` (188) y `drop-target` (123) quedan afuera a propósito: son
arrastre, no click, y se verificó que tampoco tienen familia.

**Qué hay que decidir.** Cuáles de los 46 reciben familia de evento, y con cuál
evento. Es del dueño por la regla 10, y D-27 lo habilita porque es **aditivo**.
Hay una condición que no es opcional: antes de declarar un evento hay que
verificar que el runtime lo **emita**, porque un evento declarado y no emitido es
la segunda dirección que `check-event-vocabulary.mjs` rechaza.

**Estado:** CERRADA el 2026-11-28 por la decisión **D-36** del dueño, delegada
(*"Ahora arregla todos los pending"*). La pregunta que la discrepancia hacía era
*cuáles de los 46 reciben familia y con qué evento*, y la medición contestó algo
que la pregunta no anticipaba: para cuatro de los cinco roles nombrados **el
runtime no emite nada** --- no hay evento para la selección de una fila, de un
item de lista, de un item de menú ni de un punto de gráfico. Así que no se
declaró ninguno en el texto (un evento que el documento nombra y ningún runtime
emite es lo que `check-event-vocabulary.mjs` refusa en su segunda dirección): la
2.10.0 abre la puerta `NAC.declare_completion_event(role, events)` (1.4.1), del
alcance de la página, para que el anfitrión --- que es el que sabe qué dispara su
widget --- lo declare. **Sintetizar un acuse se rechazó explícitamente**: para una
fila convertiría el acuse en *"el click se entregó"* en vez de *"el widget
confirmó"*, o sea un falso positivo. El comportamiento por omisión **no se
movió**; lo que cambió es que el mensaje de vencimiento ahora nombra la puerta.
Recibo: `runtime/test/declare-completion-event.mjs`, 70 chequeos con siete
mutaciones rojas. `menu-item`, el rol nuevo que sí se opera, entró **con** familia
(el contrato `action`), así que la partición es hoy `25 + 53 = 78`.

---

### D-16 -- `data-nac-role="link"` sobrevive en tres lugares y no es rol ni alias --- pero el generador no lo emite

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | `link` no está en 1.1 ni en 1.2 ni en la tabla de alias de 1.5. Nunca fue un rol | la confrontación de los 70 + 7 contra las 87 palabras en uso, 2026-11-28 |
| El código | tres apariciones: `docs/PENDING_AUDITORIA_2026-10.md:1516` (prosa), `docs/internal/LISTA_INTEGRADA_BUGS_2026-11-24.html:346` (no rastreado) y `scripts/build-spec-html.mjs:87`, que es **el generador de las 273 páginas**. La tercera es la que decidía si el número es 3 o 273 | medido con `grep -ranoE 'data-nac-role="link"'` sobre `*.html *.php *.js *.mjs *.md` |

**Son 3, no 273: el generador NO lo emite.** La línea 87 está **dentro de un
comentario** que explica por qué no se emite --- el arreglo de TF-E04 / PND-041
--- y la línea que lo sigue emite el `<a>` **sin rol**. No se le creyó al
comentario: se midió el producto (`grep -ral 'data-nac-role="link"' --include=*.html`
no devuelve ninguna página generada) y la confrontación completa da `link` = 2
en el árbol rastreado. Y hay candado para la vuelta atrás:
`scripts/test-role-registries.mjs` tiene el caso rojo *"the brownfield derivation
maps an anchor to 'link' again"*.

**Lo que queda, y es chico pero es de las dos puntas.** (1) Las dos apariciones
rastreadas son texto de documento, y **ningún candado las mira**: el candado de
roles lee 411 archivos de marcado y 174 de script, y un `.md` de `docs/` no entra
en ninguna de las dos listas. (2) El comentario del generador dice *"one of the
**twenty** canonical roles of `SPEC.md` section 1"*. Desde la 2.8.0 son **70**.
El razonamiento del comentario sigue siendo correcto ---`link` sigue sin ser uno
de ellos--- pero el número quedó viejo, y eso es la regla 4 aplicada a un
comentario de código.

**Qué hay que decidir.** Si las dos apariciones de documento se dejan como prosa
histórica legítima o se neutralizan, y si el número del comentario se corrige.
Las dos tocan texto que explica una decisión vieja, así que las dos son del
dueño.

**Estado:** CERRADA el 2026-11-28 por la decisión **D-36**, delegada. De las dos
cosas que quedaban: el **número del comentario del generador** se corrigió, y no
poniéndole 70 sino **quitándolo** --- dice "no es uno de los roles canónicos de
`SPEC.md` sección 1", sin contarlos, porque un número en un comentario que nada
enfrenta vuelve a quedar viejo (fue 20, iba a ser 70, hoy serían 78). Y las **dos
apariciones de prosa** (un documento de proceso y el propio comentario) **se
dejan**: son registro histórico de por qué no se emite, no marcado servido, y
reescribir el registro de una decisión vieja es peor que dejarlo. El razonamiento
del comentario sigue siendo correcto: `link` no es rol ni alias, y el candado
`test-role-registries.mjs` tiene el caso rojo que refusa que la derivación
brownfield lo vuelva a emitir.

---

### D-17 -- Nueve conceptos de superficie se escriben hoy de otra forma porque no tienen palabra

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | `SPEC.md` 1.1 + 1.2 declaran 70 roles y 1.3 dice que el vocabulario es **cerrado**: *"Roles outside this list are reserved for future use"*. No hay fila para celda, encabezado de columna, formulario, mensaje de validación, tooltip, progreso, imagen, insignia ni ítem de menú | leído el 2026-11-28 |
| El código servido | esos nueve conceptos **existen en el marcado** y se dicen con otra palabra o con ninguna. Medido sobre los **307** `.html`/`.php` rastreados fuera de `docs/` | lectura con `fs` de los 307 archivos, 2026-11-28 |

**La medición, concepto por concepto** --- es el dato que el dueño pidió para
decidir de a uno:

| Candidato | Cómo se escribe hoy | Número |
|---|---|---|
| `cell` | `<td>` sin rol ni id | **8263** `<td>`, de los cuales **0** con `data-nac-id` y **0** con `data-nac-role` |
| `column-header` | `<th>` sin rol | **1429** `<th>`, **1428** sin rol NAC, **1** con `sort-control` |
| `form` | `<form>` sin rol | **11** `<form>`, **1** con rol |
| `validation-message` | `feedback` | **14** `feedback`; **0** `aria-invalid`, **0** clase de error |
| `tooltip` | atributo `title=` | **12** `title=`; **0** `aria-describedby`, **0** clase tooltip |
| `progress` | **no existe** | **0** `<progress>`, **0** `role="progressbar"`, **0** clase progress |
| `image` | **no existe** | **0** `<img>` en las 307 páginas (hay **12** `<svg>`) |
| `badge` | clase CSS | **256** clases `badge` en 247 archivos; lo más cercano declarado es `status`, **5** veces |
| `menu-item` | `option` | **113** `option` en 4 archivos; **1** `menu`; **0** `role="menuitem"` de ARIA |

**Dos cosas que el número crudo esconde, y sin ellas la decisión sale torcida.**
(1) **El reparto de `cell` y `column-header`**: 7070 de los 8263 `<td>` y 1210 de
los 1429 `<th>` son las **diez copias de `SPEC.html`**, o sea tablas de
*documentación*, no grillas de datos. Las grillas reales del árbol son
`example-v21-data-table.php` (8 `<td>`) y `example-v22-interop.php` (9). En
**este** árbol la celda casi no existe como superficie de aplicación; donde existe
es afuera. (2) **`cell` depende de una decisión anterior**: si la celda entra por
el DOM o por el contrato de extensión de la sección 15, que es la puerta que D-25
le dio a la colección virtualizada y que D-30 confirmó. Decidir `cell` sin mirar
eso reabre D-30 sin decirlo.

**Y tres observaciones más, sin recomendar nada.** Los de volumen real son
`badge` (256), `menu-item` escrito como `option` (113) y `column-header` (1428 sin
rol). Los que **no existen** en el árbol son `progress`, `image` y casi `tooltip`:
declararlos sería vocabulario sin un solo consumidor acá, lo cual puede ser
exactamente lo que el dueño quiere si sus sistemas de afuera los tienen.
`validation-message` y `form` compiten con vocabulario que ya existe (`feedback`,
`region`): agregarlos no rompe nada, pero deja dos formas de decir lo mismo, que
es el problema que las siete ortografías de 1.5 existen para cerrar.

**Qué hay que decidir.** Uno por uno, cuáles se canonizan. Cada uno que entre
arrastra fila en 1.2, las nueve traducciones al 100% (regla 15), el `Set` del
lint, el contrato publicado y la decisión de D-15 sobre su evento.

**Estado:** CERRADA el 2026-11-28 por la decisión **D-36** del dueño, delegada
(*"Ahora arregla todos los pending"* sobre un registro cuyo item decía
explícitamente *decide de a uno, no el modelo*). **Ocho de los nueve entraron** en
la 2.10.0 --- `cell`, `column-header`, `form`, `menu-item`, `badge`, `tooltip`,
`progress`, `image` ---, siete de sólo lectura y `menu-item` con el contrato
`action`. **El noveno se rechazó: `validation-message`**, porque la palabra para
eso es `feedback`, que `read_feedback()` ya consume y que D-28 mantuvo a propósito
como rol propio; el rechazo quedó **escrito en el texto normativo** para que no se
reabra como descuido. Dos cosas que la decisión aclaró y conviene no perder:
declarar `cell` **no reabre D-30** (esa decisión es sobre la grilla virtualizada
de terceros, que entra por el contrato de extensión de la 15; un `<td>` del DOM es
otra superficie), y `tooltip` y `progress` se declaran **para las aplicaciones que
los tienen** --- no existen en este árbol y su fila lo dice. Cada fila de 1.2 lleva
la medición de este documento. Las nueve traducciones siguen al 100% (524 unidades
por idioma) con identidades intactas.

---

### D-18 -- `SPEC.md` 15.11 nombra `data-nac-hint` desde la 2.6 y ese atributo **nunca existió** en el runtime

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo | `SPEC.md` 15.11 dice, textual: *"The DOM half of this protocol has carried a human name and a typed field list since v1 (`data-nac-label`, `data-nac-hint`, `fields[]` with a type, section 6)"* | leído el 2026-11-28 |
| El código publicado | `data-nac-hint` aparece **cero** veces en los cuatro archivos del runtime, y **nunca** apareció: `git log -S'data-nac-hint' -- js/nac.js` no devuelve ningún commit. El atributo que **sí** existe es `data-nac-a11y-hint` --- 4 lecturas y 4 selectores, el puente ARIA lo localiza hacia una región viva --- y el texto normativo **no lo nombraba ni una vez** | `grep -c 'data-nac-hint' js/nac.js` -> 0 · `grep -c 'data-nac-a11y-hint' SPEC.md` -> 0, el 2026-11-28 |

**Por qué no es cosmético.** Es la asimetría productor/consumidor en su forma más
costosa: un adoptante que sigue el documento al pie de la letra escribe
`data-nac-hint`, no obtiene nada, y no tiene dónde mirar --- el documento no
nombra el atributo que funciona. Y apareció sola: ninguno de los siete candados
de vocabulario leía atributos, porque el vocabulario de atributos no tenía
registro enfrentado.

**Estado:** CERRADA el 2026-11-29 por la decisión **D-37** del dueño, delegada
(*"hazlos"* sobre un item que decía *lo decide el dueño*). Por la regla 10 ---el
comportamiento actual es la especificación--- se corrigió **el documento**, no el
runtime: 15.11 dice ahora `data-nac-a11y-hint`, y la frase *desde la v1* sigue
siendo cierta porque el atributo llegó en la v1.8.0. Las nueve traducciones
siguieron en el mismo commit (la unidad corregida, un cambio de una palabra sobre
la traducción existente). El candado que impide que vuelva es
`scripts/check-attribute-registries.mjs`, que refusa las **dos** direcciones: un
atributo leído y no declarado, y ---éste--- un atributo declarado que nada lee.

---

### D-19 -- El changelog del runtime anuncia `data-nac-confirmation-message` como atributo del anfitrión y **nadie lo lee**

| Punta | Qué dice | Evidencia |
|---|---|---|
| El changelog del runtime | la entrada `v1.9.0` lo lista bajo *"New attributes (host-side)"*, junto a `data-nac-skip-reason` y `data-nac-braille-label`, con la referencia *(sec 3.1)* | `js/nac.js:28`, leído el 2026-11-28 |
| El código | **ninguna** función lo lee. Su única aparición en los cuatro archivos del runtime es esa línea del changelog, y `SPEC.md` no lo nombra nunca. Los otros dos atributos de esa misma lista **sí** se leen (1 y 1 lecturas) | `grep -n 'confirmation.message' js/*.js` -> una sola línea, la 28, el 2026-11-28 |

**Y se estaba publicando.** `api/latest/contract.json` lo traía en `attributes[]`
--- dato legible por máquina, derivado a la cadena del contrato --- porque el
barrido que producía esa lista contaba las apariciones en **comentarios**. O sea
que la única consecuencia real del anuncio era que un consumidor del contrato
creyera que el atributo existe.

**Estado:** ABIERTA --- cerrada en parte el 2026-11-29 por **D-37**. Por la regla 10 lo que
manda es lo que el código hace: **deja de publicarse** (el barrido ahora clasifica
cada aparición en vez de contar nombres) y **no se declara** en 2.5 --- declararlo
sería prometer un atributo sin consumidor, que es exactamente D-18 de nuevo. Lo
que **sigue siendo decisión del dueño** es si el changelog de la `v1.9.0` debería
corregir su propio anuncio: es un registro histórico, y el encabezado del archivo
ya dice que ante una divergencia *gana el export*. No se tocó.

---

### D-20 -- El changelog del runtime cita *"sec 3.1"* doce veces y `SPEC.md` no tiene sección 3.1

| Punta | Qué dice | Evidencia |
|---|---|---|
| El changelog del runtime | doce referencias a *(sec 3.1)*, *(sec 6.2.32)*, *(sec 13.10/13.11)* y otras, que apuntan a la numeración de una versión anterior del texto normativo | `grep -c 'sec 3.1' js/nac.js` -> 12, el 2026-11-29 |
| El texto normativo | la sección 3 es **`## 3. Verbs`** y **no tiene subsecciones**. Lo que el changelog llama *sec 3.1* ---las pistas de accesibilidad, la etiqueta braille, el motivo de salteo--- hoy vive repartido entre la 17 (etiquetas asistivas) y, desde la 2.10, la **2.5** (el vocabulario de atributos) | `grep -n '^#\{2,3\} 3' SPEC.md` -> una sola línea, `## 3. Verbs`, el 2026-11-29 |

**Por qué se registra y no se arregla.** Apareció midiendo D-19 (regla 9) y es
una sola clase de defecto: una referencia que no resuelve manda al lector a
buscar una sección que no existe. Pero son **doce** y el changelog es un registro
histórico --- re-numerarlo es editar hacia atrás, que es lo mismo que la errata de
D-28 decidió **no** hacer. No hay candado que lo mire: ninguna cadena confronta
las referencias de sección del changelog contra el índice del documento.

**Qué hay que decidir.** Tres opciones, sin recomendar: (a) re-numerar las doce a
la numeración de hoy, (b) dejarlas y agregar una línea al encabezado diciendo que
las referencias son a la numeración vigente al momento de cada entrada, (c) nada.

**Re-medida el 2026-11-30, y el número de este título quedó corto.** No son doce
referencias: acotado al changelog propiamente dicho ---de su primera entrada
fechada al cierre del comentario de cabecera--- son **18 apariciones sobre 13
secciones distintas** que no resuelven, de 19 sobre 14. Comando:
`node scripts/check-changelog-references.mjs`, línea *"the historical
changelog"*. El dato no cambió la decisión, cambió el precio de la opción (a):
re-numerar pasa de doce ediciones a dieciocho sobre un registro histórico, y
`sec 3.1` ---citado cinco veces--- mapea a **dos** secciones de hoy, así que no
sería re-numerar sino reescribir.

**Estado:** CERRADA el 2026-11-30 por la decisión **D-39** del dueño (textual:
*"PND-176 la linea en la entrada. OK."*), que eligió la opción (b). La
declaración vive en la entrada del changelog de `js/nac.js`, viaja en el paquete
(entra en tres archivos de `runtime/dist/`) y salió como la versión **2.11.1**.
Candado: `scripts/check-changelog-references.mjs`, con su rojo de 8 casos
---tres de ellos sobre los modos de falla del propio candado. **PND-176** cerrado.

---

### D-23 -- El **cuerpo** de `js/nac.js` cita 57 secciones que `SPEC.md` no tiene, y ésas no son históricas

| Punta | Qué dice | Evidencia |
|---|---|---|
| Los comentarios vivos del runtime | 152 referencias de sección en el cuerpo del archivo ---debajo de la cabecera---, de las cuales **57 sobre 22 secciones distintas** no resuelven: `sec 3.1` x7, `13.4` x5, `7.4` x5, `13.11` x4, `13.4.1` x4, y dieciocho más | `node scripts/check-changelog-references.mjs`, línea *"the live code comments"*, el 2026-11-30 |
| El texto normativo | 90 encabezados numerados, y ninguno de esos 22 está entre ellos | el mismo comando, que imprime el total del índice |

**Por qué es una entrada aparte de D-20 y no la misma.** Apareció midiendo D-20
(regla 9) y la diferencia es la que decide todo: el changelog es un **registro
histórico** congelado ---termina en la v1.9.0--- y por eso D-39 pudo decidir que
se declara en vez de corregirse. Estos 57 son comentarios **al lado del código
tal como está hoy**: un lector del fuente actual los sigue y llega a una sección
que no existe. El argumento de "no se edita hacia atrás" no los cubre.

**Qué hay que decidir.** Tres opciones, sin recomendar: (a) re-numerar las 57,
decidiendo de a una a qué sección de hoy corresponde cada una de las 22 ---y ya
se sabe que al menos `sec 3.1` mapea a dos; (b) sacar el número de sección de los
comentarios y dejar sólo el nombre de la API, que es lo que no envejece; (c) nada,
y que el ratchet del candado sea el registro.

**Lo que ya está puesto mientras espera.**
`scripts/check-changelog-references.mjs` **ratchea** esta población: 57 es el
número grabado y el candado se pone rojo en las **dos** direcciones ---más es un
defecto nuevo (refusa la 58va), menos es un número que dejó de ser cierto (pide
bajarlo en el mismo commit).

**Re-medido el 2026-12-01, y el numero baja por un defecto del candado y no
del arbol.** Seis de las 22 referencias **no citan a `SPEC.md`**: dicen
`RFC sec 5.9`, `RFC sec 8.2`, `RFC V24-04 sec 5.5` y tres mas, y las seis
resuelven contra `docs/RFC_V24-04.md`, donde el numero existe y su titulo es el
tema exacto del comentario que tiene al lado (5.9 es `NAC.versionHistory`, 8.2 es
el mutation observer). El candado las atribuia a `SPEC.md`, no encontraba 5.9 y
las reportaba como defecto. La poblacion que el dueno decide es **16 secciones
distintas sobre 51 apariciones**; las 11 citas de RFC del cuerpo resuelven todas.
Evidencia: `node scripts/check-changelog-references.mjs`, lineas *"the live code
comments"* y *"the live RFC citations"*.

**Y cuatro de esas 51 no son comentarios: son mensajes que el runtime le
entrega a un adoptante.** Es la parte mas filosa de esta entrada y aparecio
midiendo, no razonando:

| Hallazgo | Lo que el adoptante lee | Donde |
|---|---|---|
| `duplicate_plugin_no_instance_id` | *"Per SPEC sec 7.4, every root sharing a slug MUST carry a unique data-nac-plugin-id."* | `js/nac.js:470` |
| `drag_type_unknown` (x2) | *"... is not in the v1.9 registry (sec 13.4.1)."* | `js/nac.js:5339`, `js/nac.js:5352` |
| `skip_without_reason` | *"... requires a data-nac-skip-reason attribute (sec 3.1, v1.9)."* | `js/nac.js:5387` |

Los emite `NAC.validate_global()`, asi que un adoptante que corre el validador es
mandado a una seccion que el texto normativo publicado no tiene --- y viajan en
las tres entradas del paquete (`nac.mjs`, `nac.cjs`, `nac.browser.js`) y en cada
camino inmutable desde la 2.5.0 hasta la 2.11.1, medido con `grep -rl`. El lint
del CLI **no** los lleva: tiene sus propios chequeos. Para esos cuatro la opcion (c) ---no hacer nada--- no es equivalente a lo
que es para un comentario, y tocarlos **cambia texto emitido**, que es conducta:
por eso siguen sin tocarse (regla 10).

**Dos de las tres poblaciones del punto ciego ya estan contadas, y las dos
tienen hallazgos.** Los tres archivos companeros del runtime: **13 referencias,
una** que no resuelve (`sec 18.4` en `js/nac-v2-extensions.js:2168`; `SPEC.md`
tiene 18 y no tiene 18.4). Y `SPEC.md` **citandose a si mismo**: 123 referencias
sobre 46 secciones distintas, **dos** que no resuelven, y las dos nacieron con
el vocabulario de atributos de la 2.10 ---`data-nac-a11y-hint` remite a
*"(section 3.1 of the runtime notes)"* (`SPEC.md:571`) y `data-nac-plugin-id` a
*"(section 7.4)"* liso (`SPEC.md:596`)---. O sea: los dos numeros que el runtime
cita mas son los dos que el propio texto normativo cita muertos. Las tres
poblaciones nuevas quedan **ratcheadas** y ninguna arreglada.

**Y por que ninguna lectura es mecanica, medido:** la `SPEC.md` de la linea v1.x
**nunca existio en este repositorio**. La historia arranca en *"Initial release
-- NAC3 v2.2 public repo"*, y `git log -S "<numero>" -- SPEC.md` devuelve **cero
commits** para 15 de los 16 numeros ---el unico que alguna vez estuvo es `7.4`---.
Asi que re-numerar una referencia no es consultar un indice viejo: es decidir que
seccion de hoy dice lo que esa decia, que es exactamente lo que la opcion (a)
pide y lo que `sec 3.1` ya mostro que puede tener dos respuestas.

**Las 16 repartidas en tres baldes, medido el 2026-12-01, porque no son 16
preguntas del mismo tipo.** Cada fila sale de leer sus sitios y buscar el
concepto en `SPEC.md`; ninguna se toco. El reparto completo, con los sitios, en
`docs/internal/PND-181_LAS_16_DECISIONES_2026-12-01.md`.

*Balde A --- un solo destino, no hay nada que elegir (3 citas, 6 apariciones):*
`sec 6.2.1` x3 -> **6.1** (la base universal del detalle de un evento);
`sec 6.2.28` x2 -> **6.4**, que nombra los dos eventos (`SPEC.md:1774` y `:1775`);
`sec 6.2.32` x1 -> **6.4**.

*Balde B --- dos destinos, los elige el dueno (5 citas, 24 apariciones):*
`sec 3.1` x7 (2.5.1 los atributos **o** 17 las etiquetas asistivas, y sus siete
sitios no hablan todos de lo mismo: dos son el atributo, tres el orden de
prioridad, dos el `skip-reason`); `sec 7.4` x7 (2.5.1 **o** 15.3);
`sec 13.4` x5 (5.1 la firma **o** 6.4 sus cuatro eventos); `sec 7.3.2` x3
(5.1.2 la bandera de validacion estricta **o** 10.1); `sec 6.2.27` x2 (7.2 el
bloque `provenance` **o** 8 lo que exige cada nivel).

*Balde C --- `SPEC.md` no tiene seccion para eso (8 citas, 21 apariciones), y
es el hallazgo de la medicion:* el concepto que el comentario nombra **no
aparece ni una vez** en el texto normativo, asi que renumerar es imposible
porque no hay numero al que apuntar. `sec 13.11` x4 (buffer de replay de
eventos), `sec 13.4.1` x4 (registro de tipos de arrastre --- solo existe el
atributo), `sec 6.2.30` x3 (`recommended_remediation`), `sec 6.2.33` x3 (la
bandera `undoable`), `sec 7.3.3` x3 (el preflight ARIA: `inert`, `aria-busy`),
`sec 13.10` x2 (las utilidades de test harness), `sec 9.4` x1 (el primitivo de
reset de un plugin --- solo esta el evento `nac:plugin:reset` en 6.4) y
`sec 14.3.5` x1 (`system_map_layers()`). Para estas ocho las tres opciones de
arriba se leen distinto: la (a) **no existe**, y la (b) ---sacar el numero y
dejar el nombre de la API--- compite con una cuarta que las otras no tienen:
declarar la funcion en el texto normativo, que es crecer el spec y sube version.

Y la referencia de los companeros, `sec 18.4` en
`js/nac-v2-extensions.js:2168`, es el orden entre `computed` y `editable` de una
columna: **5.3** o **1.2** (el rol `cell`). Las dos de `SPEC.md` consigo mismo
son las mismas decisiones que las filas `sec 3.1` y `sec 7.4` del balde B.

**Punto ciego, lo que queda:** los documentos de `docs/`. Las otras dos
poblaciones que esta entrada declaraba sin contar ---los companeros del runtime y
las referencias cruzadas de `SPEC.md`--- quedaron medidas y ratcheadas el
2026-12-01, arriba.

**CERRADA el 2026-12-01 por la decision D-41 del dueno** (textual:
*"Todo de acuerdo con tu recomendación. Procede"*): la opcion **b2** ---una cita
viva nombra su seccion por **titulo** y el numero la acompana, y donde el texto
normativo no tiene seccion la cita **lo declara**--- mas la regla de desempate
del balde B (un comentario apunta a donde la **conducta** esta declarada; 2.5.1
se cita solo cuando el comentario es sobre el atributo en si). Se corrigieron
las **54** referencias de las tres poblaciones ---51 del cuerpo de `js/nac.js`,
una de los companeros y dos de `SPEC.md` consigo mismo--- y **21 de ellas
declaran un hueco** en vez de apuntar a un numero, porque el concepto que
nombran no esta en el texto normativo (balde C). Las cuatro que no eran
comentarios sino **mensajes emitidos** salieron como PATCH **2.11.2** con
entrada de changelog, con el campo `code` de cada hallazgo intacto. El candado
dejo de ratchear: tres de sus ocho poblaciones quedan en **cero** y su parte F
confronta los **31 pares** en las dos direcciones con piso de poblacion; el rojo
paso de 13 conductas a **16**. Detalle completo en `docs/DECISIONS.md` **D-41**
y en la entrada 2.11.2 de `runtime/CHANGELOG.md`.

**Lo que esta decision dejo abierto, y no es esta entrada:** declarar en el texto
normativo alguna de las **ocho** capacidades runtime-only del balde C ---el
buffer de replay, el registro de tipos de arrastre,
`recommended_remediation`, la bandera `undoable`, el preflight ARIA, las
utilidades de test harness, el reset de un plugin y `system_map_layers()`---.
Hoy las ocho estan **declaradas como huecos** en el codigo que las implementa,
que es lo que las vuelve contables; volverlas normativas es crecer el spec
(version menor, nueve traducciones) y es otra pregunta.

**Estado:** CERRADA el 2026-12-01 por **D-41**. Registrada el 2026-11-30, también
como pendiente **PND-181**.

---

### D-24 -- `objects.index` devolvía la etiqueta **maquetada** y el agente comparaba contra la que había escrito

| Punta | Qué dice | Evidencia |
|---|---|---|
| El plugin de referencia de 15.12.8 | `labelOf()` publicaba `element.text`, que es la forma que Excalidraw re-maqueta al ancho de la caja: `Approved + notified` en una caja de 200 unidades volvía con un salto de línea donde había estado el segundo espacio | medido el 2026-11-30 construyendo `packages/nac-canvas-studio/`, cuya comparación normalizaba los espacios con el motivo escrito al lado |
| `SPEC.md` 15.12.8 | regla 2: una entrada lleva `label` cuando la aplicación lo tiene, y la **regla 3** dice que la identidad sale de los datos y nunca de la pantalla | `SPEC.md` 15.12.8, reglas 2 y 3 |

**Por qué era una discrepancia y no un bug a parchear de paso.** Reportar lo que
la aplicación tiene puede ser lo **correcto**: el dibujo de verdad lleva el texto
maquetado, y 15.12.8 dice que el índice describe el estado de la aplicación y no
la intención del agente. Pero lo tipeado es lo único que un agente puede
comparar, y la lectura del índice alimentaba además el **nombre** derivado ---que
la regla 3 dice que no puede depender de la pantalla. Las dos lecturas eran
ciertas, así que cuál publicar era del dueño.

**Estado:** CERRADA el 2026-11-30 por la decisión **D-40** (textual: *"PND-179
publicar los dos campos"*): el índice publica `label` ---lo tipeado, el dato--- y
`label_wrapped` sólo cuando la aplicación lo maquetó distinto; el nombre derivado
lee lo tipeado. Recibo: `demos/v29-excalidraw-canvas/` de 47 a **52 de 52** en
Chromium real, con las dos mitades del arreglo revertidas en los bytes del plugin
y las aserciones nuevas en rojo. **PND-179** cerrado.

---

### D-21 -- El rol `canvas` dice que 15.12 le asignó una puerta, y la tabla de 15.12 no tiene su fila

| Punta | Qué dice | Evidencia |
|---|---|---|
| El texto normativo, sección 1.2 | el rol `canvas` es *"un anfitrión cuyo interior **no está en el DOM**... su interior se alcanza por el contrato de extensión de la sección 15, **que es la puerta que 15.12 le asignó a esta superficie**"* | `SPEC.md` línea 241, leído el 2026-11-29 |
| El texto normativo, sección 15.12 | la tabla reparte **ocho** filas ---grillas virtualizadas, lienzos de **mapa**, reproductores, la barra nativa, PDF en visor DOM, PDF en visor nativo, XR/3D, voz sin documento--- y **ninguna** es un editor de dibujo. El rango 3060-3360 no menciona *drawing*, *design tool*, *whiteboard*, Excalidraw, Figma, tldraw, Konva, Fabric, Collabora ni office: **cero coincidencias en diez términos** | `sed -n '3060,3360p' SPEC.md \| grep -niE '...'` -> vacío, el 2026-11-29 |

**Por qué importa, y no es un detalle de redacción.** La sección 15 se llama
literalmente *"Plugin extension contract -- **canvas** + API surfaces"* y su
motivación (15.1) nombra Collabora, Figma, Excalidraw y Miro. El lienzo de dibujo
es la superficie que le **da el nombre** a la sección, y es la única que la tabla
de puertas ---cuyo propósito declarado es que un evaluador *"encuentre su propio
caso nombrado en vez de inferirlo del silencio"*--- no reparte. Un adoptante que
llega con un editor de dibujo está exactamente en el lugar que D-25 existe para
eliminar.

**Qué hay que decidir.** Dos salidas, sin recomendar: (a) una fila `15.12.8` que
mande el lienzo de dibujo por el contrato de extensión ---y entonces L1 de la
portada se reescribe, ver D-22---, o (b) atenuar la frase del rol `canvas` para
que no prometa una asignación que la tabla no hizo. Una de las dos puntas tiene
que ceder. El candado que lo sostendría ya existe y es una lista literal:
`SURFACE_DOORS` en `scripts/check-surface-doors.mjs`.

**Estado:** CERRADA el 2026-11-29 por decisión del dueño **D-38**, por la
salida (a): la tabla de 15.12 gana la fila que le faltaba (`15.12.8`, lienzos
de dibujo y de escena -> contrato de extensión) más una segunda fila que deja
el **raster** fuera de alcance, declarado. La frase del rol `canvas` **no se
tocó**: hoy es verdadera. Recibos: 47 de 47 contra Excalidraw 0.17.6 y 26 de
26 contra Chart.js 4.4.7. Candado: las dos filas entran a `SURFACE_DOORS`.

---

### D-22 -- La portada publica que el dibujo **no** se puede nombrar; el rol `canvas` publica que sí

| Punta | Qué dice | Evidencia |
|---|---|---|
| La portada, tarjeta de límites L1 | *"NAC3 no lee píxeles. En un editor de documentos o una herramienta de diseño, la barra de herramientas alrededor del dibujo se puede nombrar; **el dibujo no**. Un plugin puede declarar cómo rutean sus verbos a la API de la aplicación --- alguien lo tiene que escribir igual."* | `index.html` línea 405 (`nac_landing.limit.canvas`), y sus diez traducciones por `limits.l1.p` |
| El texto normativo, sección 1.2 | el interior de un `canvas` **sí** se alcanza, por el contrato de extensión de la sección 15 | `SPEC.md` línea 241 |

**Consecuencia medible.** Las dos frases están publicadas y traducidas a diez
idiomas. No se contradicen de plano ---la última oración de L1 ofrece la salida---
pero el orden de lectura las enfrenta: un evaluador lee *"el dibujo no"* en la
tarjeta de límites y abandona la evaluación antes de llegar al rol que dice lo
contrario. Es el mismo modo de falla que D-26 resolvió para las tres frases que
definían el protocolo como marcado del DOM.

**Qué hay que decidir.** Va atada a D-21: si el lienzo entra por el contrato de
extensión, L1 se reescribe en los diez idiomas con el candado que refusa su vuelta
(el antecedente exacto de D-26); si se queda como límite, L1 queda como está y
cede la frase del rol.

**Estado:** CERRADA el 2026-11-29 por decisión del dueño **D-38**. Cedió la
punta de la portada: `limits.l1` se reescribió en los **diez** idiomas y ya no
dice que el dibujo no se puede nombrar --- dice cuál es el límite de verdad, el
raster --- y la portada suma una quinta tarjeta de superficie con su recibo. El
candado refusa la vuelta de la frase vieja, igual que en D-26.

---

## 2. Hallazgos que **no** son discrepancias (una sola punta tiene razón)

Van al registro de pendientes con su evidencia, por la regla 9. No se arreglaron
de paso.

| # | Hallazgo | Medición | Pendiente |
|---|---|---|---|
| H-1 | La portada pide tipografías a un tercero (`fonts.googleapis.com`, `fonts.gstatic.com`) en cada visita. No estaba en la lista de cuatro integraciones del relevamiento de N0, y el candado de hojas de estilo declara que no resuelve hojas remotas | `index.html` líneas 12-14, leído hoy | **PND-069** |
| H-2 | Rama muerta: `docs/audit-refresh-2026-06-28` está 1 commit adelante y 80 atrás de `main`, y lo que trae es "refrescar documentos derivados a 2.5.0-alpha.5" -- tres versiones atrás | `git rev-list`, medido hoy | **PND-070** |
| H-3 | El formulario del tester publica contra el **sandbox** como destino primario y contra producción como secundario; el nombre de las dos constantes está invertido y el comentario del código dice que el cambio de vuelta está pendiente | `js/tester-report.js` líneas 28-32, leído hoy | **PND-071** |
| H-4 | La publicación a npm se hace a mano; automatizarla necesita un secreto del repositorio que solo el dueño puede guardar | medido en la toma | PND-067 |
| H-5 | Todo `docs/` se sirve hoy en direcciones públicas no enlazadas pero adivinables | `docs/ELIGIBILITY.md` responde 200, medido el 2026-10-30 | PND-068 |
| H-6 | Dos candados que necesitan navegador no corren en la cadena (`test:limits`, `test:cli-levels`) | `deploy.yml`, leído hoy | PND-049 |
| H-7 | `synthetic-mutation` devuelve una suscripción válida que **nunca dispara** cuando ninguno de sus nodos espejo está en el documento: con cero elementos el `MutationObserver` no observa nada y nadie avisa. Es el caso de una fila virtualizada que no está pintada -- daño silencioso adentro del protocolo | `js/nac.js`, leído el 2026-11-11 | **PND-110** -- CERRADO en 2.6.0: falla cerrada con `backend_target_missing` + `root` opcional para el nodo que se desmonta (D-09) |
| H-8 | Faltan seis enganches en el núcleo público para que una superficie nueva viva en otro repositorio por el contrato de la sección 15: el registro no se puede enumerar, el manifest no declara argumentos ni etiquetas, y no hay backend para una fuente de eventos real que no sea postMessage | medición de lectura del 2026-11-11, `docs/internal/CANVAS_HOOKS_AUDIT_2026-11-11.md` | **PND-109** -- CERRADO en 2.6.0: los seis publicados, RFC V26-01 (D-09) |
| H-9 | `SPEC.md` seccion 1 declara **20** roles canonicos; el conjunto `CANONICAL_ROLES` del lint del CLI conoce **18**. Faltan `draggable` y `drop-target`, que `SPEC.md` declara canonicos desde 1.6.2. Efecto: el lint reporta `[ERROR] manifest_role_unknown` sobre paginas **conformes**. `SPEC.md` linea 1291 promete lo contrario: *"el conjunto de roles canonicos de la seccion 1 no se va a encoger"* | `SPEC.md` lineas 36-56 (20 filas) contra `runtime/build.mjs` linea 662 (18 entradas); y ejecutado: `node runtime/dist/cli.js validate <dir>` sobre una pagina que declara los dos devuelve **dos** `[ERROR]`. Medido el 2026-11-15 | **sin id de registro** -- Forge no responde en esta sesion. Cierra cuando las dos listas coinciden y la pagina de prueba da 0 hallazgos |
| H-10 | `extractManifestEntries` (en `runtime/build.mjs`, el literal que genera `cli-lint.mjs`) solo reconoce `NAC.register({...})`: su expresion es `/NAC\.register\s*\(\s*\{/`. La forma de dos argumentos `NAC.register(slug, manifest)` -- que `runtime/build.mjs` linea 283 declara soportada: *"register() accepts (manifest) and (slug, manifest)"* -- **no produce ningun hallazgo**. Las **cuatro** reglas de manifiesto del lint son ciegas a esa mitad de las llamadas. Falsos **negativos**: aprueba lo que no mira | Ejecutado el 2026-11-15: un fixture con un rol invalido declarado en cada forma devuelve **un** hallazgo, no dos | **sin id de registro**. Cierra cuando el mismo fixture devuelve **dos** hallazgos |
| H-11 | La ayuda del CLI declara `--json` en el bloque general de *Options* (`runtime/src/cli.mjs` linea 66: *"emit the whole report as JSON instead of prose"*), y el **modo directorio la ignora**. `flag('json')` se consulta solo en las lineas 115 y 135, las dos dentro de `runUrl`; `runDir` (lineas 235-258) no la menciona. `validate <dir> --json` imprime prosa y sale con 0, asi que el error aparece en el `jq` del consumidor y no en el CLI | Ejecutado el 2026-11-15: la salida de `validate ./demos --json` no pasa `JSON.parse`. Medido contra `runtime/dist/cli.js` recien construido | **sin id de registro**. Dos cierres posibles y **cual se elige es del dueno**: implementar la salida JSON del modo directorio, o corregir la ayuda para declararla exclusiva del modo URL |

Las otras tres ramas (`portada-look-urazuke`, `release/2.5.0`, `release/2.5.1`)
están **0 commits adelante** de `main`: son marcas de historia, no trabajo
perdido. Verificado hoy.

---

## 3. Simetrías verificadas (lo que **sí** coincide)

Vale escribirlo: son los lugares donde alguien ya puso el candado y funciona.

* El catálogo de roles del texto normativo y el del contrato publicado coinciden
  en **78**, y cada entrada del catálogo trae la marca `declared_in_spec_table`
  para que una divergencia futura se vea como dato y no como opinión. Re-medido
  el **2026-11-29** con `node scripts/check-role-registries.mjs`:
  *"SPEC.md section 1 == _KNOWN_ROLES_V22 / 78 roles, both directions"* y
  *"api/latest/contract.json: every published role is declared in the spec
  table"*. **Este renglón decía 70** --- era el número del 2026-11-28, y quedó
  viejo al día siguiente cuando D-36 declaró las ocho hojas de la 2.10.0 (antes
  decía 20, el número del 2026-10-30). Se reemplaza en vez de redondearse
  (regla 14).
* El vocabulario de roles coincide en **nueve** registros, no en dos, y lo que el
  candado verifica es la **partición**: `25 con evento de finalización + 53
  declarados sin uno = 78`, más **7** alias que concuerdan en los tres lugares
  donde viven. Medido el 2026-11-29, gate PASSED, con su rojo de 29 divergencias
  plantadas. Y en la **segunda dirección** la deriva es **0**: cada uno de los 78
  roles declarados se usa en algún lugar del árbol, incluidos los 50 que agregó
  la 2.8 y las 8 hojas de la 2.10.
* El `Set CANONICAL_ROLES` del lint publicado (`runtime/dist/cli-lint.mjs`) tiene
  **78** entradas, idénticas al conjunto del texto normativo **y en el mismo
  orden**; y `.baseline-cli-lint.mjs` tiene **20** y es un **prefijo** exacto de
  la lista de hoy, que es lo que lo vuelve un testigo del crecimiento y no una
  segunda opinión. Medido el 2026-11-28. **Esto cierra la primera mitad de H-9**
  de la sección 2 (el lint conocía 18 y le faltaban `draggable` y
  `drop-target`): hoy los dos están. La segunda mitad de ese hallazgo ---que una
  página que declara los dos dé 0 hallazgos--- **no** se re-midió acá.
* La versión se declara **una sola vez** (`js/nac.js`) y todo lo demás la deriva;
  el candado de coherencia rechaza el build si alguien discrepa.
* El paquete publicado y el árbol de esa versión son **idénticos**: 22 de 22
  archivos, cero líneas distintas, con los bytes verificados contra la
  integridad que declara el registro (medido sobre la `2.5.2`; la `2.6.0` se
  verifica con el mismo candado en su `postpublish`).
* Las nueve traducciones del texto normativo están **completas** (307/307
  unidades, 86/86 secciones, medido el **2026-11-25** sobre la 2.7.0 del árbol;
  eran 299/299 y 85/85 el 2026-11-11 sobre la 2.6.0) y los identificadores son
  idénticos letra por letra, verificados con el comparador del propio proyecto.
* La batería del runtime: **34 suites, cero fallas**, medido el **2026-11-25**
  sobre la 2.7.0 del árbol -- 1072 líneas de aserción en verde (1039 PASS + 33
  rojos probados) más cuatro suites que reportan sólo su total (150). La cifra
  vieja de este documento ---453 verificaciones, 15 suites, 2026-11-11 sobre la
  2.6.0--- quedó corta por 19 suites: la 2.7.0 agregó `manifest-hmac`,
  `dispatch-source`, `frozen-promises` y `undrivable-gate`, y las cinco que no
  corría nadie entraron a la batería (TF-C02/C05/C06). Se re-mide acá, con su
  fecha, porque citar un número viejo como si fuera de hoy es lo que la regla 14
  prohíbe.

---

**El candado del rol desconocido tiene su prueba en rojo al lado, y están en
cinco lugares.** Se midió el 2026-11-28 porque el dueño lo pidió por nombre, y
la respuesta es que no falta ninguno. Cada uno con su comando y su salida:

| Qué niega | Su prueba en rojo | Salida medida |
|---|---|---|
| el lint estático, sobre el marcado y sobre el manifiesto (`dom_role_unknown`, `manifest_role_unknown`, `dom_role_legacy_spelling`) | `node runtime/test/lint-rules.mjs` | **107 PASS**, cuatro de ellas rotuladas `RED`, con infractores plantados (`totalmente-inventado`, `rol-en-mayusculas`, `inventado-html`, `inventado-coldfusion`) |
| el runtime al registrar, con `STRICT_VALIDATION` en `true` desde la 2.5 | `node runtime/test/role-vocabulary.mjs` | **68 checks**, cuatro `RED`, incluida *"the registered half is folded into the canonical half"* |
| el runtime al clickear un rol no canónico | `node runtime/test/roles-click.mjs` | **240 PASS**, incluidas *"click on a non-canonical role rejects"* y *"and says the role is not canonical, not that it lacks an event"* --- rechaza al instante en vez de culpar al widget |
| la derivación brownfield, que no debe inventar un rol | `node runtime/test/autoregister-roles.mjs` | **52 checks**, cuatro `RED` |
| la confrontación de los nueve registros | `node scripts/test-role-registries.mjs` | **30 pasadas, 29 divergencias plantadas**, y una de ellas es el defecto real del 2026-11-27 |

Y `NAC.register_role()` (1.4) tiene su recibo **sobre una página**, no sobre un
DOM de mentira: `npm run demo:v28-register-role` da **32 de 32** (re-medido el
2026-11-28 sobre la 2.9.1; decía 2026-11-27 / runtime 2.8.0). Niega por nombre
cinco cosas ---redefinir un rol canónico, redefinir un alias, un nombre ilegal,
un evento de otro protocolo, una segunda definición del mismo rol--- y además
verifica que **sin** `nac3.roles.json` el validador **refusa la misma página** y
dice dónde buscó la declaración. **Es el paso 46 de la cadena**, así que corre en
cada push: la advertencia general de que un demo no está en la cadena no se
aplica a éste.

Lo que esta medición **no** cubre: el caso de un rol **canónico sin familia de
evento**, que es D-15. Los cinco rojos de arriba cubren la palabra desconocida,
no la palabra conocida sin evento.

---

*Producido en la estación N2 de la escalera Urazuke. Ninguna entrada de la
sección 1 se resuelve sin la palabra del dueño; cuando la dé, la decisión se
escribe en `docs/DECISIONS.md` con su frase textual y la fecha, y la entrada se
cierra acá.*
