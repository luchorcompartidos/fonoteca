// Fonoteca — reproducción: una cola que pasa por los reproductores oficiales de cada plataforma.
// YouTube y SoundCloud reciben órdenes y avisan cuándo terminan. Bandcamp necesita un toque en su propio play.
// Spotify y los demás se abren en su sitio. No se extrae audio de ninguna plataforma.
// Si el tema tiene un archivo propio guardado en este dispositivo (sinconexion.js), suena ese, también sin internet.

import { kv } from "./bd.js";
import { D, AJ, guardar } from "./guardado.js";
import { PLAT, claveLink } from "./fuentes.js";
import { tiene, usa, leerAudio } from "./sinconexion.js";

// estado: vacio | listo | cargando | sonando | pausa | espera (falta el toque en Bandcamp) | afuera (se abre en su sitio)
export const R = { cola: [], base: [], i: -1, origen: "", azar: false, rep: 0, estado: "vacio", pos: 0, dur: 0, link: null, prueba: null };
const oyR = new Set(), oyT = new Set();
export const alCambiarR = (f) => oyR.add(f);
export const alTiempo = (f) => oyT.add(f);
const avisar = () => { oyR.forEach((f) => f()); guardarCola(); pantallaEncendida(); };
const tiempo = () => oyT.forEach((f) => f());
let decir = () => {};
export const alAvisar = (f) => { decir = f; };

const PRUEBA = "~prueba";
export const cancion = (id) => (id === PRUEBA ? R.prueba : D.c.get(id));
export const actual = () => cancion(R.cola[R.i]);

/* ====================== Qué link suena ====================== */

export const modoDe = (l) => (l.fuera || (l.p === "bc" && !l.id) ? "afuera" : PLAT[l.p].modo);
export const ARCHIVO = (id) => ({ p: "ar", k: "c", id, u: "" });
export const elegir = (c) => (usa(c.id) ? ARCHIVO(c.id) : elegirLink(c));
export function elegirLink(c) {
  const vivos = c.l.filter((l) => !l.x), ls = vivos.length ? vivos : c.l;
  const pref = c.pref && ls.find((l) => claveLink(l) === c.pref);
  if (pref) return pref;
  const peso = (l) => AJ.orden.indexOf(l.p) + (modoDe(l) === "afuera" && PLAT[l.p].modo !== "afuera" ? 50 : 0);
  return ls.slice().sort((a, b) => peso(a) - peso(b))[0];
}

/* ====================== Cola ====================== */

const mezclar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let fallas = 0;

export function tocar(ids, i = 0, origen = "", azar = null) {
  const lista = ids.filter((id) => D.c.has(id));
  if (!lista.length) return;
  if (azar !== null) R.azar = azar;
  const primera = ids[i] && lista.includes(ids[i]) ? ids[i] : lista[0];
  R.cola = lista; R.base = lista.slice(); R.i = lista.indexOf(primera); R.origen = origen; R.prueba = null; fallas = 0;
  if (R.azar) mezclarResto(azar === null);
  if (sinRed() && azar !== null && !tiene(R.cola[R.i])) R.i = Math.max(0, R.cola.findIndex(tiene));   // sin internet, «Reproducir» arranca por el primero que está guardado
  cargar();
}
function mezclarResto(dejarActual) {
  const id = R.cola[R.i], resto = mezclar(R.cola.filter((x, k) => !dejarActual || k !== R.i));
  R.cola = dejarActual ? [id, ...resto] : resto; R.i = 0;
}
export function ponerAzar(si) {
  R.azar = si;
  if (si && R.cola.length > 1) mezclarResto(true);
  else if (!si) { const id = R.cola[R.i], en = new Set(R.cola), b = new Set(R.base); ordenarCola([...R.base.filter((x) => en.has(x)), ...R.cola.filter((x) => !b.has(x))], id); }
  avisar();
}
export function ponerRep(n) { R.rep = n; avisar(); }
export function probar(x) { R.prueba = { ...x, id: PRUEBA, k: x.l.k, l: [x.l], g: [], f: 0 }; R.cola = [PRUEBA]; R.i = 0; R.origen = ""; fallas = 0; cargar(); }
export function saltarA(i) { if (R.cola[i]) { R.i = i; fallas = 0; cargar(); } }
export function aLaCola(ids, enseguida = false) {
  if (!R.cola.length || R.prueba) return tocar(ids);
  const n = ids.filter((id) => D.c.has(id));
  if (enseguida) R.cola.splice(R.i + 1, 0, ...n); else R.cola.push(...n);
  avisar();
}
export function quitarDeCola(i) {
  if (i === R.i) { if (R.cola.length === 1) return vaciar(); R.cola.splice(i, 1); if (R.i >= R.cola.length) R.i = 0; if (/listo|pausa/.test(R.estado)) { pararTodo(); R.estado = "listo"; return avisar(); } return cargar(); }
  R.cola.splice(i, 1); if (i < R.i) R.i--; avisar();
}
export function ordenarCola(ids, id = R.cola[R.i]) { R.cola = ids; R.i = Math.max(0, ids.indexOf(id)); avisar(); }
export function vaciar() { turno++; pararTodo(); Object.assign(R, { cola: [], i: -1, estado: "vacio", link: null, prueba: null, origen: "" }); avisar(); }
// Cierra el reproductor. Devuelve cómo volver a abrirlo, en pausa y con la misma cola
export function cerrar() {
  const x = { cola: R.cola, base: R.base, i: R.i, origen: R.origen }, eraPrueba = !!R.prueba;
  vaciar();
  return eraPrueba ? null : () => { if (!R.cola.length) { Object.assign(R, x, { estado: "listo", pos: 0 }); avisar(); } };
}

