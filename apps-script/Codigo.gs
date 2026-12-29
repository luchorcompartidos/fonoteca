/**
 * Fonoteca — ayudante (Google Apps Script)
 *
 * Hace dos cosas que el navegador no puede hacer solo:
 *   1) buscar en YouTube, con el servicio avanzado «YouTube Data API v3» (sin claves en el código);
 *   2) leer los datos públicos de una página de Bandcamp: título, disco, temas y el número que pide su reproductor oficial.
 * Solo lectura y lista cerrada de pedidos. No guarda datos tuyos y nunca devuelve archivos de audio.
 *
 * Puesta en marcha: ver «Ayudante» en el README del repo luchorcompartidos/fonoteca.
 *   Servicios + → YouTube Data API v3 → Agregar
 *   Implementar → Nueva implementación → Aplicación web · Ejecutar como: Yo · Acceso: Cualquier usuario
 */
const VERSION = 1;
const CACHE_SEG = 21600;   // 6 horas: repetir una búsqueda no gasta cupo
const PEDIDOS = { yt: buscarYT, ytl: listaYT, bc: bandcamp, corto: linkCorto };

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    const hacer = PEDIDOS[p.a];
    if (!hacer) return salida({ ok: true, app: "fonoteca", v: VERSION, yt: typeof YouTube !== "undefined" });
    const huella = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, VERSION + JSON.stringify([p.a, p.q, p.p, p.l, p.c, p.u]));
    const clave = "f" + Utilities.base64EncodeWebSafe(huella);
    const cache = CacheService.getScriptCache(), guardado = cache.get(clave);
    if (guardado) return texto(guardado);
    const r = JSON.stringify(Object.assign({ ok: true }, hacer(p)));
    if (r.length < 90000) cache.put(clave, r, CACHE_SEG);
    return texto(r);
  } catch (err) {
    const m = String((err && err.message) || err);
    return salida({ ok: false, error: /quota|cuota/i.test(m) ? "YouTube llegó a su límite de búsquedas de hoy (100 por día). Se renueva mañana." : m.slice(0, 200) });
  }
}
function texto(t) { return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.JSON); }
function salida(o) { return texto(JSON.stringify(o)); }

/* ---------- YouTube ---------- */
function hayYT() { if (typeof YouTube === "undefined") throw new Error("Al ayudante le falta el servicio «YouTube Data API v3»: agregalo en Servicios +."); }

// q = texto, p = página siguiente
function buscarYT(p) {
  hayYT();
  const q = String(p.q || "").trim().slice(0, 120);
  if (!q) throw new Error("Falta el texto a buscar.");
  const op = { q: q, type: "video", maxResults: 25, videoEmbeddable: "true", regionCode: "AR" };
  if (p.p) op.pageToken = p.p;
  const r = YouTube.Search.list("snippet", op);
  return { sig: r.nextPageToken || "", items: conDuracion((r.items || []).map(x => ({ id: x.id.videoId, t: x.snippet.title, ch: x.snippet.channelTitle }))) };
}

// l = lista, o c = canal (UC…, @nombre o nombre de usuario): devuelve los videos subidos. No gasta búsquedas.
function listaYT(p) {
  hayYT();
  let l = String(p.l || ""), nombre = "";
  if (!l) {
    const c = String(p.c || "").replace(/^(c|user)\//, "");
    const r = YouTube.Channels.list("contentDetails,snippet", /^UC[\w-]{22}$/.test(c) ? { id: c } : c[0] === "@" ? { forHandle: c } : { forUsername: c });
    const canal = (r.items || [])[0];
    if (!canal) throw new Error("No encontré ese canal de YouTube.");
    l = canal.contentDetails.relatedPlaylists.uploads; nombre = canal.snippet.title;
  }
  const op = { playlistId: l, maxResults: 50 };
  if (p.p) op.pageToken = p.p;
  const r = YouTube.PlaylistItems.list("snippet,contentDetails", op);
  const items = (r.items || []).filter(x => x.snippet.title !== "Private video" && x.snippet.title !== "Deleted video")
    .map(x => ({ id: x.contentDetails.videoId, t: x.snippet.title, ch: x.snippet.videoOwnerChannelTitle || nombre }));
  return { sig: r.nextPageToken || "", canal: nombre, items: conDuracion(items) };
}
function conDuracion(items) {
  if (!items.length) return items;
  const dur = {};
  (YouTube.Videos.list("contentDetails", { id: items.map(x => x.id).join(",") }).items || []).forEach(v => {
    const m = v.contentDetails.duration.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || [];
    dur[v.id] = (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
  });
  return items.map(x => Object.assign(x, { dur: dur[x.id] || 0 }));
}

/* ---------- Bandcamp ---------- */
function traer(url, seguir) {
  return UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: seguir !== false });
}
function sinCodigos(s) {
  return String(s || "").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}
