// Fonoteca — fuentes: reconoce links y consulta datos públicos (sin claves).
// YouTube, SoundCloud y Spotify responden solos al navegador; Bandcamp y la búsqueda en YouTube pasan por el ayudante
// (apps-script/Codigo.gs), que es opcional: sin él, esos links se agregan igual con menos datos.

import { kv } from "./bd.js";

const E = encodeURIComponent;
const DIA = 86400000;

// modo: dentro = suena en la app y avisa al terminar · toque = suena en la app, pero el play se toca en su reproductor · afuera = se abre en su sitio
export const PLAT = {
  sp: { n: "Spotify", modo: "afuera" },
  yt: { n: "YouTube", modo: "dentro" },
  bc: { n: "Bandcamp", modo: "toque" },
  sc: { n: "SoundCloud", modo: "dentro" },
  dz: { n: "Deezer", modo: "afuera" },
  am: { n: "Apple Music", modo: "afuera" },
  td: { n: "Tidal", modo: "afuera" },
  ot: { n: "Otro sitio", modo: "afuera" },
  ar: { n: "Archivo guardado", modo: "dentro" },   // no es un link: el archivo propio de este dispositivo (sinconexion.js)
};
export const ORDEN = Object.keys(PLAT).filter((p) => p !== "ar");             // en qué orden se muestran
export const ORDEN_SUENA = ["yt", "sc", "bc", "sp", "dz", "am", "td", "ot"];   // cuál suena si hay varias: primero lo que suena acá

/* ====================== Textos ====================== */

export const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/&/g, " y ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// "The Beatles" y "Beatles", "Él Mató" y "El Mató": misma clave
export const normArtista = (s) => norm(s).replace(/^(the|los|las|el|la) (?=.)/, "");
export const clave = (a, t) => normArtista(a) + "|" + norm(t);

const caja = document.createElement("textarea");
export const sinCodigos = (s) => { caja.innerHTML = String(s ?? ""); return caja.value; };

const RUIDO = /\b(official|oficial|video|videoclip|clip|lyrics?|letra|visuali[sz]er|audio|hd|hq|4k|mv|remaster\w*|full album|disco completo)\b/i;
const VERSION = /\b(vivo|live|ac[uú]stic\w*|demo|remix|session|sesi[oó]n|ensayo|cover)\b/i;

// Saca "(Video oficial)", "[HD]"… y conserva lo que distingue a la versión: "(En vivo)", "(Demo)"
export function limpiarTitulo(t) {
  let s = sinCodigos(t).replace(/\s*[[(【]([^\])】]*)[\])】]/g, (todo, x) => (RUIDO.test(x) && !VERSION.test(x) ? "" : todo));
  s = s.replace(/\s*[-–—|·:]\s*(official (music )?(video|audio)|(video ?clip|video|audio)( ?oficial)?|lyric video|video lyric|full album|disco completo|visuali[sz]er)\s*$/i, "");
  s = s.replace(/\s+(official (music )?video|video ?clip oficial|video oficial|audio oficial)\s*$/i, "");
  return s.replace(/\s{2,}/g, " ").replace(/^["“«](.*)["”»]$/, "$1").trim() || sinCodigos(t).trim();
}

const canalLimpio = (c) => sinCodigos(c).replace(/\s*-\s*topic$/i, "").replace(/vevo$/i, "").replace(/\s*\b(oficial|official)( channel)?$/i, "").trim();

// "Artista - Tema (Video oficial)" → artista y tema. Si se conoce el artista, decide de qué lado está.
export function partirTitulo(titulo, canal = "", artista = "") {
  const t = limpiarTitulo(titulo), topic = /\s-\stopic$/i.test(canal);
  if (topic) return { a: artista || canalLimpio(canal), t };
  const m = t.match(/^(.+?)\s+[-–—|]\s+(.+)$/) || t.match(/^(.+?)\s+["“«](.+)["”»]/);
  if (m) {
    const izq = m[1].trim(), der = limpiarTitulo(m[2]);
    if (artista) {
      const n = normArtista(artista);
      if (normArtista(izq).includes(n)) return { a: artista, t: der };
      if (normArtista(der).includes(n)) return { a: artista, t: izq };
      return { a: artista, t };
    }
    return { a: izq, t: der };
  }
  return { a: artista || canalLimpio(canal), t };
}

/* ====================== Links ====================== */