// sola = la canción terminó (o falló); si no, la pidió el usuario
export function siguiente(sola = false) {
  if (!R.cola.length) return;
  if (sola && R.rep === 2 && !fallas) return cargar();
  for (let n = 1; n <= R.cola.length; n++) {
    let j = R.i + n;
    if (j >= R.cola.length) { if (R.rep !== 1 && sola) break; j %= R.cola.length; }
    const c = cancion(R.cola[j]);
    if (!c || (AJ.saltear && sola && modoDe(elegir(c)) !== "dentro") || (sinRed() && !tiene(c.id))) continue;
    R.i = j;
    return cargar();
  }
  if (sinRed()) decir("Sin conexión: no hay más temas guardados en la cola.");
  pararTodo(); R.estado = "listo"; R.pos = 0; avisar();
}
const sinRed = () => navigator.onLine === false;
export function anterior() {
  if (R.pos > 5 && ad()) return irA(0);
  R.i = R.i > 0 ? R.i - 1 : R.rep === 1 ? R.cola.length - 1 : 0;
  fallas = 0; cargar();
}
export function alternar() {
  if (R.estado === "listo") return cargar();
  if (!ad()) return;
  if (R.estado === "sonando") ad().pausa(); else ad().play();
}
export function irA(s) { if (ad() && ad().ir) { R.pos = s; ad().ir(s); tiempo(); } }
export function usarLink(l) { cargar(l); }   // cambiar de plataforma sobre la marcha

/* ====================== Reproductores ====================== */

let turno = 0;
const $ = (id) => document.getElementById(id);
const ad = () => (R.link ? { yt, sc, ar }[modoDe(R.link) === "dentro" ? R.link.p : ""] : null);
const pararTodo = (salvo) => [yt, sc, bc, ar].forEach((a) => a !== salvo && a.parar());