const tapa = id => id ? "https://f4.bcbits.com/img/a" + ("0000000000" + id).slice(-10) + "_2.jpg" : "";

// u = página de un tema, un disco o un artista en …bandcamp.com
function bandcamp(p) {
  const m = String(p.u || "").match(/^https:\/\/([a-z0-9-]+\.bandcamp\.com)(\/(?:track|album)\/[^\/?#]+)?/i);
  if (!m) throw new Error("Ese link no es de una página de Bandcamp.");
  const base = "https://" + m[1].toLowerCase(), r = traer(base + (m[2] || "/music"));
  if (r.getResponseCode() === 404) throw new Error("Esa página de Bandcamp no existe.");
  if (r.getResponseCode() !== 200) throw new Error("Bandcamp no respondió (" + r.getResponseCode() + ").");
  return leerBandcamp(r.getContentText(), base);
}
function leerBandcamp(html, base) {
  const abs = h => /^https?:/.test(h || "") ? h : base + (h || "");
  const crudo = html.match(/data-tralbum="([^"]*)"/), j = crudo ? JSON.parse(sinCodigos(crudo[1])) : null;
  if (j && j.current && j.id) {   // un tema o un disco (un artista con un solo disco también cae acá); la página del artista lo trae vacío
    const disco = j.item_type === "album";
    const temas = (j.trackinfo || []).filter(x => x.track_id).map(x => ({
      id: x.track_id, n: x.track_num || 0, t: x.title, a: x.artist || "", dur: Math.round(x.duration || 0), u: abs(x.title_link), suena: !!x.streaming
    }));
    const anio = ((j.album_release_date || j.current.release_date || "").match(/\b(19|20)\d\d\b/) || [""])[0];
    const enDisco = html.match(/<span class="fromAlbum">([^<]*)<\/span>/);
    return { tipo: disco ? "d" : "c", id: j.id, t: j.current.title, a: j.artist, img: tapa(j.art_id), anio: anio, u: abs(j.url),
      al: disco ? j.id : (j.current.album_id || 0), disco: disco ? j.current.title : enDisco ? sinCodigos(enDisco[1]).trim() : "", temas: temas };
  }
  const nombre = html.match(/<meta property="og:title" content="([^"]*)"/), items = [], vistos = {};
  (html.match(/<li[^>]*class="music-grid-item[\s\S]*?<\/li>/g) || []).forEach(li => {
    const h = li.match(/href="([^"]+)"/), t = li.match(/<p class="title">([\s\S]*?)<\/p>/), i = li.match(/data-item-id="(album|track)-(\d+)"/);
    const img = li.match(/(?:data-original|src)="(https:\/\/f4\.bcbits\.com[^"]+)"/);
    if (!h || !t || !i || vistos[i[2]]) return;
    vistos[i[2]] = 1;
    const otro = t[1].match(/<span class="artist-override">([\s\S]*?)<\/span>/);
    items.push({ tipo: i[1] === "album" ? "d" : "c", id: +i[2], u: abs(sinCodigos(h[1])).split("?")[0], img: img ? img[1] : "",
      t: limpio(t[1].replace(/<br[\s\S]*$/, "")), a: otro ? limpio(otro[1]) : "" });
  });
  const mas = html.match(/id="music-grid"[^>]*data-client-items="([^"]*)"/);
  if (mas) JSON.parse(sinCodigos(mas[1])).forEach(x => {
    if (vistos[x.id]) return;
    vistos[x.id] = 1;
    items.push({ tipo: x.type === "album" ? "d" : "c", id: x.id, u: abs(x.page_url).split("?")[0], img: tapa(x.art_id), t: x.title, a: x.artist || "" });
  });
  return { tipo: "a", a: nombre ? limpio(nombre[1]) : "", u: base + "/", items: items };
}
const limpio = s => sinCodigos(String(s).replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim();

/* ---------- Links cortos de «Compartir» ---------- */
const CORTOS = /^https:\/\/(on\.soundcloud\.com|soundcloud\.app\.goo\.gl|spotify\.link|link\.deezer\.com|deezer\.page\.link)\//;
function linkCorto(p) {
  let u = String(p.u || "");
  if (!CORTOS.test(u)) throw new Error("Ese link corto no se reconoce.");
  for (let i = 0; i < 5 && CORTOS.test(u); i++) {
    const h = traer(u, false).getAllHeaders(), va = h.Location || h.location;
    if (!va) break;
    u = String(va);
  }
  if (CORTOS.test(u)) throw new Error("No pude abrir ese link corto.");
  return { u: u.split("?")[0] };
}