// Un link: { p: plataforma, k: "c" canción | "d" disco o lista | "a" artista | "?" otra página de esa plataforma, id, u: dirección }
export function leerLink(crudo) {
  const s = String(crudo ?? "").trim();
  let m = s.match(/^spotify:(track|album|playlist|artist):([A-Za-z0-9]+)/);
  if (m) return spotify(m[1], m[2]);
  if (/^UC[\w-]{22}$/.test(s)) return leerLink("https://www.youtube.com/channel/" + s);   // lo que da «Copiar ID del canal» en YouTube
  let u;
  try { u = new URL(/^https?:/i.test(s) ? s : "https://" + s); } catch { return null; }
  const host = u.hostname.toLowerCase(), h = host.replace(/^(www|m|music)\./, ""), p = decodeURIComponent(u.pathname), q = u.searchParams;
  if (!host.includes(".")) return null;

  const otra = (pl) => ({ p: pl, k: "?", u: u.href });
  if (h === "youtu.be") return youtube(p.slice(1, 12)) || otra("yt");
  if (h === "youtube.com" || h === "youtube-nocookie.com") {
    if (q.get("v")) return youtube(q.get("v")) || otra("yt");
    if ((m = p.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/))) return youtube(m[1]);
    if (q.get("list")) return { p: "yt", k: "d", id: q.get("list"), u: "https://www.youtube.com/playlist?list=" + q.get("list") };
    if ((m = p.match(/^\/channel\/(UC[\w-]{22})/))) return { p: "yt", k: "a", id: m[1], u: "https://www.youtube.com/channel/" + m[1] };
    if ((m = p.match(/^\/(@[^/]+|c\/[^/]+|user\/[^/]+)/))) return { p: "yt", k: "a", id: m[1], u: "https://www.youtube.com/" + m[1] };
    return otra("yt");
  }
  if (host === "w.soundcloud.com") return leerLink(q.get("url") || "");
  if (host === "api.soundcloud.com" && (m = p.match(/^\/(tracks|playlists|users)\/(?:soundcloud:\w+:)?(\d+)/)))
    return { p: "sc", k: { tracks: "c", playlists: "d", users: "a" }[m[1]], id: +m[2], u: `https://api.soundcloud.com/${m[1]}/${m[2]}` };
  if (host === "on.soundcloud.com" || host === "soundcloud.app.goo.gl") return { p: "sc", k: "c", u: u.origin + u.pathname, corto: true };
  if (h === "soundcloud.com") {
    const x = p.split("/").filter(Boolean);
    if (!x.length || /^(discover|search|you|upload|charts|pages|terms-of-use|stream)$/.test(x[0])) return otra("sc");
    if (x.length === 1 || (x.length === 2 && /^(tracks|albums|sets|popular-tracks|reposts|likes|followers|following)$/.test(x[1])))
      return { p: "sc", k: "a", u: "https://soundcloud.com/" + x[0] };
    return { p: "sc", k: x[1] === "sets" ? "d" : "c", u: "https://soundcloud.com/" + x.slice(0, 4).join("/") };
  }
  if (host === "bandcamp.com" && p.startsWith("/EmbeddedPlayer")) {
    const al = (p.match(/album=(\d+)/) || [])[1], tr = (p.match(/track=(\d+)/) || [])[1];
    const e = tr ? "track=" + tr : "album=" + al;
    return tr || al ? { p: "bc", k: tr ? "c" : "d", id: +(tr || al), u: `https://bandcamp.com/EmbeddedPlayer/${e}/size=large/` } : otra("bc");
  }
  if (h === "bandcamp.com") return otra("bc");
  if (host.endsWith(".bandcamp.com") && !/^(daily|get)\./.test(host)) {
    if ((m = p.match(/^\/(track|album)\/([^/]+)/))) return { p: "bc", k: m[1] === "track" ? "c" : "d", u: `https://${host}/${m[1]}/${m[2]}` };
    return { p: "bc", k: "a", u: `https://${host}/` };
  }
  if (host === "open.spotify.com" && (m = p.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|artist)\/([A-Za-z0-9]+)/))) return spotify(m[1], m[2]);
  if (host === "open.spotify.com") return otra("sp");
  if (host === "spotify.link" || host === "spotify.app.link") return { p: "sp", k: "c", u: u.origin + u.pathname, corto: true };
  if (h === "deezer.com" && (m = p.match(/\/(track|album|playlist|artist)\/(\d+)/)))
    return { p: "dz", k: { track: "c", album: "d", playlist: "d", artist: "a" }[m[1]], id: +m[2], u: `https://www.deezer.com/${m[1]}/${m[2]}` };
  if (host === "link.deezer.com" || host === "deezer.page.link") return { p: "dz", k: "c", u: u.origin + u.pathname, corto: true };
  if (host === "music.apple.com" && (m = p.match(/^\/(\w\w)\/(album|song|artist|playlist)\/(?:[^/]+\/)?([\w.-]+)/))) {
    const tema = q.get("i") || (m[2] === "song" ? m[3] : "");
    return { p: "am", k: tema ? "c" : m[2] === "artist" ? "a" : "d", id: tema || m[3], u: u.origin + u.pathname + (q.get("i") ? "?i=" + q.get("i") : "") };
  }
  if ((h === "tidal.com" || h === "listen.tidal.com") && (m = p.match(/\/(track|album|artist|playlist)\/([\w-]+)/)))
    return { p: "td", k: { track: "c", album: "d", playlist: "d", artist: "a" }[m[1]], id: m[2], u: `https://tidal.com/browse/${m[1]}/${m[2]}` };
  return { p: "ot", k: "c", u: u.href };
}
const youtube = (id) => (/^[\w-]{11}$/.test(id) ? { p: "yt", k: "c", id, u: "https://www.youtube.com/watch?v=" + id } : null);
const spotify = (tipo, id) => ({ p: "sp", k: { track: "c", album: "d", playlist: "d", artist: "a" }[tipo], id, u: `https://open.spotify.com/${tipo}/${id}` });

