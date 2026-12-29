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
| Última versión (Release) | v0.0.1 — 2026-12-29 |
| Se conecta con | YouTube, SoundCloud, Bandcamp y Spotify (reproductores y vistas previas oficiales); Deezer, MusicBrainz y Wikidata (datos, sin clave); Firebase **notas-pro-2026** (mismas cuentas que ANote... y LISTAS; reglas: bloque «FONOTECA» de `firestore.rules` del repo notas, marca 1); ayudante opcional en Apps Script |
| Dispositivos viejos (Android 5/6) | No aplica (sin APK) |
| Guías del repo home que aplican | ESTANDAR-VERSIONES.md; de GUIA-TECNICA.md: «Entorno de Claude para probar», «Firebase: reglas publicadas solas», «Web instalable (PWA)» (solo si la tarea toca ese tema) |

## 2. Etapa actual
**Etapa 1 — Primera versión completa (v0.0.1)**
- Objetivo: juntar música de un artista aunque esté en plataformas distintas, armar listas mixtas y reproducirlas.
- En curso: nada a medio hacer en el código. Falta crear el ayudante y la prueba del usuario.

## 3. Pendientes (en orden: el primero es la próxima tarea)
1. Prueba del usuario de **v0.0.1**. Primero crear el ayudante (README, «Ayudante») y pegar su dirección en Ajustes. Listo cuando:
   - **Links**: pegar juntos un link de YouTube, uno de SoundCloud, uno de Bandcamp y uno de Spotify; cada uno aparece con su título, y el artista y el disco se pueden corregir antes de agregar.
   - **Compartir** (celular, con la app instalada): en YouTube, Spotify o Bandcamp, Compartir → Fonoteca abre Agregar con el link leído.
   - **Buscar un artista**: muestra sus páginas oficiales; en YouTube, SoundCloud y Bandcamp se eligen temas y van a Biblioteca o a una lista.
   - **Lista mixta**: YouTube y SoundCloud siguen solos; en Bandcamp se toca play una vez y después sigue sola; Spotify se abre en Spotify.
   - **Cuenta**: entrar con Google en la PC y en el celular muestra la misma biblioteca.
2. Sumar la fila de Fonoteca a la pestaña «Accesos» de Mi Panel (la carga el usuario): Nombre `Fonoteca`, URL `https://luchorcompartidos.github.io/fonoteca/`, Icono `https://luchorcompartidos.github.io/fonoteca/icons/icono.svg`, Activo `SI`.
3. Con la dirección del ayudante ya probada, dejarla fija en el código (como `TMDB_URL_FIJA` en Cinemateca), así no hay que pegarla en cada dispositivo sin cuenta.
4. Ideas (solo si se piden): botón «Agregar a Fonoteca» en Museeker y Subsuelo (alcanza con abrir `…/fonoteca/?compartido_texto=<link>`), temas de Reproductor (Google Drive) dentro de las listas, APK, más plataformas que suenen acá (Vimeo, Mixcloud).
- Límites conocidos: Bandcamp no avisa cuándo termina un tema: se calcula con la duración desde el toque, así que si se adelanta o se pausa hay que tocar Siguiente. Los perfiles de SoundCloud muestran los temas que informa su reproductor (los más recientes). Sin ayudante no hay búsqueda en YouTube ni lectura de páginas de Bandcamp (se agrega por link o con el código «Share / Embed»); los videos del canal oficial de YouTube sí se ven, salvo que el canal no lo permita (caso Winona Riders). Recientes y la cola son de cada dispositivo.

## 4. Decisiones vigentes
- 2026-12-29 La unidad es la **canción**, no el link: cada una tiene uno o más links y suena el primero según el orden de Ajustes, o el que se elija en el tema. Agregar un tema que ya está (mismo artista y título, sin tildes ni mayúsculas) le suma el link. Si un link falla, se marca y se prueba otro.
- 2026-12-29 WebApp aparte y no una fuente más de Reproductor: los reproductores de las plataformas son piezas web. De Reproductor se toma el diseño (Favoritas arriba, órdenes, arrastrar con ≡, lo que suena señalado solo en su pantalla de origen, mantener apretado, selección múltiple), no el código.
- 2026-12-29 **Spotify solo por link** (se abre en Spotify), sin API ni reproductor incrustado: sus condiciones no permiten combinarlo con audio de otros servicios (Widget Terms IV.2.f y Developer Policy III.5, vigente desde 2027-01-07). El título y la portada salen de su vista previa pública (oEmbed); como no dice el artista, la app propone los que tienen un tema con ese título en Deezer. No usar el Client ID de Subsuelo acá.
- 2026-12-29 No se extrae audio de ninguna plataforma. YouTube va siempre a la vista (mínimo 200 × 200 px) y no suena en segundo plano: son sus reglas. Con un video sonando, el celular no apaga la pantalla (Wake Lock).
- 2026-12-29 Páginas oficiales de un artista: Wikidata por su número de Deezer (no confunde homónimos) y MusicBrainz por nombre, en cola y con reintentos (responde 503 seguido). Disco, año, portada y duración: catálogo de Deezer, solo si coinciden artista y título; entre varios discos, el más antiguo del propio artista (ni compilados ni simples).
- 2026-12-29 Ayudante (Apps Script) para lo que el navegador no puede: buscar en YouTube con su servicio avanzado (sin claves en el código, 100 búsquedas por día; ver un canal no gasta búsquedas) y leer páginas de Bandcamp. Lista cerrada de pedidos, solo lectura, y nunca devuelve archivos de audio.
- 2026-12-29 Funciona sin cuenta (IndexedDB). Con cuenta, Firestore `fonoteca_app/{uid}/partes/{c0…c7, l, aj}`: cada canción es un texto JSON dentro del mapa `x` de su parte (pocas lecturas al abrir y sin choques entre dispositivos). La sesión es propia (`initializeApp(…, "fonoteca")`): salir acá no cierra ANote... ni LISTAS.
- 2026-12-29 Estética: el lomo de cada tema muestra de qué plataformas sale; azul tinta y amarillo etiqueta; letra Archivo (incluida en `fonts/`).

## 5. Datos técnicos de esta app
- Archivos principales: `app.js` (pantallas y acciones: `VISTAS`, `A`, `ENVIAR`), `fuentes.js` (reconocer links y consultas), `reproductor.js` (cola y reproductores), `guardado.js` (datos, cuenta y nube), `bd.js` (IndexedDB), `styles.css`, `index.html` (con el bloque de versión), `sw.js`, `apps-script/`.
- Configuración / servicios: `firebase-config.js` (app web de ANote...); `REGLAS_VER` en `guardado.js` va junto con el bloque de reglas del repo notas (se publican solas desde ahí).
- Cómo se publica: push a `main` → GitHub Pages (Deploy from a branch, `main` / raíz). `release.yml` crea tag y Release.
- Cómo se prueba: `python3 pruebas/prueba.py [carpeta de capturas]` (Playwright, con todas las plataformas simuladas). Lo real se prueba en la dirección publicada: el 2026-12-29 se comprobó ahí YouTube → SoundCloud → Bandcamp encadenados, la lectura de links de las cuatro plataformas y la búsqueda de artistas. Sin probar todavía: ayudante, inicio con Google y Compartir desde el celular.
- Releases: según `ESTANDAR-VERSIONES.md` del repo home (`[major]` / `[minor]` / `[patch]` / `[skip release]` en el commit; cambios que no tocan la app van sin release).