async function cargar(forzado) {
  const c = actual(), t = ++turno;
  if (!c) return siguiente(true);
  const l = forzado || elegir(c), modo = modoDe(l), a = modo === "dentro" ? { yt, sc, ar }[l.p] : modo === "toque" ? bc : null;
  if (sinRed() && l.p !== "ar") {
    decir(`Sin conexión: «${c.t}» no está guardado en este dispositivo.`);
    pararTodo(); Object.assign(R, { link: null, pos: 0, dur: c.dur || 0, estado: "listo" });
    return avisar();
  }
  pararTodo(a);
  Object.assign(R, { link: l, pos: 0, dur: c.dur || 0, estado: modo === "afuera" ? "afuera" : modo === "toque" ? "espera" : "cargando" });
  avisar(); tiempo();
  if (!a) return;
  try { await a.cargar(l, c, () => t === turno); } catch (e) { if (t === turno) fallo(e.message || "No se pudo reproducir."); }
}
// Un link que falla: se prueba otro de la misma canción y, si no hay, se sigue con la próxima
function fallo(msg, caido) {
  const c = actual(), l = R.link;
  if (!c || !l) return;
  if (sinRed() && l.p !== "ar") { decir("Se cortó la conexión."); pararTodo(); R.estado = "listo"; return avisar(); }
  let otro = l.p === "ar" && c.l.length ? elegirLink(c) : null;
  if (caido && c.id !== PRUEBA) {
    const ls = c.l.map((x) => (claveLink(x) === claveLink(l) ? { ...x, x: Date.now() } : x));
    guardar({ ...c, l: ls });
    otro = ls.find((x) => !x.x);
  }
  fallas++;
  if (otro) { decir(`${msg} Pruebo con ${PLAT[otro.p].n}.`); return cargar(otro); }
  decir(msg);
  if (R.cola.length > 1 && fallas < Math.min(6, R.cola.length)) return siguiente(true);
  pararTodo(); R.estado = "listo"; avisar();
}
const pasa = (estado) => { if (R.estado !== estado) { R.estado = estado; if (estado === "sonando") { fallas = 0; reciente(); } avisar(); } };
const termino = () => { R.pos = R.dur; siguiente(true); };

const guion = (src, listo) => new Promise((ok, no) => {
  if (listo()) return ok();
  const s = document.createElement("script"), t = setTimeout(() => no(new Error("El reproductor no cargó. Revisá la conexión.")), 15000);
  const ver = setInterval(() => { if (listo()) { clearInterval(ver); clearTimeout(t); ok(); } }, 60);
  s.src = src; s.onerror = () => { clearInterval(ver); clearTimeout(t); s.remove(); no(new Error("El reproductor no cargó. Revisá la conexión.")); };
  document.head.append(s);
});

/* ---- YouTube (reproductor IFrame oficial) ---- */
export const apiYT = () => guion("https://www.youtube.com/iframe_api", () => window.YT && window.YT.Player);
const yt = {
  p: null, sirve: () => false,
  async cargar(l, c, vigente) {
    await apiYT();
    if (!vigente()) return;
    this.sirve = vigente;
    await (this.listo = this.listo || this.armar());
    if (!vigente()) return;
    if (l.k === "d") this.p.loadPlaylist({ listType: "playlist", list: l.id }); else this.p.loadVideoById(l.id);
  },
  armar() {
    setInterval(() => { if (this.sirve() && R.estado === "sonando" && R.link.p === "yt") { R.pos = this.p.getCurrentTime() || 0; R.dur = this.p.getDuration() || R.dur; tiempo(); } }, 500);
    return new Promise((ok) => {
      const p = new YT.Player("v-yt-p", { width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0 },
        events: { onReady: () => { this.p = p; ok(); }, onStateChange: (e) => this.cambio(e.data), onError: (e) => this.error(e.data),
          onAutoplayBlocked: () => { if (this.sirve()) { pasa("pausa"); decir("El navegador frenó el inicio: tocá play."); } } } });
    });
  },
  cambio(n) {
    if (!this.sirve() || !R.link || R.link.p !== "yt") return;
    if (n === 1) pasa("sonando");
    else if (n === 2) pasa("pausa");
    else if (n === 3) pasa("cargando");
    else if (n === 0) {
      if (R.link.k === "d") { const t = (this.p.getPlaylist() || []).length; if (this.p.getPlaylistIndex() < t - 1) return; }
      termino();
    }
  },
  error(n) {
    if (!this.sirve()) return;
    if (n === 101 || n === 150 || n === 153) fallo("YouTube no deja reproducir este video acá.", true);
    else if (n === 100) fallo("Ese video ya no está en YouTube.", true);
    else fallo("YouTube no pudo reproducir el video.");
  },
  play() { this.p && this.p.playVideo(); }, pausa() { this.p && this.p.pauseVideo(); }, ir(s) { this.p && this.p.seekTo(s, true); },
  parar() { this.sirve = () => false; if (this.p) this.p.stopVideo(); },
};