export const claveLink = (l) => `${l.p}:${l.k}:${l.id || l.u}`;
export const mismoLink = (a, b) => a.p === b.p && a.k === b.k && ((!!a.id && String(a.id) === String(b.id)) || (!!a.u && a.u === b.u));

// Todos los links de un texto suelto. El código «Insertar» de Bandcamp además trae número, título y artista.
export function extraerLinks(texto) {
  const out = [];
  const sumar = (l) => { if (l && !out.some((x) => mismoLink(x, l))) out.push(l); };
  let t = String(texto ?? "").replace(/<iframe[\s\S]*?(?:<\/iframe>|$)/gi, (cod) => {
    const l = leerLink(sinCodigos((cod.match(/src=["']([^"']+)["']/i) || [])[1] || ""));
    const a = cod.match(/<a href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (l && a) {
      const x = leerLink(sinCodigos(a[1])), txt = sinCodigos(a[2]), de = txt.match(/^([\s\S]+),? by ([\s\S]+)$/) || txt.match(/^([\s\S]+) de ([\s\S]+)$/);
      if (l.p === "bc" && x && x.p === "bc") l.u = x.u;
      if (l.p === "bc" && de) { l.t = de[1].trim(); l.a = de[2].trim(); }
    }
    sumar(l);
    return " ";
  });
  const re = /spotify:(?:track|album|playlist|artist):[A-Za-z0-9]+|(?<![\w/=-])UC[\w-]{22}(?![\w-])|https?:\/\/[^\s<>"'«»“”]+|(?:[\w-]+\.)*(?:youtube\.com|youtu\.be|spotify\.com|soundcloud\.com|bandcamp\.com|deezer\.com|tidal\.com)\/[^\s<>"'«»“”]+/gi;
  for (const m of t.matchAll(re)) sumar(leerLink(m[0].replace(/[),.;!?]+$/, "")));
  return out;
}
export const pareceLink = (t) => /(^|\s)(https?:|www\.)|\.(com|be|link)\//i.test(String(t ?? ""));

/* ====================== Pedidos y caché ====================== */

// Un error que se entiende: qué pasó (message) y qué se puede hacer (hacer)
export const falla = (que, hacer = "") => Object.assign(new Error(que), { hacer });
const sinRed = () => navigator.onLine === false;
const SIN_RED = ["No hay conexión a internet.", "Cuando vuelva, probá de nuevo."];

// ttl 0 = pedirlo de nuevo sí o sí
export async function cacheado(k, ttl, hacer) {
  const g = await kv.leer(k, "cache").catch(() => null);
  if (g && Date.now() - g.f < ttl) return g.v;
  try {
    const v = await hacer();
    kv.poner(k, { v, f: Date.now() }, "cache").catch(() => {});
    return v;
  } catch (e) { if (g && ttl) return g.v; throw e; }
}

async function json(url, ms = 12000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) { const e = new Error("HTTP " + r.status); e.st = r.status; throw e; }
  return r.json();
}

let nCb = 0;
function jsonp(url, ms = 10000) {   // Deezer no permite pedidos directos: se pide como script
  return new Promise((ok, no) => {
    const cb = "fnt_cb" + ++nCb, s = document.createElement("script");
    const fin = (f, v) => { clearTimeout(t); s.remove(); window[cb] = () => {}; f(v); };
    const t = setTimeout(() => fin(no, new Error("Deezer no respondió.")), ms);
    window[cb] = (d) => (d && d.error ? fin(no, new Error(d.error.message || "Deezer no respondió.")) : fin(ok, d));
    s.onerror = () => fin(no, new Error("Deezer no respondió."));
    s.src = url + (url.includes("?") ? "&" : "?") + "output=jsonp&callback=" + cb;
    document.head.append(s);
  });
}
const deezer = (ruta, dias = 7) => cacheado("dz:" + ruta, dias * DIA, () => jsonp("https://api.deezer.com/" + ruta));

