# Firma de la API de contrato NAC3 -- clave offline

Decidido por el dueno el 2026-10-24 (PND-034, opcion A). Este documento es
el procedimiento, no la discusion: la discusion esta en
`docs/PENDING_AUDITORIA_2026-10.md`, decision D-02.

## Lo que esto promete, y lo que no

El contrato NAC3 se publica como JSON estatico bajo `api/`. El host no corre
codigo nuestro, asi que **no se puede impedir** que alguien que comprometa el
servidor cambie los bytes. Lo que si se puede, y es lo que esta construido:

**manipulacion siempre detectable + consumidor que falla cerrado.**

Cuatro capas, de la mas barata a la que cubre el caso peor:

| Capa | Que cubre | Que NO cubre |
|---|---|---|
| 1. Direccionamiento por contenido (`sha384` + largo de cada superficie) | un artefacto editado | una cadena reconstruida |
| 2. Cadena de hashes append-only (cada entrada lleva el hash de la anterior) | reescribir una version vieja, purgar una entrada | un host que reconstruye toda la cadena |
| 3. Testigos independientes de la cabeza (repositorio; tarball de npm pendiente, ver abajo) | un host comprometido que sirve una falsificacion coherente | un **repositorio** comprometido: quien puede pushear mueve todos los testigos |
| 4. **Firma Ed25519 con clave offline y cifrada** | el repositorio y el CI comprometidos: ninguno de los dos puede firmar; y desde el 2026-11-27 (D-33) tampoco firma un proceso que simplemente corra como tu usuario, porque la clave en disco no abre sin la frase | que te roben la clave **y** la frase, o que capturen la frase mientras esta exportada en el ambiente |

**Precision sobre la capa 3, medido el 2026-10-24.** `api/index.json` declara
tres testigos de la cabeza: el host, la historia de git y el tarball de npm.
Los dos primeros son reales hoy. El tercero **todavia no**: el tarball
publicado (`@nac3/runtime` 2.5.0-alpha.5) es anterior a que la API existiera,
asi que no contiene ninguna cabeza. Hasta que se publique un paquete que la
lleve, los testigos efectivos son dos. Esta anotado en el backlog de
auditoria para entrar con la 2.5.0; no se corrigio el texto del indice
publicado porque reescribirlo moveria una entrada ya publicada, que es
exactamente lo que el metodo prohibe.

La capa 4 es la unica que no se puede falsificar desde ningun sistema
automatico, **porque la clave privada no vive en ninguno**. Vive en tu
maquina. El CI **verifica** y se niega a publicar si la firma no cierra; el
CI **no puede firmar**.

Eso tiene un costo, y es el unico: **un comando manual por release.** No por
commit. El indice solo se mueve cuando se publica una version.

## Los comandos

### Una sola vez: crear la clave

```
node scripts/sign-contract-api.mjs --keygen
```

Escribe la mitad privada en `~/.nac3-keys/<key_id>.pem` (permisos 600) y la
mitad publica en `api/trust.json`, que se publica con el resto de la API.
Imprime la huella.

El programa **se niega** a escribir la clave en cualquier ruta dentro del
repositorio y **se niega** a sobreescribir una clave existente. Las dos cosas
tienen su caso de regresion.

Opcional, si queres que el archivo este cifrado en disco:

```
set NAC3_CONTRACT_KEY_PASSPHRASE=<tu frase>
node scripts/sign-contract-api.mjs --keygen
```

La misma variable tiene que estar seteada en cada firma.

### Cifrar una clave que ya existe (D-33, 2026-11-27)

La clave vigente se genero **sin** frase, y eso tenia una consecuencia que el
resto de este documento no decia: cualquier proceso que corra como tu usuario
podia leerla y firmar en tu nombre. En esta maquina eso no era hipotetico --
hubo dos sesiones de agente sobre el repositorio el mismo dia. El dueno decidio
cifrarla (`PND-056`, opcion A, hallazgo **N-55**).

```
$env:NAC3_CONTRACT_KEY_PASSPHRASE = "<tu frase>"
node scripts/sign-contract-api.mjs --encrypt-key
```

