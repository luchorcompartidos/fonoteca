// Fonoteca — fuentes: reconoce links y consulta datos públicos (sin claves).
// YouTube, SoundCloud y Spotify responden solos al navegador; Bandcamp y la búsqueda en YouTube pasan por el ayudante
// (apps-script/Codigo.gs), que es opcional: sin él, esos links se agregan igual con menos datos.

import { kv } from "./bd.js";

const E = encodeURIComponent;
const DIA = 86400000;

// modo: dentro = suena en la app y avisa al terminar · toque = suena en la app, pero el play se toca en su reproductor · afuera = se abre en su sitio
export const PLAT = {
  yt: { n: "YouTube", modo: "dentro" },
  sc: { n: "SoundCloud", modo: "dentro" },
  bc: { n: "Bandcamp", modo: "toque" },
  sp: { n: "Spotify", modo: "afuera" },
  dz: { n: "Deezer", modo: "afuera" },
  am: { n: "Apple Music", modo: "afuera" },
  td: { n: "Tidal", modo: "afuera" },
  ot: { n: "Otro sitio", modo: "afuera" },
};
export const ORDEN = Object.keys(PLAT);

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

// Un link: { p: plataforma, k: "c" canción | "d" disco o lista | "a" artista, id, u: dirección }
export function leerLink(crudo) {
  const s = String(crudo ?? "").trim();
  let m = s.match(/^spotify:(track|album|playlist|artist):([A-Za-z0-9]+)/);
  if (m) return spotify(m[1], m[2]);
  let u;
  try { u = new URL(/^https?:/i.test(s) ? s : "https://" + s); } catch { return null; }
  const host = u.hostname.toLowerCase(), h = host.replace(/^(www|m|music)\./, ""), p = decodeURIComponent(u.pathname), q = u.searchParams;
  if (!host.includes(".")) return null;

  if (h === "youtu.be") return youtube(p.slice(1, 12));
  if (h === "youtube.com" || h === "youtube-nocookie.com") {
    if (q.get("v")) return youtube(q.get("v"));
    if ((m = p.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/))) return youtube(m[1]);
    if (q.get("list")) return { p: "yt", k: "d", id: q.get("list"), u: "https://www.youtube.com/playlist?list=" + q.get("list") };
    if ((m = p.match(/^\/channel\/(UC[\w-]{22})/))) return { p: "yt", k: "a", id: m[1], u: "https://www.youtube.com/channel/" + m[1] };
    if ((m = p.match(/^\/(@[^/]+|c\/[^/]+|user\/[^/]+)/))) return { p: "yt", k: "a", id: m[1], u: "https://www.youtube.com/" + m[1] };
    return null;
  }
  if (host === "w.soundcloud.com") return leerLink(q.get("url") || "");
  if (host === "api.soundcloud.com" && (m = p.match(/^\/(tracks|playlists|users)\/(?:soundcloud:\w+:)?(\d+)/)))
    return { p: "sc", k: { tracks: "c", playlists: "d", users: "a" }[m[1]], id: +m[2], u: `https://api.soundcloud.com/${m[1]}/${m[2]}` };
  if (host === "on.soundcloud.com" || host === "soundcloud.app.goo.gl") return { p: "sc", k: "c", u: u.origin + u.pathname, corto: true };
  if (h === "soundcloud.com") {
    const x = p.split("/").filter(Boolean);
    if (!x.length || /^(discover|search|you|upload|charts|pages|terms-of-use|stream)$/.test(x[0])) return null;
    if (x.length === 1 || (x.length === 2 && /^(tracks|albums|sets|popular-tracks|reposts|likes|followers|following)$/.test(x[1])))
      return { p: "sc", k: "a", u: "https://soundcloud.com/" + x[0] };
    return { p: "sc", k: x[1] === "sets" ? "d" : "c", u: "https://soundcloud.com/" + x.slice(0, 4).join("/") };
  }
  if (host === "bandcamp.com" && p.startsWith("/EmbeddedPlayer")) {
    const al = (p.match(/album=(\d+)/) || [])[1], tr = (p.match(/track=(\d+)/) || [])[1];
    const e = tr ? "track=" + tr : "album=" + al;
    return tr || al ? { p: "bc", k: tr ? "c" : "d", id: +(tr || al), u: `https://bandcamp.com/EmbeddedPlayer/${e}/size=large/` } : null;
  }
  if (host.endsWith(".bandcamp.com") && !/^(daily|get)\./.test(host)) {
    if ((m = p.match(/^\/(track|album)\/([^/]+)/))) return { p: "bc", k: m[1] === "track" ? "c" : "d", u: `https://${host}/${m[1]}/${m[2]}` };
    return { p: "bc", k: "a", u: `https://${host}/` };
  }
  if (host === "open.spotify.com" && (m = p.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|artist)\/([A-Za-z0-9]+)/))) return spotify(m[1], m[2]);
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
  const re = /spotify:(?:track|album|playlist|artist):[A-Za-z0-9]+|https?:\/\/[^\s<>"'«»“”]+|(?:[\w-]+\.)*(?:youtube\.com|youtu\.be|spotify\.com|soundcloud\.com|bandcamp\.com|deezer\.com|tidal\.com)\/[^\s<>"'«»“”]+/gi;
  for (const m of t.matchAll(re)) sumar(leerLink(m[0].replace(/[),.;!?]+$/, "")));
  return out;
}