// MusicBrainz: una consulta por vez y con pausa. Responde «ocupado» seguido, así que se insiste y se guarda lo encontrado.
let colaMB = Promise.resolve(), pausaMB = 1100, ultimoMB = 0;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
function musicbrainz(ruta) {
  return cacheado("mb:" + ruta, 30 * DIA, () => {
    const p = colaMB.then(async () => {
      for (let i = 0; i < 7; i++) {
        await esperar(Math.max(0, ultimoMB + pausaMB - Date.now()));
        ultimoMB = Date.now();
        let r = null;
        try { r = await fetch("https://musicbrainz.org/ws/2/" + ruta, { signal: AbortSignal.timeout(12000) }); } catch { /* se reintenta */ }
        if (r && r.ok) { pausaMB = Math.max(1100, pausaMB * 0.7); return r.json(); }
        if (r && r.status === 404) return {};   // no lo tiene
        if (r && r.status !== 503 && r.status !== 429) throw new Error("MusicBrainz respondió " + r.status);
        pausaMB = Math.min(6000, pausaMB * 1.6);
      }
      throw new Error("MusicBrainz está ocupado. Probá de nuevo en un rato.");
    });
    colaMB = p.catch(() => {});
    return p;
  });
}

/* ====================== Ayudante (Apps Script) ====================== */

let urlAyudante = "";
export const ponerAyudante = (u) => { urlAyudante = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(u || "").trim()) ? u.trim() : ""; return !!urlAyudante; };
export const hayAyudante = () => !!urlAyudante;
export async function ayudante(a, params = {}) {
  if (!urlAyudante) throw falla("Falta configurar el ayudante.", "Se crea una sola vez: está explicado en Ajustes.");
  const qs = Object.entries({ a, ...params }).filter(([, v]) => v).map(([k, v]) => k + "=" + E(v)).join("&");
  let d;
  try { d = await json(urlAyudante + "?" + qs, 30000); } catch { throw sinRed() ? falla(...SIN_RED) : falla("El ayudante no respondió.", "Probá de nuevo; si sigue igual, revisá su dirección en Ajustes."); }
  if (!d.ok) throw new Error(d.error || "El ayudante no pudo hacer la consulta.");
  return d;
}

/* ====================== Datos de un link ====================== */