/* ---- SoundCloud (Widget oficial) ---- */
export const apiSC = () => guion("https://w.soundcloud.com/player/api.js", () => window.SC && window.SC.Widget);
export const urlSC = (l) => (l.id ? `https://api.soundcloud.com/${{ c: "tracks", d: "playlists", a: "users" }[l.k]}/${l.id}` : l.u);
const sc = {
  w: null, sirve: () => false,
  async cargar(l, c, vigente) {
    await apiSC();
    if (!vigente()) return;
    this.sirve = vigente;
    const op = { auto_play: true, hide_related: true, show_comments: false, show_user: true, show_reposts: false, show_teaser: false, visual: false };
    if (this.w) { this.w.load(urlSC(l), op); return; }
    const f = document.createElement("iframe");
    f.title = "Reproductor de SoundCloud"; f.allow = "autoplay; encrypted-media"; f.height = "166"; f.width = "100%";
    f.src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent(urlSC(l)) + Object.entries(op).map(([k, v]) => `&${k}=${v}`).join("");
    $("v-sc").replaceChildren(f);
    const w = (this.w = SC.Widget(f)), E = SC.Widget.Events, va = (fn) => (e) => { if (this.sirve() && R.link && R.link.p === "sc") fn(e); };
    w.bind(E.READY, va(() => w.getDuration((ms) => { if (ms) { R.dur = ms / 1000; tiempo(); } })));
    w.bind(E.PLAY, va(() => { pasa("sonando"); w.getDuration((ms) => { if (ms) { R.dur = ms / 1000; tiempo(); } }); }));
    w.bind(E.PAUSE, va(() => { if (R.estado === "sonando") pasa("pausa"); }));
    w.bind(E.PLAY_PROGRESS, va((e) => { R.pos = e.currentPosition / 1000; tiempo(); }));
    w.bind(E.ERROR, va(() => fallo("SoundCloud no pudo reproducir este audio.", true)));
    w.bind(E.FINISH, va(() => {
      if (R.link.k !== "d") return termino();
      w.getCurrentSoundIndex((i) => w.getSounds((s) => { if (i >= s.length - 1) termino(); }));
    }));
  },
  play() { this.w && this.w.play(); }, pausa() { this.w && this.w.pause(); }, ir(s) { this.w && this.w.seekTo(s * 1000); },
  parar() { this.sirve = () => false; if (this.w) this.w.pause(); },
};

/* ---- Archivo guardado en este dispositivo ---- */
const ar = {
  a: null, u: "", sirve: () => false,
  async cargar(l, c, vigente) {
    const blob = await leerAudio(l.id).catch(() => null);
    if (!vigente()) return;
    if (!blob) throw new Error("El archivo guardado ya no está en este dispositivo.");
    this.sirve = vigente;
    const a = this.a || this.armar();
    if (this.u) URL.revokeObjectURL(this.u);
    a.src = this.u = URL.createObjectURL(blob);
    this.anunciar(c);
    try { await a.play(); } catch (e) { if (vigente() && e.name === "NotAllowedError") { pasa("pausa"); decir("El navegador frenó el inicio: tocá play."); } }
  },
  armar() {
    const a = (this.a = new Audio()), va = (f) => () => { if (this.sirve()) f(); };
    a.addEventListener("playing", va(() => pasa("sonando")));
    a.addEventListener("pause", va(() => { if (!a.ended) pasa("pausa"); }));
    a.addEventListener("durationchange", va(() => { if (Number.isFinite(a.duration)) { R.dur = a.duration; tiempo(); } }));
    a.addEventListener("timeupdate", va(() => { R.pos = a.currentTime; tiempo(); }));
    a.addEventListener("ended", va(() => termino()));
    a.addEventListener("error", va(() => fallo("No se pudo leer el archivo guardado.")));
    return a;
  },
  // Controles en la pantalla bloqueada y en los auriculares: al ser un archivo propio, sigue sonando con la pantalla apagada
  anunciar(c) {
    const m = navigator.mediaSession;
    if (!m || !window.MediaMetadata) return;
    m.metadata = new MediaMetadata({ title: c.t, artist: c.a, album: c.d, artwork: /^https:/.test(c.img) ? [{ src: c.img }] : [] });
    const f = { play: () => (R.estado === "listo" ? cargar() : this.play()), pause: () => this.pausa(), nexttrack: () => siguiente(), previoustrack: anterior, seekto: (e) => irA(e.seekTime) };
    for (const k in f) try { m.setActionHandler(k, f[k]); } catch { /* ese control no existe acá */ }
  },
  play() { this.a && this.a.play().catch(() => {}); }, pausa() { this.a && this.a.pause(); }, ir(s) { if (this.a) this.a.currentTime = s; },
  parar() {
    this.sirve = () => false;
    if (!this.u) return;
    this.a.pause(); this.a.removeAttribute("src"); this.a.load(); URL.revokeObjectURL(this.u); this.u = "";
    if (navigator.mediaSession) { navigator.mediaSession.metadata = null; for (const k of ["play", "pause", "nexttrack", "previoustrack", "seekto"]) try { navigator.mediaSession.setActionHandler(k, null); } catch { /* idem */ } }
  },
};