/* ====================== Pedidos y caché ====================== */

export async function cacheado(k, ttl, hacer) {
  const g = await kv.leer(k, "cache").catch(() => null);
  if (g && Date.now() - g.f < ttl) return g.v;
  try {
    const v = await hacer();
    kv.poner(k, { v, f: Date.now() }, "cache").catch(() => {});
    return v;
  } catch (e) { if (g) return g.v; throw e; }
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
  if (!urlAyudante) throw new Error("Falta configurar el ayudante (Ajustes).");
  const qs = Object.entries({ a, ...params }).filter(([, v]) => v).map(([k, v]) => k + "=" + E(v)).join("&");
  let d;
  try { d = await json(urlAyudante + "?" + qs, 30000); } catch { throw new Error("El ayudante no respondió. Revisalo en Ajustes."); }
  if (!d.ok) throw new Error(d.error || "El ayudante no pudo hacer la consulta.");
  return d;
}

/* ====================== Datos de un link ====================== */

const tapaYT = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const delCamino = (u) => { try { return decodeURIComponent(new URL(u).pathname.split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase()); } catch { return ""; } };

// Devuelve { t, a, d, y, n, img, dur, l } y completa el link. Lanza error solo si el link no sirve.
export async function datosDeLink(l, artista = "") {
  const r = { t: l.t || "", a: l.a || artista, d: "", y: "", n: 0, img: "", dur: 0, l };
  if (l.corto) {
    if (hayAyudante()) { const x = leerLink((await ayudante("corto", { u: l.u })).u); if (x) return datosDeLink(x, artista); }
    else if (l.p !== "sc") { r.aviso = `Es un link corto de ${PLAT[l.p].n}: completá el nombre a mano, o pegá el link largo.`; return r; }
  }
  if (l.p === "yt") {
    let d;
    try { d = await cacheado("oe:" + l.u, 30 * DIA, () => json("https://www.youtube.com/oembed?format=json&url=" + E(l.u))); }
    catch (e) {
      if (e.st === 401 || e.st === 403) { l.fuera = 1; r.aviso = "YouTube no deja reproducir este video en otras páginas: se va a abrir en YouTube."; r.img = l.k === "c" ? tapaYT(l.id) : ""; return r; }
      if (e.st === 404 || e.st === 400) throw new Error("Ese video de YouTube no existe o es privado.");
      r.aviso = "YouTube no respondió: completá el nombre a mano."; return r;
    }
    if (l.k === "c") { Object.assign(r, partirTitulo(d.title, d.author_name, artista)); r.img = tapaYT(l.id); }
    else { r.t = limpiarTitulo(d.title); r.a = artista || canalLimpio(d.author_name || ""); r.img = d.thumbnail_url || ""; }
  } else if (l.p === "sc") {
    let d;
    try { d = await cacheado("oe:" + l.u, 30 * DIA, () => json("https://soundcloud.com/oembed?format=json&url=" + E(l.u))); }
    catch (e) { if (e.st === 404 || e.st === 403) throw new Error("Ese audio de SoundCloud no existe, es privado o no se puede compartir."); r.t = r.t || delCamino(l.u); r.aviso = "SoundCloud no respondió: revisá el nombre."; return r; }
    const x = leerLink(decodeURIComponent((String(d.html).match(/[?&]url=([^&"]+)/) || [])[1] || ""));
    if (x && x.p === "sc") { l.id = x.id; l.k = x.k; }
    delete l.corto;
    const autor = d.author_name || "", tit = String(d.title || "").replace(new RegExp("\\s+by\\s+" + autor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"), "");
    Object.assign(r, partirTitulo(tit, autor, artista));
    r.img = /placeholder|fb_placeholder/.test(d.thumbnail_url || "") ? "" : (d.thumbnail_url || "").replace("t500x500", "t300x300");
  } else if (l.p === "sp") {
    try {
      const d = await cacheado("oe:" + l.u, 30 * DIA, () => json("https://open.spotify.com/oembed?url=" + E(l.u)));
      r.t = limpiarTitulo(d.title); r.img = d.thumbnail_url || "";
    } catch (e) { if (e.st === 404 || e.st === 400) throw new Error("Ese link de Spotify no existe."); r.aviso = "Spotify no respondió: completá el nombre a mano."; }
  } else if (l.p === "bc") {
    const pag = /\.bandcamp\.com\//.test(l.u);
    if (hayAyudante() && pag) {
      const x = await cacheado("bc:" + l.u, 7 * DIA, () => ayudante("bc", { u: l.u }));
      if (x.tipo === "a") return { ...r, a: x.a, t: x.a };
      l.k = x.tipo; l.id = x.id; l.u = x.u;
      const t1 = x.temas[0] || {};
      Object.assign(r, { t: x.t, a: artista || (l.k === "c" && t1.a) || x.a, d: x.disco, y: x.anio, img: x.img, n: l.k === "c" ? t1.n || 0 : 0,
        dur: l.k === "c" ? t1.dur : x.temas.reduce((s, y) => s + y.dur, 0) });
    } else {
      if (pag) { r.t = r.t || delCamino(l.u); r.a = r.a || delCamino("https://x/" + new URL(l.u).hostname.split(".")[0]); }
      else if (!r.t) r.aviso = "Bandcamp no informa el nombre: completalo.";
      if (!l.id) r.aviso = "Sin el ayudante, este tema se abre en Bandcamp. Para que suene acá, pegá el código de «Share / Embed».";
    }
  } else if (l.p === "dz" && l.id) {
    const d = await deezer((l.k === "c" ? "track/" : "album/") + l.id).catch(() => null);
    if (d) Object.assign(r, { t: d.title, a: artista || (d.artist || {}).name || "", d: l.k === "c" ? (d.album || {}).title || "" : d.title, y: String(d.release_date || "").slice(0, 4),
      n: l.k === "c" ? d.track_position || 0 : 0, img: (l.k === "c" ? (d.album || {}).cover_medium : d.cover_medium) || "", dur: d.duration || 0 });
  } else if (l.p === "am" && /^\d+$/.test(l.id)) {
    const d = await json(`https://itunes.apple.com/lookup?id=${l.id}&country=${(l.u.match(/apple\.com\/(\w\w)\//) || [])[1] || "us"}`).catch(() => null), x = d && (d.results || [])[0];
    if (x) Object.assign(r, { t: x.trackName || x.collectionName, a: artista || x.artistName, d: x.collectionName || "", y: String(x.releaseDate || "").slice(0, 4),
      n: x.trackNumber || 0, img: (x.artworkUrl100 || "").replace("100x100", "300x300"), dur: Math.round((x.trackTimeMillis || 0) / 1000) });
  }
  if (!r.t) { r.t = l.p === "bc" ? "" : delCamino(l.u) || PLAT[l.p].n; r.aviso = r.aviso || "Revisá el nombre: ese sitio no lo informa."; }
  return r;
}

// Disco, año, número, portada y duración según el catálogo de Deezer, solo si coinciden artista y título.
// Entre varios discos elige el más antiguo del propio artista: ni compilados ni, si se puede, simples.
export async function completar({ a, t }) {
  if (!a || !t) return null;
  const limpio = (x) => String(x).replace(/["\\]/g, " ").trim(), na = normArtista(a), nt = norm(t);
  const d = await deezer(`search?limit=15&q=${E(`artist:"${limpio(a)}" track:"${limpio(t)}"`)}`, 30);
  const bien = (d.data || []).filter((x) => normArtista(x.artist.name) === na && (norm(x.title) === nt || norm(x.title_short) === nt));
  if (!bien.length) return null;
  const tipos = ["album", "ep", "single"], de = [...new Map(bien.map((x) => [x.album.id, x])).values()].slice(0, 4);
  const discos = (await Promise.all(de.map((x) => deezer("album/" + x.album.id, 30).then((al) => ({ x, al, p: tipos.indexOf(al.record_type) }), () => null))))
    .filter((y) => y && y.p >= 0 && normArtista((y.al.artist || {}).name) === na)
    .sort((y, z) => y.p - z.p || String(y.al.release_date).localeCompare(String(z.al.release_date)));
  const m = discos[0], r = { d: "", y: "", n: 0, img: "", dur: bien[0].duration || 0 };
  if (!m) return r;
  const n = ((m.al.tracks || {}).data || []).findIndex((x) => x.id === m.x.id);
  return { d: m.p < 2 ? m.al.title : "", y: String(m.al.release_date || "").slice(0, 4), n: m.p < 2 ? n + 1 : 0, img: m.al.cover_medium || "", dur: m.x.duration || r.dur };
}

// La vista previa de Spotify no dice de quién es: se proponen artistas que tienen un tema (o disco) con ese título
export async function quienSera(t, k) {
  const q = String(t).replace(/["\\]/g, " ").trim(), nt = norm(t), n = new Map();
  const d = await deezer(k === "d" ? "search/album?limit=15&q=" + E(q) : "search?limit=25&q=" + E(`track:"${q}"`), 30);
  (d.data || []).forEach((x) => { if (x.artist && [x.title, x.title_short].some((y) => y && norm(y) === nt)) n.set(normArtista(x.artist.name), x.artist.name); });
  return [...n.values()].slice(0, 4);
}

/* ====================== Artistas ====================== */

export async function sugerirArtistas(texto) {
  const d = await deezer("search/artist?limit=8&q=" + E(texto.trim()), 3);
  return (d.data || []).map((x) => ({ dz: x.id, n: x.name, img: x.picture_medium || "", discos: x.nb_album, fans: x.nb_fan }));
}
export async function artistaDeezer(nombre) {
  const n = normArtista(nombre), l = await sugerirArtistas(nombre).catch(() => []);
  return l.find((x) => normArtista(x.n) === n) || null;
}

const RELACION = { P1902: ["sp", (v) => "https://open.spotify.com/artist/" + v], P3283: ["bc", (v) => `https://${v}.bandcamp.com/`],
  P2397: ["yt", (v) => "https://www.youtube.com/channel/" + v], P3040: ["sc", (v) => "https://soundcloud.com/" + v], P2850: ["am", (v) => `https://music.apple.com/us/artist/x/${v}`] };

// Páginas oficiales del artista: primero Wikidata (por su número de Deezer, sin confundir homónimos) y después MusicBrainz.
// Llama a «novedad» cada vez que encuentra algo, para mostrarlo sin esperar a todas.
export async function ubicarArtista({ dz, nombre, mbid }, novedad) {
  const info = { links: [], pais: "", mbid: mbid || "", mb: null, candidatos: [], buscando: true, error: "" };
  const sumar = (u) => { const l = leerLink(u); if (l && l.k === "a" && l.p !== "ot" && !info.links.some((x) => mismoLink(x, l))) info.links.push(l); };
  if (dz) {
    sumar("https://www.deezer.com/artist/" + dz);
    if (!mbid) try {
      const s = `SELECT ?p ?v ?m WHERE { ?i wdt:P2722 "${+dz}". OPTIONAL { ?i wdt:P434 ?m } OPTIONAL { VALUES ?p { ${Object.keys(RELACION).map((k) => "wdt:" + k).join(" ")} } ?i ?p ?v } } LIMIT 30`;
      const d = await cacheado("wd:" + dz, 14 * DIA, () => json("https://query.wikidata.org/sparql?format=json&query=" + E(s)));
      for (const b of d.results.bindings) {
        if (b.m) info.mbid = b.m.value;
        const r = b.p && RELACION[b.p.value.split("/").pop()];
        if (r) sumar(r[1](b.v.value));
      }
    } catch { /* sigue MusicBrainz */ }
  }
  novedad(info);
  try {
    if (!info.mbid) {
      const d = await musicbrainz("artist?fmt=json&limit=10&query=" + E(`artist:"${nombre.replace(/["\\]/g, " ")}"`)), n = normArtista(nombre);
      info.candidatos = (d.artists || []).filter((x) => normArtista(x.name) === n || (x.aliases || []).some((y) => normArtista(y.name) === n))
        .map((x) => ({ mbid: x.id, n: x.name, pais: (x.area || {}).name || x.country || "", nota: x.disambiguation || "" }));
      if (info.candidatos[0]) info.mbid = info.candidatos[0].mbid;
    }
    if (info.mbid) {
      const d = await musicbrainz(`artist/${info.mbid}?fmt=json&inc=url-rels`);
      info.mb = { n: d.name, pais: (d.area || {}).name || d.country || "", nota: d.disambiguation || "", desde: ((d["life-span"] || {}).begin || "").slice(0, 4) };
      (d.relations || []).filter((x) => x.url && !x.ended).forEach((x) => sumar(x.url.resource));
    }
  } catch (e) { info.error = e.message; }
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
