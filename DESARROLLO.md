# DESARROLLO — Fonoteca

> Se carga solo en cada chat (lo importa `CLAUDE.md`). Por eso: **corto**, idealmente menos de una página.
> Solo lo vigente: ficha, etapa, pendientes y decisiones que siguen en pie. Lo terminado y el historial van a `CHANGELOG.md` (no se lee salvo necesidad).
> Lecciones que sirven para otras apps: `plantilla/GUIA-TECNICA.md` del repo home, no acá.

---

## 1. Ficha rápida
| Campo | Valor |
|---|---|
| App | Fonoteca (biblioteca de links de música de varias plataformas, reunidos por artista) |
| Repo | luchorcompartidos/fonoteca |
| URL publicada | https://luchorcompartidos.github.io/fonoteca/ |
| Tipo | Web HTML instalable (PWA), para celular y PC |
| Estado | Prototipo |
| Última versión (Release) | v0.0.5 — 2026-12-29 |
| Se conecta con | YouTube, SoundCloud, Bandcamp y Spotify (reproductores y vistas previas oficiales); Deezer, Apple Music, MusicBrainz y Wikidata (datos, sin clave); Firebase **notas-pro-2026** (mismas cuentas que ANote... y LISTAS; reglas: bloque «FONOTECA» de `firestore.rules` del repo notas, marca 1); ayudante opcional en Apps Script |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; de GUIA-TECNICA.md: «Entorno de Claude para probar», «Firebase: reglas publicadas solas», «Web instalable (PWA)», «Reproductores de música incrustados» (solo si la tarea toca ese tema) |

## 2. Etapa actual
**Etapa 1 — Primera versión en uso (v0.0.5)**
- Objetivo: juntar música de un artista aunque esté en plataformas distintas, armar listas mixtas y reproducirlas.
- En curso: nada a medio hacer en el código. Falta la prueba del usuario de la v0.0.5 y crear el ayudante.

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Prueba del usuario de **v0.0.5** (incluye lo de la v0.0.3 y la v0.0.4), en el celular y en la PC. Listo cuando:
   - **Perfil de un artista**: foto, datos y links arriba, temas debajo; «Editar links» (cambiar, quitar, volver a buscar) y que se vea igual en el otro equipo con la misma cuenta; «Volver» desde «Buscar más» regresa al perfil.
   - **Buscar**: «Cron» aparece primero, con su último disco; al entrar, las pestañas van Spotify, YouTube, Bandcamp y SoundCloud, y el resultado de «Leer» se entiende.
   - **Editar un link** (⋮ → lápiz), desde la Biblioteca y desde una lista: el tema se actualiza.
   - **YouTube plegado**: sigue sonando con el video chico en la esquina elegida, y la «x» lo cierra.
   - **Arrastrar con ≡** en Artistas, Discos, Canciones, Etiquetas y adentro de un artista; **mantener apretado** para elegir varios.
   - **Sin conexión**: guardar el archivo de un tema y escucharlo en modo avión, también con la pantalla apagada.
2. Crear el ayudante (README, «Ayudante») y probar lo que depende de él: buscar en YouTube y leer páginas de Bandcamp. Con la dirección ya probada, dejarla fija en el código (como `TMDB_URL_FIJA` en Cinemateca).
3. Sin confirmar desde la v0.0.1: Compartir → Fonoteca en el celular, y entrar con Google en dos equipos y ver la misma biblioteca (y el mismo orden a mano).
4. Sumar la fila de Fonoteca a la pestaña «Accesos» de Mi Panel (la carga el usuario): Nombre `Fonoteca`, URL `https://luchorcompartidos.github.io/fonoteca/`, Icono `https://luchorcompartidos.github.io/fonoteca/icons/icono.svg`, Activo `SI`.
5. Ideas (solo si se piden): abrir los .zip de Bandcamp al guardar sin conexión, botón «Agregar a Fonoteca» en Museeker y Subsuelo (alcanza con abrir `…/fonoteca/?compartido_texto=<link>`), temas de Reproductor (Google Drive) dentro de las listas, APK, más plataformas que suenen acá (Vimeo, Mixcloud).
- Límites conocidos: Bandcamp no avisa cuándo termina un tema: se calcula con la duración desde el toque (con el archivo guardado no pasa). Los perfiles de SoundCloud muestran los temas que informa su reproductor. Sin ayudante no hay búsqueda en YouTube ni lectura de páginas de Bandcamp. Las páginas oficiales pueden tardar unos 20 s: MusicBrainz responde ocupado. Recientes, la cola y los archivos guardados son de cada dispositivo.