const tapaYT = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const tapaSC = (u) => (/placeholder/.test(u || "") ? "" : (u || "").replace("t500x500", "t300x300"));
const fotoDz = (u) => (/\/artist\/\//.test(u || "") ? "" : u || "");   // sin foto propia, Deezer manda una silueta genérica
const delCamino = (u) => { try { return decodeURIComponent(new URL(u).pathname.split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase()); } catch { return ""; } };

const NO_ES = (l) => falla(`Ese link de ${PLAT[l.p].n} no es de un tema, un disco ni un artista.`, "Abrí el tema y copiá su link desde Compartir.");
const revisar = (p) => `Puede ser privado o estar borrado: abrilo en ${PLAT[p].n} para comprobarlo, o pegá otro link.`;

// Devuelve { t, a, d, y, n, img, dur, l } y completa el link. Lanza error solo si el link no sirve; «aviso» es algo para revisar.
// fresco = volver a pedirlo aunque esté guardado
export async function datosDeLink(l, artista = "", fresco = false) {
  const r = { t: l.t || "", a: l.a || artista, d: "", y: "", n: 0, img: "", dur: 0, l }, dias = (n) => (fresco ? 0 : n * DIA);
  if (l.k === "?") throw NO_ES(l);
  if (l.corto) {
    if (hayAyudante()) { const x = leerLink((await ayudante("corto", { u: l.u })).u); if (x) return datosDeLink(x, artista, fresco); }
    else if (l.p !== "sc") { r.aviso = `Es un link corto de ${PLAT[l.p].n}: completá el nombre a mano, o pegá el link largo.`; return r; }
  }
  if (l.p === "yt" && l.k === "a") {   // YouTube no informa el nombre de un canal, salvo por el ayudante
    if (hayAyudante()) r.a = (await cacheado("ytc:" + l.id, dias(30), () => ayudante("ytl", { c: l.id })).catch(() => ({}))).canal || "";
    r.a = r.a || (/^@/.test(l.id) ? l.id.slice(1) : /^UC/.test(l.id) ? "" : l.id.split("/")[1]) || "";
    r.t = r.a;
    return r;
  }
  if (l.p === "yt") {
    let d;
    try { d = await cacheado("oe:" + l.u, dias(30), () => json("https://www.youtube.com/oembed?format=json&url=" + E(l.u))); }
    catch (e) {
      if (e.st === 401 || e.st === 403) { l.fuera = 1; r.aviso = "YouTube no deja reproducir este video en otras páginas: se va a abrir en YouTube. Completá el nombre."; r.img = l.k === "c" ? tapaYT(l.id) : ""; return r; }
      if (e.st) throw falla(`YouTube no encontró ${l.k === "c" ? "ese video" : "esa lista"}.`, revisar("yt"));
      if (sinRed()) throw falla(...SIN_RED);
      r.aviso = "YouTube no respondió: completá el nombre a mano, o probá de nuevo en un rato."; return r;
    }
    if (l.k === "c") { Object.assign(r, partirTitulo(d.title, d.author_name, artista)); r.img = tapaYT(l.id); }
    else { r.t = limpiarTitulo(d.title); r.a = artista || canalLimpio(d.author_name || ""); r.img = d.thumbnail_url || ""; }
  } else if (l.p === "sc") {
    let d;
    try { d = await cacheado("oe:" + l.u, dias(30), () => json("https://soundcloud.com/oembed?format=json&url=" + E(l.u))); }
    catch (e) {
      if (e.st === 404 || e.st === 403) throw falla(`SoundCloud no encontró ${l.k === "a" ? "ese perfil" : "ese audio"}, o su autor no deja compartirlo.`, revisar("sc"));
      if (sinRed()) throw falla(...SIN_RED);
      r.t = r.t || delCamino(l.u); r.aviso = "SoundCloud no respondió: revisá el nombre."; return r;
    }
    if (l.k === "a") { r.a = r.t = d.author_name || d.title || ""; r.img = tapaSC(d.thumbnail_url); return r; }
    const x = leerLink(decodeURIComponent((String(d.html).match(/[?&]url=([^&"]+)/) || [])[1] || ""));
    if (x && x.p === "sc") { l.id = x.id; l.k = x.k; }
    delete l.corto;
    const autor = d.author_name || "", tit = String(d.title || "").replace(new RegExp("\\s+by\\s+" + autor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"), "");
    Object.assign(r, partirTitulo(tit, autor, artista));
    r.img = tapaSC(d.thumbnail_url);
  } else if (l.p === "sp") {
    const vista = (u) => json("https://open.spotify.com/oembed?url=" + E(u));
    try {
      const d = await cacheado("oe:" + l.u, dias(30), () => vista(l.u));
      r.t = l.k === "a" ? d.title : limpiarTitulo(d.title); r.img = d.thumbnail_url || "";
      if (l.k === "a") r.a = r.t;
    } catch (e) {
      if (sinRed()) throw falla(...SIN_RED);
      // Un link que no existe falla igual que un corte: se prueba con uno que siempre está para distinguirlos
      if (e.st || await vista("https://open.spotify.com/artist/4gzpq5DPGxSnKTe4SA8HAU").then(() => true, () => false))
        throw falla(`Spotify no encontró ${l.k === "a" ? "ese artista" : l.k === "d" ? "ese disco o lista" : "ese tema"}.`, "Volvé a copiar el link desde Compartir y Copiar enlace: puede haber quedado cortado.");
      r.aviso = "Spotify no respondió: completá el nombre a mano, o probá de nuevo en un rato.";
    }
  } else if (l.p === "bc") {
    const pag = /\.bandcamp\.com\//.test(l.u);
    if (hayAyudante() && pag) {
      const x = await cacheado("bc:" + l.u, dias(7), () => ayudante("bc", { u: l.u }));
      if (x.tipo === "a") return { ...r, a: x.a, t: x.a };
      l.k = x.tipo; l.id = x.id; l.u = x.u;
      const t1 = x.temas[0] || {};
      Object.assign(r, { t: x.t, a: artista || (l.k === "c" && t1.a) || x.a, d: x.disco, y: x.anio, img: x.img, n: l.k === "c" ? t1.n || 0 : 0,
        dur: l.k === "c" ? t1.dur : x.temas.reduce((s, y) => s + y.dur, 0) });
    } else {
      if (pag) { r.t = r.t || delCamino(l.u); r.a = r.a || delCamino("https://x/" + new URL(l.u).hostname.split(".")[0]); }
      else if (!r.t) r.aviso = "Bandcamp no informa el nombre: completalo.";
      if (l.k === "a") { r.t = r.a; return r; }
      if (!l.id) r.aviso = "El nombre sale del link: revisalo. Sin el ayudante, este tema se abre en Bandcamp; para que suene acá, pegá el código de «Share / Embed».";
    }
  } else if (l.p === "dz" && l.id) {
    const d = await deezer({ c: "track/", d: "album/", a: "artist/" }[l.k] + l.id).catch(() => null);
    if (d && l.k === "a") Object.assign(r, { t: d.name, a: d.name, img: fotoDz(d.picture_medium) });
    else if (d) Object.assign(r, { t: d.title, a: artista || (d.artist || {}).name || "", d: l.k === "c" ? (d.album || {}).title || "" : d.title, y: String(d.release_date || "").slice(0, 4),
      n: l.k === "c" ? d.track_position || 0 : 0, img: (l.k === "c" ? (d.album || {}).cover_medium : d.cover_medium) || "", dur: d.duration || 0 });
  } else if (l.p === "am" && /^\d+$/.test(l.id)) {
    const d = await json(`https://itunes.apple.com/lookup?id=${l.id}&country=${(l.u.match(/apple\.com\/(\w\w)\//) || [])[1] || "us"}`).catch(() => null), x = d && (d.results || [])[0];
    if (x) Object.assign(r, { t: x.trackName || x.collectionName || x.artistName, a: artista || x.artistName, d: x.collectionName || "", y: String(x.releaseDate || "").slice(0, 4),
      n: x.trackNumber || 0, img: (x.artworkUrl100 || "").replace("100x100", "300x300"), dur: Math.round((x.trackTimeMillis || 0) / 1000) });
  }
  if (!r.t) { r.t = l.p === "bc" ? "" : delCamino(l.u) || PLAT[l.p].n; r.aviso = r.aviso || "Revisá el nombre: ese sitio no lo informa."; }
  return r;
}

// Deezer ya no entiende las búsquedas por campo (artist:"…" track:"…" vuelve vacío): se busca suelto y se comparan los nombres acá
const suelto = (x) => String(x).replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();

// Disco, año, número, portada y duración según el catálogo de Deezer, solo si coinciden artista y título.
// Entre varios discos elige el más antiguo del propio artista: ni compilados ni, si se puede, simples.
export async function completar({ a, t }) {
  if (!a || !t) return null;
  const na = normArtista(a), nt = norm(t), d = await deezer("search?limit=50&q=" + E(suelto(`${a} ${t}`)), 30);
  const bien = (d.data || []).filter((x) => normArtista(x.artist.name) === na && (norm(x.title) === nt || norm(x.title_short) === nt));
  if (!bien.length) return null;
  const tipos = ["album", "ep", "single"], de = [...new Map(bien.map((x) => [x.album.id, x])).values()].slice(0, 4);
  const discos = (await Promise.all(de.map((x) => deezer("album/" + x.album.id, 30).then((al) => ({ x, al, p: tipos.indexOf(al.record_type) }), () => null))))
    .filter((y) => y && y.p >= 0 && normArtista((y.al.artist || {}).name) === na)
    .sort((y, z) => y.p - z.p || String(y.al.release_date).localeCompare(String(z.al.release_date)));
  const quienes = new Set(bien.map((x) => x.artist.id)), dz = quienes.size === 1 ? bien[0].artist.id || 0 : 0;   // dz: qué artista es, si no hay dudas
  const m = discos[0], r = { d: "", y: "", n: 0, img: "", dur: bien[0].duration || 0, dz };
  if (!m) return r;
  const n = ((m.al.tracks || {}).data || []).findIndex((x) => x.id === m.x.id);
  return { d: m.p < 2 ? m.al.title : "", y: String(m.al.release_date || "").slice(0, 4), n: m.p < 2 ? n + 1 : 0, img: m.al.cover_medium || "", dur: m.x.duration || r.dur, dz };
}

// La vista previa de Spotify no dice de quién es: se proponen artistas que tienen un tema (o disco) con ese título
export async function quienSera(t, k) {
  const nt = norm(t), n = new Map(), d = await deezer((k === "d" ? "search/album" : "search") + "?limit=100&q=" + E(suelto(t)), 30);
  (d.data || []).forEach((x) => { if (x.artist && [x.title, x.title_short].some((y) => y && norm(y) === nt)) n.set(normArtista(x.artist.name), x.artist.name); });
  return [...n.values()];
}

/* ====================== Artistas ====================== */

// Deezer manda hasta 300 parecidos y deja los nombres exactos en cualquier lugar (Cron: el 99 y el 101): se piden todos y se ordenan acá.
// nivel: 0 se llama igual · 1 lo tiene como palabra · 2 empieza igual · 3 parecido
export async function sugerirArtistas(texto) {
  const q = suelto(texto), n = normArtista(q), u = "search/artist?limit=100&q=" + E(q);
  const r = await Promise.allSettled([0, 100, 200].map((i) => deezer(u + (i ? "&index=" + i : ""), 3)));
  if (r[0].status === "rejected") throw sinRed() ? falla(...SIN_RED) : falla("El catálogo de artistas no respondió.", "Probá de nuevo en un rato.");
  const vistos = new Set(), l = [];
  r.forEach((x) => ((x.value || {}).data || []).forEach((y) => { if (!vistos.has(y.id)) { vistos.add(y.id); l.push(y); } }));
  const nivel = (x) => { const y = normArtista(x); return y === n ? 0 : ` ${y} `.includes(` ${n} `) ? 1 : y.startsWith(n) ? 2 : 3; };
  return l.map((x, i) => ({ dz: x.id, n: x.name, img: fotoDz(x.picture_medium), discos: x.nb_album || 0, fans: x.nb_fan || 0, nivel: nivel(x.name), i }))
    .sort((a, b) => a.nivel - b.nivel || (a.nivel ? a.i - b.i : b.discos - a.discos || b.fans - a.fans));
}
export const tocayos = async (nombre) => (await sugerirArtistas(nombre).catch(() => [])).filter((x) => x.nivel === 0);
// Para distinguir a los que se llaman igual
export const ultimoDisco = (dz) => deezer(`artist/${+dz}/albums?limit=1`).then((d) => { const x = (d.data || [])[0]; return x ? { t: x.title, y: String(x.release_date || "").slice(0, 4) } : null; });

// Segundo catálogo, para cuando Deezer no tiene a nadie con ese nombre: el de Apple Music
export async function artistasDeApple(texto) {
  const n = normArtista(texto);
  const d = await cacheado("itb:" + norm(texto), 7 * DIA, () => json("https://itunes.apple.com/search?entity=musicArtist&attribute=artistTerm&limit=50&country=ar&term=" + E(suelto(texto))));
  return (d.results || []).filter((x) => x.artistId && ` ${normArtista(x.artistName)} `.includes(` ${n} `))
    .map((x) => ({ am: x.artistId, n: x.artistName, gen: x.primaryGenreName || "", nivel: normArtista(x.artistName) === n ? 0 : 1 })).sort((a, b) => a.nivel - b.nivel);
}

const RELACION = { P1902: ["sp", (v) => "https://open.spotify.com/artist/" + v], P3283: ["bc", (v) => `https://${v}.bandcamp.com/`],
  P2397: ["yt", (v) => "https://www.youtube.com/channel/" + v], P3040: ["sc", (v) => "https://soundcloud.com/" + v], P2850: ["am", (v) => `https://music.apple.com/us/artist/x/${v}`] };

// Páginas oficiales del artista. Primero, lo que lo identifica sin dudas: su número de Deezer o una página que ya se conoce, en Wikidata y MusicBrainz.
// Por el nombre se decide solo si nadie más se llama igual («unico»); si no, quedan los candidatos y «dudoso», para que elija la persona.
// Llama a «novedad» cada vez que encuentra algo, para mostrarlo sin esperar a todas.
export async function ubicarArtista({ dz, nombre, mbid, links = [], unico }, novedad) {
  const info = { links: links.slice(), mbid: mbid || "", mb: null, candidatos: [], buscando: true, dudoso: false };
  const sumar = (u) => { const l = leerLink(u); if (l && l.k === "a" && l.p !== "ot" && !info.links.some((x) => mismoLink(x, l))) info.links.push(l); };
  if (dz) sumar("https://www.deezer.com/artist/" + dz);
  const de = (p) => info.links.find((l) => l.p === p && l.id && (p !== "yt" || /^UC/.test(l.id)));
  const ids = [["P2722", dz], ["P1902", (de("sp") || {}).id], ["P2397", (de("yt") || {}).id]].filter(([, v]) => v);
  if (!mbid && ids.length) try {
    const cual = ids.map(([p, v]) => `{ ?i wdt:${p} "${String(v).replace(/[^\w-]/g, "")}" }`).join(" UNION ");
    const q = `SELECT ?p ?v ?m WHERE { ${cual} OPTIONAL { ?i wdt:P434 ?m } OPTIONAL { VALUES ?p { ${Object.keys(RELACION).map((k) => "wdt:" + k).join(" ")} } ?i ?p ?v } } LIMIT 40`;
    const d = await cacheado("wd:" + ids.map((x) => x[1]).join(), 14 * DIA, () => json("https://query.wikidata.org/sparql?format=json&query=" + E(q)));
    for (const b of d.results.bindings) {
      if (b.m) info.mbid = b.m.value;
      const r = b.p && RELACION[b.p.value.split("/").pop()];
      if (r) sumar(r[1](b.v.value));
    }
  } catch { /* sigue MusicBrainz */ }
  novedad(info);
  try {
    let porNombre = false;
    if (!info.mbid) {
      const pags = info.links.filter((l) => /^(sp|yt|bc|sc|dz)$/.test(l.p));
      const x = pags.length ? await musicbrainz("url?fmt=json&inc=artist-rels&" + pags.map((l) => "resource=" + E(l.u)).join("&")) : {};
      info.mbid = (((x.urls || [x]).flatMap((y) => y.relations || []).find((y) => y.artist) || {}).artist || {}).id || "";
    }
    if (!info.mbid) {
      const d = await musicbrainz("artist?fmt=json&limit=25&query=" + E(`artist:"${nombre.replace(/["\\]/g, " ")}"`)), n = normArtista(nombre);
      info.candidatos = (d.artists || []).filter((x) => normArtista(x.name) === n || (x.aliases || []).some((y) => normArtista(y.name) === n))
        .map((x) => ({ mbid: x.id, n: x.name, pais: (x.area || {}).name || x.country || "", nota: x.disambiguation || "" }));
      if (unico && info.candidatos.length === 1) { info.mbid = info.candidatos[0].mbid; porNombre = true; }
      else info.dudoso = info.candidatos.length > 0;
    }
    if (info.mbid) {
      const d = await musicbrainz(`artist/${info.mbid}?fmt=json&inc=url-rels`), urls = (d.relations || []).filter((x) => x.url && !x.ended).map((x) => x.url.resource);
      const nums = urls.map(leerLink).filter((l) => l && l.p === "dz" && l.k === "a").map((l) => +l.id);
      if (porNombre && dz && nums.length && !nums.includes(+dz)) { info.mbid = ""; info.dudoso = true; }   // se llama igual, pero figura con otro número de Deezer
      else {
        info.mb = { n: d.name, pais: (d.area || {}).name || d.country || "", nota: d.disambiguation || "", desde: ((d["life-span"] || {}).begin || "").slice(0, 4) };
        urls.forEach(sumar);
      }
    }
  } catch { /* quedan las que ya se encontraron */ }
  info.buscando = false;
  novedad(info);
  return info;
}

/* ====================== Temas de una página, disco o lista ====================== */

const cand = (l, o) => ({ t: "", a: "", d: "", y: "", n: 0, img: "", dur: 0, ...o, l });

export async function buscarEnYouTube(q, artista, pagina) {
  const d = await ayudante("yt", { q, p: pagina });
  return { sig: d.sig, items: d.items.map((x) => cand(youtube(x.id), { ...partirTitulo(x.t, x.ch, artista && normArtista(x.t + " " + x.ch).includes(normArtista(artista)) ? artista : ""), img: tapaYT(x.id), dur: x.dur, canal: sinCodigos(x.ch) })) };
}
export async function listaDeYouTube(l, artista, pagina) {
  const d = await ayudante("ytl", l.k === "a" ? { c: l.id, p: pagina } : { l: l.id, p: pagina });
  return { sig: d.sig, items: d.items.map((x) => cand(youtube(x.id), { ...partirTitulo(x.t, x.ch, artista), img: tapaYT(x.id), dur: x.dur, canal: x.ch })) };
}
// Sin ayudante: el reproductor oficial informa los videos de la lista y YouTube da el título de cada uno
export async function titulosDeYouTube(ids, artista) {
  const r = await Promise.all(ids.map((id) => datosDeLink(youtube(id), artista).catch(() => null)));
  return r.filter((x) => x && x.t && !x.aviso).map((x) => cand(x.l, x));
}

// De quién es un video: su @nombre, sin la arroba y en minúsculas. Prueba con los primeros, por si alguno es privado
const plano = (s) => { let x = String(s || ""); try { x = decodeURIComponent(x); } catch { /* queda como vino */ } return x.replace(/^(@|c\/|user\/)/, "").normalize("NFC").toLowerCase(); };
export async function esDelCanal(ids, nombre) {
  for (const id of ids.slice(0, 3)) {
    const l = youtube(id), d = await cacheado("oe:" + l.u, 30 * DIA, () => json("https://www.youtube.com/oembed?format=json&url=" + E(l.u))).catch(() => null);
    if (d && d.author_url) return plano(d.author_url.split("youtube.com/").pop()) === plano(nombre);
  }
  return false;
}

export async function temasDeBandcamp(l, artista) {
  const x = await cacheado("bc:" + l.u, 7 * DIA, () => ayudante("bc", { u: l.u }));
  if (x.tipo === "a") return { a: x.a, items: x.items.map((y) => cand({ p: "bc", k: y.tipo, id: y.id, u: y.u }, { t: y.t, a: artista || y.a || x.a, img: y.img, d: y.tipo === "d" ? y.t : "" })) };
  return { a: x.a, disco: x.disco, items: x.temas.filter((y) => y.suena).map((y) => cand({ p: "bc", k: "c", id: y.id, u: y.u }, { t: y.t, a: y.a || artista || x.a, d: x.disco, y: x.anio, n: y.n, img: x.img, dur: y.dur })) };
}

// SoundCloud: el reproductor oficial informa los temas de un perfil o de una lista
export const deSoundCloud = (s, artista) => cand({ p: "sc", k: "c", id: s.id, u: (s.permalink_url || "").split("?")[0] }, {
  ...partirTitulo(s.title || "", (s.user || {}).username || "", artista), img: (s.artwork_url || "").replace("-large.", "-t300x300."), dur: Math.round((s.full_duration || s.duration || 0) / 1000) });

export async function temasDeDeezer(l) {
  const d = await deezer(l.k === "a" ? `artist/${l.id}/top?limit=50` : `album/${l.id}`), t = l.k === "a" ? d.data : d.tracks.data;
  return t.map((x, i) => cand({ p: "dz", k: "c", id: x.id, u: "https://www.deezer.com/track/" + x.id }, { t: x.title, a: x.artist.name, d: (x.album || d).title, n: l.k === "a" ? 0 : i + 1, img: (x.album || d).cover_medium || d.cover_medium, dur: x.duration }));
}

// Dónde buscar a mano en cada sitio
export const buscarAfuera = {
  yt: (q) => "https://www.youtube.com/results?search_query=" + E(q),
  sc: (q) => "https://soundcloud.com/search?q=" + E(q),
  bc: (q) => "https://bandcamp.com/search?q=" + E(q),
  sp: (q) => "https://open.spotify.com/search/" + E(q),
};
export const buscarArtistaAfuera = {   // solo artistas, donde se puede
  ...buscarAfuera,
  sc: (q) => "https://soundcloud.com/search/people?q=" + E(q),
  bc: (q) => `https://bandcamp.com/search?q=${E(q)}&item_type=b`,
};