/* ---- Bandcamp (reproductor oficial para insertar) ----
   No recibe órdenes ni avisa nada: se detecta el toque (el foco pasa a su recuadro) y, con la duración, se calcula el final. */
const bc = {
  f: null, reloj: 0,
  cargar(l, c) {
    const f = (this.f = document.createElement("iframe"));
    f.title = "Reproductor de Bandcamp"; f.allow = "autoplay"; f.height = l.k === "d" ? "340" : "120"; f.width = "100%";
    f.src = `https://bandcamp.com/EmbeddedPlayer/${l.k === "d" ? "album" : "track"}=${l.id}/size=large/bgcol=ffffff/linkcol=14213d/tracklist=${l.k === "d"}/artwork=small/transparent=true/`;
    $("v-bc").replaceChildren(f);
    clearInterval(this.reloj);
    let antes = Date.now();
    this.reloj = setInterval(() => {
      const paso = (Date.now() - antes) / 1000;
      antes = Date.now();
      if (R.estado !== "sonando" || !R.link || R.link.p !== "bc") return;
      R.pos += paso; tiempo();
      if (R.dur && R.pos >= R.dur + 4) termino();   // el toque es anterior al sonido: se da margen
    }, 500);
  },
  toque() { pasa(R.estado === "sonando" ? "pausa" : "sonando"); setTimeout(() => window.focus(), 60); },
  parar() { clearInterval(this.reloj); if (this.f) { this.f.remove(); this.f = null; } },
};
window.addEventListener("blur", () => setTimeout(() => { if (bc.f && document.activeElement === bc.f) { bc.f.blur(); bc.toque(); } }, 0));

/* ====================== Recientes, cola guardada y pantalla ====================== */

export let recientes = [];
const MAX_RECIENTES = 50;
export function reciente() {
  const c = actual();
  if (!c || c.id === PRUEBA || recientes[0] === c.id) return;
  recientes = [c.id, ...recientes.filter((x) => x !== c.id)].slice(0, MAX_RECIENTES);
  kv.poner("recientes", recientes).catch(() => {});
}
export function quitarReciente(ids) { const f = new Set([].concat(ids)); recientes = recientes.filter((x) => !f.has(x)); kv.poner("recientes", recientes).catch(() => {}); }

let tCola = 0;
function guardarCola() {
  clearTimeout(tCola);
  tCola = setTimeout(() => { if (!R.prueba) kv.poner("cola", { cola: R.cola, base: R.base, i: R.i, origen: R.origen, azar: R.azar, rep: R.rep }).catch(() => {}); }, 400);
}
export async function retomar() {
  recientes = (await kv.leer("recientes").catch(() => null)) || [];
  const x = await kv.leer("cola").catch(() => null);
  if (x && x.cola.length && !R.cola.length) { Object.assign(R, x, { estado: "listo" }); }
  avisar();
}

let luz = null;   // con un video sonando, el celular no apaga la pantalla (YouTube se corta si se apaga)
async function pantallaEncendida() {
  const hace = R.estado === "sonando" && R.link && R.link.p === "yt" && document.visibilityState === "visible";
  try {
    if (hace && !luz && navigator.wakeLock) { luz = await navigator.wakeLock.request("screen"); luz.addEventListener("release", () => { luz = null; }); }
    else if (!hace && luz) { const x = luz; luz = null; await x.release(); }
  } catch { luz = null; }
}
document.addEventListener("visibilitychange", pantallaEncendida);