## 4. Decisiones vigentes
- La unidad es la **canción**, no el link: cada una tiene uno o más links y suena el primero según el orden de Ajustes, o el que se elija. Agregar un tema que ya está (mismo artista y título) le suma el link. Si un link falla, se marca y se prueba otro. Al **editar** un link se vuelve a leer: si era el único, cambia todo el tema; si hay más, se pregunta.
- WebApp aparte y no una fuente más de Reproductor: los reproductores de las plataformas son piezas web. De Reproductor se toma el diseño, no el código.
- **Spotify solo por link**, sin API ni reproductor incrustado: sus condiciones no permiten combinarlo con audio de otros servicios (Widget Terms IV.2.f y Developer Policy III.5, vigente desde 2027-01-07). Su vista previa (oEmbed) da título y portada, no el artista: se confirma con Deezer o se pregunta. No usar el Client ID de Subsuelo acá.
- No se extrae audio de ninguna plataforma. **YouTube va siempre a la vista** (mínimo 200 × 200 px): son sus reglas. Por eso, plegado, el video queda flotando en una esquina en ese tamaño, con el marco arriba y nunca encima. En el celular se pliega solo mientras se eligen varios.
- **Sin conexión** (2026-12-29): solo con archivos propios, que elige la persona (`sinconexion.js`, base `fonoteca_audio`). Bandcamp entrega archivos; YouTube, Spotify y SoundCloud no permiten copiar a otras apps. El archivo le gana al link, queda en el dispositivo y no va a la nube ni al respaldo.
- **Artistas**: Deezer manda hasta 300 parecidos con los nombres exactos en cualquier puesto (Cron: 99 y 101), así que se piden todos y se ordenan acá; si nadie se llama igual, se suma Apple Music. Deezer ya no entiende búsquedas por campo (`artist:"…"` vuelve vacío): se busca suelto y se comparan los nombres. Con homónimos, las páginas oficiales salen solo de datos que identifican (número de Deezer o una página conocida, en Wikidata y MusicBrainz); si no alcanza, se pregunta y se recuerda (`D.p`).
- **Encabezado del artista** (2026-12-29, pedido del usuario): el mismo en el perfil y en Buscar (`cabArtista`, `BU`, `preparar`), así pasar de uno a otro no busca de nuevo. Las barras de colores se conservan chicas (qué plataformas tienen *sus* temas); sin foto o con tocayos sin elegir, grandes.
- **Links del artista**: lo elegido a mano (`sabido`, `D.p`: cuál es, páginas y las que quitó) le gana siempre a lo que encuentra la app, incluido un `@nombre` de YouTube. Va con la cuenta (parte `aj`, claves que empiezan con `p`) y el respaldo. Lo que encuentra la app queda en el dispositivo 14 días (`fichas`). Editar links no toca los temas guardados. Cambiar el de Deezer cambia cuál artista es.
- **YouTube con `@nombre`, sin ayudante** (2026-12-29, `idsDeCanal`): el reproductor solo lista por ID (UC…) o por nombre de usuario antiguo (`listType=user_uploads`). Se prueba el canal que encontró la app y después el nombre como usuario antiguo, y **siempre se comprueba** de quién son los videos (`author_url` de oEmbed): «MrBeast» como usuario es de otra persona. De 13 nombres reales anduvieron 3. Se acepta pegar el ID solo.
- **Volver** en Buscar lleva a la pantalla de la que se vino (`BU.vuelve`); al abrir directo, al perfil si tiene temas y si no a Agregar.
- Disco, año, portada y duración: Deezer, solo si coinciden artista y título; entre varios discos, el más antiguo del propio artista (ni compilados ni simples).
- **Orden en pantalla** (pedido del usuario): Spotify, YouTube, Bandcamp, SoundCloud (`ORDEN`). Es distinto de cuál suena primero (`ORDEN_SUENA`: lo que suena acá).
- **Orden a mano**: cada pantalla guarda su lista de claves (`D.o`) y «Manual» se suma a las otras formas de ordenar. Recientes y los resultados de búsqueda no se ordenan a mano.
- **Mantener apretado = elegir** (antes abría las opciones, que quedan en ⋮ y en el botón derecho). En la PC, Ctrl o Mayúsculas + clic.
- Ayudante (Apps Script) para lo que el navegador no puede: buscar en YouTube (100 por día; ver un canal no gasta) y leer páginas de Bandcamp. Lista cerrada de pedidos, solo lectura, y nunca devuelve archivos de audio.
- Funciona sin cuenta (IndexedDB). Con cuenta, Firestore `fonoteca_app/{uid}/partes/{c0…c7, l, aj}`: cada canción es un texto JSON dentro del mapa `x` de su parte; los órdenes a mano van en `aj`. La sesión es propia (`initializeApp(…, "fonoteca")`).
- Estética: el lomo de cada tema muestra de qué plataformas sale; azul tinta y amarillo etiqueta; letra Archivo (incluida en `fonts/`).

## 5. Datos técnicos de esta app
- Archivos principales: `app.js` (pantallas y acciones: `VISTAS`, `A`, `ENVIAR`), `fuentes.js` (reconocer links y consultas), `reproductor.js` (cola y reproductores), `sinconexion.js` (archivos propios), `guardado.js` (datos, cuenta y nube), `bd.js` (IndexedDB), `styles.css`, `index.html` (con el bloque de versión), `sw.js`, `apps-script/`.
- Mensajes al leer links: `mensaje({ t, que, hacer })` debajo del cuadro; los errores de `fuentes.js` traen las dos partes (`falla(que, hacer)`).
- Configuración / servicios: `firebase-config.js` (app web de ANote...); `REGLAS_VER` en `guardado.js` va junto con el bloque de reglas del repo notas (se publican solas desde ahí).
- Cómo se publica: push a `main` → GitHub Pages (Deploy from a branch, `main` / raíz). `release.yml` crea tag y Release.
- Cómo se prueba: `python3 pruebas/prueba.py [carpeta de capturas]` (Playwright, 127 controles, con todas las plataformas simuladas). Con los servicios reales: copia temporal en `pruebas/proxima/` (commit `[skip release]`) y navegador integrado; así se probaron el 2026-12-29 Cron, los links de Spotify, YouTube plegado y los perfiles de SoundCloud y YouTube.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit; cambios que no tocan la app van sin release).