**No rota nada.** La mitad privada es la misma clave, reexportada con
`aes-256-cbc`: `api/trust.json` no se toca, la cadena no se toca y toda firma
ya hecha sigue verificando. El programa lo prueba antes de reemplazar el
original -- escribe un archivo hermano, lo lee de vuelta con la frase, compara
la huella de la mitad publica contra la de antes y comprueba que **no** abre sin
la frase. Si cualquiera de las tres falla, el original queda intacto y lo dice.

Lo que cambia es que **cada firma necesita la frase**:

```
$env:NAC3_CONTRACT_KEY_PASSPHRASE = "<tu frase>"
node scripts/sign-contract-api.mjs --sign
```

Sin ella, `--sign` falla nombrando la variable en vez de tirar una excepcion de
OpenSSL. Y el programa **se niega** a re-cifrar una clave ya cifrada: cambiar la
frase significa descifrar con la vieja, y tomar las dos de una sola variable no
se puede hacer sin ambiguedad -- para eso esta `--keygen --rotate`.

**Lo que esto no compra, dicho de frente.** Una frase exportada en el ambiente
la ve cualquier proceso del mismo arbol de procesos mientras siga exportada.
Esto sube el costo de firmar en tu nombre; no lo vuelve imposible. Lo que si
vuelve imposible es firmar leyendo un archivo del disco, que era el estado
anterior. Y la atribucion sigue descansando, al final, en que la frase la
conozcas solo vos: si la guardas en la misma maquina, volvimos al principio.

**Respaldo.** Copia el `.pem` a un medio offline el mismo dia. No hay
recuperacion: si se pierde, el unico remedio es publicar una clave nueva, y
todo consumidor que haya anotado la huella vieja tiene que enterarse. Anota
ademas la **huella** en algun lugar fuera de la maquina (papel, gestor de
contrasenas, las notas del release): es lo que permite detectar una clave
sustituida, y por eso tiene que existir en un lugar que el host no controle.

### Por release: firmar

```
node scripts/sign-contract-api.mjs --sign
node scripts/build-contract-api.mjs
```

El primero firma el `api/index.json` que haya en disco. El segundo es la
compuerta: verifica la firma y no deja pasar nada que no cierre.

El orden importa. Una release es:

```
node scripts/build-contract-api.mjs --write     # mueve la cadena
node scripts/sign-contract-api.mjs --sign       # firma la cadena nueva + escribe el testigo
npm run check:release                           # las tres compuertas
git add api/ && git commit && git push          # el deploy verifica desde afuera
```

Si firmas antes de mover la cadena, la compuerta lo dice con el comando exacto
para arreglarlo: una firma que cubre otro indice es una firma vieja, y vieja
es indistinguible de maliciosa.

### Rotar la clave

```
node scripts/sign-contract-api.mjs --keygen --key-id nac3-contract-2027 --rotate
node scripts/sign-contract-api.mjs --sign
```

La clave anterior queda publicada como `retired`, nunca se borra: asi las
firmas viejas siguen siendo verificables. Una clave retirada **no** puede
firmar el indice actual (caso de regresion propio).

## Que pasa si no firmo

- **Antes de que exista `api/trust.json`:** la compuerta avisa que la capa 4
  no esta puesta y deja pasar. Las capas 1 a 3 siguen activas.
- **Despues de que exista:** la compuerta se pone **roja** si falta la firma,
  si la firma es vieja, si la hizo otra clave o si la clave esta retirada. El
  CI corre esa misma compuerta antes de subir nada, asi que una publicacion
  sin firma no llega al host.
- **Si el host deja de servir la firma:** el verificador falla. Una
  publicacion que pierde su firma en silencio es un *downgrade*, no una
  ausencia.

## El registro testigo

Este es el registro que `api/trust.json` manda comparar antes de confiar en
una firma. Lo escribe `--witness` (lo corre `--sign` solo) y **la compuerta
compara cada valor contra `api/` en cada publicacion**: un registro que
nadie verifica deriva, y un testigo derivado es peor que ninguno, porque es
una comparacion que da verde contra el valor equivocado.

<!-- NAC3-WITNESS-BEGIN -->
<!-- Generado por: node scripts/sign-contract-api.mjs --witness
     NO editar a mano: la compuerta compara cada valor contra api/. -->

