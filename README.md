# Fonoteca

Tu música de YouTube, SoundCloud, Bandcamp y Spotify, reunida por artista.
App: **https://luchorcompartidos.github.io/fonoteca/** (se puede instalar en el celular y en la PC).

La biblioteca guarda **links**. Cada canción puede tener más de un link: si un tema está en Bandcamp y también en YouTube, es una sola canción con dos lugares donde escucharla.

## Qué hace

- **Agregar**: escribir un artista y elegir sus temas, pegar uno o varios links juntos, o tocar *Compartir → Fonoteca* en la app de cada plataforma (con Fonoteca instalada).
- **Editar**: en ⋮ → lápiz se cambia el link de un tema, y el tema se actualiza con lo que dice el link nuevo.
- **Perfil de cada artista**: foto, datos y links a sus páginas, que se pueden cambiar o quitar con *Editar links*; debajo, sus temas.
- **Biblioteca** por Artistas, Discos, Canciones y Etiquetas, con filtro por plataforma y búsqueda.
- **Listas** que mezclan plataformas, Favoritos, Recientes y cola.
- **Ordenar arrastrando** con ≡ en todas las pantallas (en la PC, también desde cualquier parte de la fila).
- **Elegir varios**: mantener apretado y tocar los demás (en la PC, Ctrl o Mayúsculas + clic). Sirve para temas, artistas, discos, etiquetas y listas.
- **Reproductor plegable**: el video de YouTube queda chico en una esquina y sigue sonando.
- **Cuenta opcional** (Google o mail, la misma de ANote... y LISTAS) para ver lo mismo en todos los dispositivos. Sin cuenta, todo queda en el dispositivo.

| Plataforma | Cómo suena |
|---|---|
| YouTube | Acá, con el video a la vista. La lista sigue sola. |
| SoundCloud | Acá. La lista sigue sola. |
| Bandcamp | Acá, tocando play una vez en su recuadro. Después la lista sigue sola según la duración. |
| Spotify, Deezer, Apple Music, Tidal | Se abre en su app o sitio. |

La música de las plataformas suena siempre en su reproductor oficial. Fonoteca no descarga ni extrae audio.

## Sin conexión

Un tema suena sin internet si guardás su archivo de audio: ⋮ → **Guardar para escuchar sin conexión**. El archivo lo elegís vos:

- **Bandcamp**: lo que comprás o bajás gratis viene en MP3, FLAC y otros formatos. Si baja un `.zip`, descomprimilo antes.
- **SoundCloud**: solo los temas en los que el autor habilitó la descarga.
- **YouTube y Spotify**: no permiten bajar temas para otras apps.
- **Tuyos**: grabaciones, ensayos o discos que ya tenés.

Para guardar varios juntos, elegí los temas y tocá **Guardar**: los archivos se reconocen por el nombre. Quedan solo en ese dispositivo; no van a la cuenta ni al respaldo.

## Ayudante

Es opcional y se crea una sola vez, desde la PC. Es un script gratuito en tu cuenta de Google que permite **buscar en YouTube** (hasta 100 búsquedas por día) y **leer páginas de Bandcamp** desde Fonoteca.

1. Entrá a [script.new](https://script.new) con tu cuenta de Google. Tocá «Proyecto sin título» y poné **Fonoteca ayudante**.
2. En `Código.gs`, borrá todo y pegá el contenido de [`apps-script/Codigo.gs`](https://raw.githubusercontent.com/luchorcompartidos/fonoteca/main/apps-script/Codigo.gs).
3. En la columna izquierda, **Configuración del proyecto** (⚙️): tildá **Mostrar el archivo de manifiesto «appsscript.json» en el editor**.
4. Volvé a **Editor** (`< >`), abrí `appsscript.json`, borrá todo y pegá el contenido de [`apps-script/appsscript.json`](https://raw.githubusercontent.com/luchorcompartidos/fonoteca/main/apps-script/appsscript.json). Guardá con Ctrl+S.
5. Arriba a la derecha: **Implementar → Nueva implementación → ⚙️ → Aplicación web**. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier usuario**. Tocá **Implementar**.
6. **Autorizar acceso** y elegí tu cuenta. En «Google no verificó esta app»: **Configuración avanzada → Ir a Fonoteca ayudante → Permitir**. Pide solo ver YouTube y conectarse a otros sitios.
7. Copiá la **URL de la aplicación web** (termina en `/exec`). En Fonoteca: **Ajustes → Ayudante**, pegala y tocá **Guardar y probar**. Tiene que decir «El ayudante funciona».

Si al buscar avisa que falta el servicio de YouTube: en el editor, **Servicios + → YouTube Data API v3 → Agregar**, y repetí el paso 5 desde **Gestionar implementaciones → ✏️ → Versión: Nueva versión**.

**Actualizar el script** cuando cambia `Codigo.gs`: reemplazá todo, guardá e **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**. La dirección sigue siendo la misma.

## Para desarrollar

- Sin compilación: HTML, CSS y módulos de JavaScript. En la PC: `python3 -m http.server 8080` y abrir `http://localhost:8080`.
- Pruebas: `python3 pruebas/prueba.py` (Playwright, sin usar la red).
- Versiones: `[patch]`, `[minor]` o `[major]` en el commit crea la Release (ver `ESTANDAR-VERSIONES.md` del repo home).
- Reglas de Firestore: bloque «FONOTECA» de `firestore.rules` en el repo [notas](https://github.com/luchorcompartidos/notas), que las publica solo.

Datos de artistas y discos: [Deezer](https://developers.deezer.com), Apple Music, [MusicBrainz](https://musicbrainz.org) (CC0) y [Wikidata](https://www.wikidata.org) (CC0). Letra: [Archivo](https://github.com/Omnibus-Type/Archivo), de Omnibus-Type (licencia OFL, en `fonts/OFL.txt`).