| campo | valor |
|---|---|
| key_id | nac3-contract-2026 |
| key_fingerprint_sha384 | sha384-joOCEsjN728DRxS8WI/xBGVTkWN7LsK/xQWhQM8mf561GUu84rzItUxh7rliE4ft |
| chain_head | sha384-ouupNhqKhljgkSNeLCFFh4hCKjzsl1tKpn89d6r9LotLMXex2l8MDDRq/xL7eyAJ |
| index_sha384 | sha384-hbI0z0PgQr5V9g5Tmp+RTdEm85mB9MJ/6IkMX6xp/xzTT2OtskC3oVq1okzED4rn |
| entry_count | 14 |
| versions | 2.5.0-alpha.5 2.5.0 2.5.1 2.5.2 2.6.0 2.6.1 2.7.0 2.8.0 2.9.0 2.9.1 2.10.0 2.11.0 2.11.1 2.11.2 |
| signed_at | 2026-11-30T14:25:22Z |

Comando listo para pegar, para un tercero que no confia en el servidor
ni en este repositorio:

```
node scripts/verify-contract-api.mjs --base https://yujin.app/nac-spec/ \
  --expect-head sha384-ouupNhqKhljgkSNeLCFFh4hCKjzsl1tKpn89d6r9LotLMXex2l8MDDRq/xL7eyAJ \
  --expect-key  sha384-joOCEsjN728DRxS8WI/xBGVTkWN7LsK/xQWhQM8mf561GUu84rzItUxh7rliE4ft
```
<!-- NAC3-WITNESS-END -->

Que cubre y que no, sin maquillaje. Tres precisiones, en orden de
importancia:

1. **La copia que vale es la de git, no la que sirve el host.** El deploy
   publica `docs/`, asi que este mismo documento queda servido en
   `yujin.app/nac-spec/docs/CONTRACT_API_SIGNING.md`. Esa copia **no es un
   testigo**: un host comprometido la reescribe junto con `api/trust.json`
   y las dos coinciden. El testigo es
   `github.com/yujinapp/nac-spec/blob/main/docs/CONTRACT_API_SIGNING.md`,
   que tiene otro operador. Leer la huella del servidor que estas
   auditando y compararla contra si misma no prueba nada.
2. **Ni la copia de git cubre el caso peor.** Vive en el mismo repositorio
   que `api/`, asi que quien pueda pushear mueve los dos a la vez. Sirve
   contra un host comprometido, no contra el repositorio.
3. **El unico testigo que cubre el repositorio** es la huella que el dueno
   anoto fuera de la maquina el dia que creo la clave. Este registro es lo
   que le permite comparar sin tener que clonar nada; no lo reemplaza.

## Como lo verifica un tercero

Sin confiar en el servidor, sin clonar el repositorio, sin instalar nada mas
que Node:

```
node scripts/verify-contract-api.mjs --base https://yujin.app/nac-spec/ \
  --expect-head <chain_head del registro testigo de arriba> \
  --expect-key  <key_fingerprint_sha384 del registro testigo de arriba>
```

Recalcula la cadena, vuelve a hashear **los bytes que el servidor entrego**
(no los del repositorio), comprueba la firma sobre esos bytes y compara la
cabeza y la huella contra los testigos que le pasaste. Sin esos dos
parametros el comando dice, con esas palabras, que verifico coherencia
interna y **no** procedencia.

## Los candados, probados en rojo

- `scripts/test-contract-api.mjs` -- 30 casos sobre la compuerta (productor).
- `scripts/test-contract-api-http.mjs` -- 8 casos sobre el verificador
  (consumidor), cada uno con un servidor HTTP real.

El caso que define la capa 4 esta en el segundo: un host que reescribe un
artefacto, reconstruye la cadena entera para que recompute, publica una clave
propia y firma su falsificacion con ella. **Todo cierra contra si mismo.** Lo
unico que lo detecta es un testigo que el host no controla. Hay un caso verde
al lado que corre la misma falsificacion sin testigos y la acepta: existe para
que la frase "verifique coherencia, no procedencia" no se pueda borrar en
silencio.
