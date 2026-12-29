// Fonoteca — guardado: la biblioteca vive en este dispositivo (IndexedDB) y, con cuenta, en la nube (Firestore).
//
// Canción { id, t título, a artista, d disco, y año, n número, img, dur segundos, k "c" canción | "d" disco completo,
//           l [links], pref link preferido, g [etiquetas], f favorita (cuándo, 0 = no), c creada, m modificada }
// Lista   { id, n nombre, s [ids de canciones], f favorita, o orden manual, c, m }
// Orden   { k qué se ordenó, v [claves o ids, en el orden que eligió la persona], act 1 = se usa | 0 = guardado, pero se eligió otro }
//           k: art, dis, eti, can (las pestañas de la Biblioteca) · a:artista, d:disco, e:etiqueta (los temas de adentro)
//
// En la nube: fonoteca_app/{uid}/partes/{c0…c7 | l | aj}. Cada canción es un texto JSON dentro del mapa «x» de su parte:
// pocas lecturas al abrir, y dos dispositivos que cambian canciones distintas no se pisan. En «aj» van los ajustes («v») y un texto por orden.

/* ====================== Estado ====================== */

import { kv } from "./bd.js";
import { clave, claveLink, leerLink, mismoLink, ORDEN_SUENA, PLAT } from "./fuentes.js";

export const D = { c: new Map(), l: new Map(), o: new Map(), p: new Map(), v: 0, usuario: null, nube: "no" };   // nube: no | conectando | bien | reglas | sinred
const oyentes = new Set();
export const alCambiar = (f) => oyentes.add(f);
export const avisar = () => { D.v++; oyentes.forEach((f) => f()); };

const AJ_INICIAL = { ayudante: "", orden: ORDEN_SUENA.slice(), saltear: false, tema: "auto", ordenListas: "nombre", ordenCanciones: "titulo", ordenArtistas: "nombre", ordenDiscos: "nombre", ordenEtiquetas: "nombre",
  plegado: false, esquina: "bd" };   // reproductor plegado, y en qué esquina queda el video
const AJ_NUBE = ["ayudante", "orden", "saltear"];   // el resto es de cada dispositivo
export const AJ = { ...AJ_INICIAL };
try { Object.assign(AJ, JSON.parse(localStorage.getItem("fonoteca_aj") || "{}")); } catch { /* valores iniciales */ }
AJ.orden = [...AJ.orden.filter((p) => ORDEN_SUENA.includes(p)), ...ORDEN_SUENA.filter((p) => !AJ.orden.includes(p))];
export function ajustar(cambios, deLaNube = false) {
  Object.assign(AJ, cambios);
  try { localStorage.setItem("fonoteca_aj", JSON.stringify(AJ)); } catch { /* sin lugar */ }
  if (!deLaNube && D.usuario && AJ_NUBE.some((k) => k in cambios)) escribir(new Map([["aj", { v: JSON.stringify(Object.fromEntries(AJ_NUBE.map((k) => [k, AJ[k]]))) }]]));
  avisar();
}

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const vacia = () => ({ t: "", a: "", d: "", y: "", n: 0, img: "", dur: 0, k: "c", l: [], pref: "", g: [], f: 0 });
// Todo lo que llega de afuera (respaldo, nube, base local) se revisa: ids simples, plataformas conocidas y textos
const idBien = (id) => /^[\w-]{1,40}$/.test(id || "");
function sana(c) {
  if (!c || !idBien(c.id) || !Array.isArray(c.l)) return null;
  const x = { ...vacia(), ...c, k: c.k === "d" ? "d" : "c", g: [].concat(c.g || []).map(String), dur: +c.dur || 0, n: +c.n || 0, f: +c.f || 0 };
  for (const k of ["t", "a", "d", "y", "img", "pref"]) x[k] = String(x[k] ?? "");
  x.l = c.l.filter((l) => l && (l.u || l.id)).map((l) => ({ ...l, p: PLAT[l.p] ? l.p : "ot", k: l.k === "d" ? "d" : "c", u: String(l.u || "") }));
  return x.l.length ? x : null;
}
const sanaLista = (l) => (l && idBien(l.id) && Array.isArray(l.s) ? { ...l, n: String(l.n || "Lista"), s: l.s.filter(idBien) } : null);
const sanoOrden = (o) => (o && typeof o.k === "string" && Array.isArray(o.v) ? { k: o.k, v: o.v.map(String), act: o.act ? 1 : 0 } : null);
// Lo que la persona eligió de un artista: cuál es (dz: Deezer, mb: MusicBrainz), sus páginas (l) y las que quitó (no). k: el nombre, como lo compara normArtista
const sanoArtista = (a) => (a && typeof a.k === "string" && a.k ? { k: a.k, dz: +a.dz || 0, mb: /^[\w-]{1,40}$/.test(a.mb || "") ? a.mb : "", l: [].concat(a.l || []).map((l) => l && leerLink(l.u)).filter((l) => l && l.k === "a" && l.p !== "ot").map(({ p, k, id, u }) => ({ p, k, u, ...(id ? { id } : {}) })), no: [].concat(a.no || []).filter((p) => PLAT[p]) } : null);

/* ====================== Cambios ====================== */

let tLocal = 0;
function guardarLocal() {
  clearTimeout(tLocal);
  tLocal = setTimeout(() => { if (!D.usuario) kv.poner("local", { c: [...D.c.values()], l: [...D.l.values()], o: [...D.o.values()], p: [...D.p.values()] }).catch(() => {}); }, 150);
}
const parteDe = (id) => "c" + (id.charCodeAt(id.length - 1) % 8);
// Nombre corto y sin signos para guardar un orden en la nube (la clave completa va adentro)
const huella = (t) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of t) { const n = ch.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } return "o" + (a >>> 0).toString(36) + (b >>> 0).toString(36); };

function aplicar(canciones, listas, borrarC = [], borrarL = [], ordenes = [], artistas = []) {
  const x = new Map(), en = (p) => x.get(p) || x.set(p, {}).get(p);
  for (const c of canciones) { D.c.set(c.id, c); en(parteDe(c.id))[c.id] = JSON.stringify(c); }
  for (const l of listas) { D.l.set(l.id, l); en("l")[l.id] = JSON.stringify(l); }
  for (const id of borrarC) { D.c.delete(id); en(parteDe(id))[id] = null; }
  for (const id of borrarL) { D.l.delete(id); en("l")[id] = null; }
  for (const o of ordenes) { D.o.set(o.k, o); en("aj")[huella(o.k)] = JSON.stringify(o); }
  for (const a of artistas) { D.p.set(a.k, a); en("aj")["p" + huella(a.k)] = JSON.stringify(a); }
  if (D.usuario) escribir(x); else guardarLocal();
  avisar();
}
export const guardar = (canciones) => { const m = Date.now(); aplicar([].concat(canciones).map((c) => ({ ...c, m })), []); };
export const guardarLista = (listas) => { const m = Date.now(); aplicar([], [].concat(listas).map((l) => ({ ...l, m: l.m && l.quieta ? l.m : m, quieta: undefined }))); };
export const borrarListas = (ids) => aplicar([], [], [], ids);
export const guardarOrden = (k, v, act = 1) => aplicar([], [], [], [], [{ k, v, act }]);
export const guardarArtista = (a) => aplicar([], [], [], [], [], [sanoArtista(a)].filter(Boolean));
export function borrar(ids) {
  const fuera = new Set(ids), m = Date.now();
  aplicar([], [...D.l.values()].filter((l) => l.s.some((i) => fuera.has(i))).map((l) => ({ ...l, s: l.s.filter((i) => !fuera.has(i)), m })), ids);
}
export function crearLista(n, s = []) {
  const l = { id: nuevoId(), n, s, f: 0, o: Math.max(0, ...[...D.l.values()].map((x) => x.o || 0)) + 1, c: Date.now() };
  guardarLista(l);
  return l.id;
}
export function sumarALista(idLista, ids) {
  const l = D.l.get(idLista), nuevos = [...new Set(ids)].filter((i) => !l.s.includes(i));
  if (nuevos.length) guardarLista({ ...l, s: [...l.s, ...nuevos] });
  return nuevos.length;
}

let iClaves = { v: -1 };
function indice() {   // para reconocer lo repetido
  if (iClaves.v !== D.v) {
    iClaves = { v: D.v, porLink: new Map(), porClave: new Map() };
    for (const c of D.c.values()) {
      c.l.forEach((l) => { iClaves.porLink.set(claveLink(l), c.id); if (l.u) iClaves.porLink.set(l.p + l.u, c.id); });
      iClaves.porClave.set(c.k + clave(c.a, c.t), c.id);
    }
  }
  return iClaves;
}
export const tieneLink = (l) => { const x = indice(); return x.porLink.get(claveLink(l)) || (l.u && x.porLink.get(l.p + l.u)) || ""; };
export const mismaCancion = (a, t, k = "c") => (a && t ? indice().porClave.get(k + clave(a, t)) || "" : "");

// Suma candidatos { t, a, d, y, n, img, dur, l }. Si la canción ya está, le agrega el link en vez de duplicarla.
export function sumar(candidatos, { etiquetas = [] } = {}) {
  const r = { ids: [], nuevas: 0, sumadas: 0, repetidas: 0 }, cambios = new Map(), porClave = new Map(), ahora = Date.now();
  candidatos.forEach((x, i) => {
    const k = x.l.k === "d" ? "d" : "c", l = { p: x.l.p, k, u: x.l.u };
    if (x.l.id) l.id = x.l.id;
    if (x.l.fuera) l.fuera = 1;
    const kc = k + clave(x.a, x.t);
    const id = tieneLink(l) || (x.a && porClave.get(kc)) || mismaCancion(x.a, x.t, k);
    if (id) {
      const c = cambios.get(id) || D.c.get(id), esta = c.l.some((y) => mismoLink(y, l)), g = etiquetas.filter((e) => !c.g.includes(e));
      r[esta ? "repetidas" : "sumadas"]++;
      if (!esta || g.length) cambios.set(id, { ...c, l: esta ? c.l : [...c.l, l], g: [...c.g, ...g], dur: c.dur || x.dur, img: c.img || x.img, d: c.d || x.d, y: c.y || x.y, n: c.n || x.n });
      r.ids.push(id);
    } else {
      const c = { ...vacia(), id: nuevoId() + i.toString(36), t: x.t, a: x.a, d: x.d || "", y: x.y || "", n: x.n || 0, img: x.img || "", dur: x.dur || 0, k, l: [l], g: etiquetas.slice(), c: ahora + i };
      cambios.set(c.id, c);
      if (x.a) porClave.set(kc, c.id);
      r.nuevas++; r.ids.push(c.id);
    }
  });
  if (cambios.size) guardar([...cambios.values()]);
  return r;
}

/* ====================== Respaldo y mezcla ====================== */

export const respaldo = () => ({ app: "fonoteca", v: 1, fecha: new Date().toISOString(), c: [...D.c.values()], l: [...D.l.values()], o: [...D.o.values()], p: [...D.p.values()] });
export function mezclar(datos) {   // une otra biblioteca con esta, sin duplicar
  const pasa = new Map(), cs = new Map(), ls = [];
  for (const s of datos.c || []) {
    const c = sana(s);
    if (!c) continue;
    const id = D.c.has(c.id) ? c.id : tieneLink(c.l[0]) || mismaCancion(c.a, c.t, c.k);
    if (!id) { cs.set(c.id, c); continue; }
    pasa.set(c.id, id);
    const e = cs.get(id) || D.c.get(id), base = id === c.id && (c.m || 0) > (e.m || 0) ? c : e, otra = base === c ? e : c;
    cs.set(id, { ...base, id, l: [...base.l, ...otra.l.filter((l) => !base.l.some((y) => mismoLink(y, l)))], g: [...new Set([...base.g, ...otra.g])], f: base.f || otra.f || 0 });
  }
  for (const s of datos.l || []) {
    const y = sanaLista(s);
    if (!y) continue;
    const l = { ...y, s: [...new Set(y.s.map((i) => pasa.get(i) || i))].filter((i) => cs.has(i) || D.c.has(i)) }, e = D.l.get(l.id);
    ls.push(e ? { ...((l.m || 0) > (e.m || 0) ? l : e), s: [...new Set([...e.s, ...l.s])] } : l);
  }
  const os = (datos.o || []).map(sanoOrden).filter((o) => o && !D.o.has(o.k)).map((o) => ({ ...o, v: [...new Set(o.v.map((i) => pasa.get(i) || i))] }));
  aplicar([...cs.values()], ls, [], [], os, (datos.p || []).map(sanoArtista).filter((a) => a && !D.p.has(a.k)));
  return { canciones: cs.size, listas: ls.length };
}

export async function iniciar() {
  const x = await kv.leer("local").catch(() => null);
  if (x && !D.usuario) {
    D.c = new Map(x.c.map(sana).filter(Boolean).map((c) => [c.id, c])); D.l = new Map(x.l.map(sanaLista).filter(Boolean).map((l) => [l.id, l]));
    D.o = new Map((x.o || []).map(sanoOrden).filter(Boolean).map((o) => [o.k, o])); D.p = new Map((x.p || []).map(sanoArtista).filter(Boolean).map((a) => [a.k, a]));
  }
  avisar();
  let entro = false;
  try { entro = localStorage.getItem("fonoteca_cuenta") === "1"; } catch { /* sin cuenta */ }
  if (entro) reconectar();
}
export function reconectar() { D.nube = "conectando"; avisar(); firebase().catch(() => { D.nube = "sinred"; avisar(); }); }

/* ====================== Cuenta y nube (Firebase) ====================== */

const FB = "https://www.gstatic.com/firebasejs/11.0.2/firebase-";
const REGLAS_VER = "1";   // subir junto con el bloque FONOTECA de firestore.rules (repo notas)
let fb = null, dejar = null, crudo = new Map(), hayParte = new Set(), unida = false;

export function firebase() {
  return fb || (fb = (async () => {
    const [app, auth, fs, { firebaseConfig }] = await Promise.all([import(FB + "app.js"), import(FB + "auth.js"), import(FB + "firestore.js"), import("./firebase-config.js")]);
    const a = app.initializeApp(firebaseConfig, "fonoteca");   // sesión propia: salir acá no cierra las otras apps
    const x = { ...auth, ...fs, au: auth.getAuth(a), bd: null };
    try { x.bd = fs.initializeFirestore(a, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } catch { x.bd = fs.getFirestore(a); }
    auth.onAuthStateChanged(x.au, (u) => (u ? conectar(x, u) : desconectar()));
    return x;
  })().catch((e) => { fb = null; throw e; }));
}
export async function entrarConGoogle() { const x = await firebase(); await x.signInWithPopup(x.au, new x.GoogleAuthProvider()); }
export async function entrarConMail(mail, pass, nueva) { const x = await firebase(); await (nueva ? x.createUserWithEmailAndPassword : x.signInWithEmailAndPassword)(x.au, mail, pass); }
export async function olvide(mail) { const x = await firebase(); await x.sendPasswordResetEmail(x.au, mail); }
export async function salir() { const x = await firebase(); await x.signOut(x.au); }

function conectar(x, u) {
  try { localStorage.setItem("fonoteca_cuenta", "1"); } catch { /* sigue igual */ }
  if (dejar) dejar();
  Object.assign(D, { usuario: { uid: u.uid, mail: u.email || "" }, nube: "conectando", c: new Map(), l: new Map(), o: new Map(), p: new Map() });
  crudo = new Map(); hayParte = new Set(); unida = false;
  avisar();
  const falla = (e) => { console.error(e); D.nube = e.code === "permission-denied" ? "reglas" : "conectando"; avisar(); };
  x.getDoc(x.doc(x.bd, "fonoteca_app_reglasVer", REGLAS_VER)).catch((e) => { if (e.code === "permission-denied") falla(e); });
  dejar = x.onSnapshot(x.collection(x.bd, "fonoteca_app", u.uid, "partes"), { includeMetadataChanges: true }, (s) => {
    let hubo = false;
    s.docChanges().forEach((ch) => {
      hayParte.add(ch.doc.id);
      const p = ch.doc.id, y = ch.doc.data().x || {}, antes = crudo.get(p) || {};
      crudo.set(p, y);
      if (p === "aj") {
        if (y.v && y.v !== antes.v) { try { ajustar(JSON.parse(y.v), true); } catch { /* se ignora */ } }
        for (const id in y) if (id !== "v" && y[id] !== antes[id]) { const art = id[0] === "p"; let o = null; try { o = (art ? sanoArtista : sanoOrden)(JSON.parse(y[id])); } catch { /* dato roto */ } if (o) { (art ? D.p : D.o).set(o.k, o); hubo = true; } }
        return;
      }
      const M = p === "l" ? D.l : D.c;
      for (const id in y) if (y[id] !== antes[id]) { let v = null; try { v = (p === "l" ? sanaLista : sana)(JSON.parse(y[id])); } catch { /* dato roto: se saltea */ } if (v) { M.set(id, v); hubo = true; } }
      for (const id in antes) if (!(id in y)) { M.delete(id); hubo = true; }
    });
    if (!s.metadata.fromCache) {
      if (D.nube !== "bien") { D.nube = "bien"; hubo = true; }
      if (!unida) { unida = true; subirLocal(); }
    }
    if (hubo) avisar();
  }, falla);
}
// Lo que se armó sin cuenta pasa a la nube la primera vez que se entra
async function subirLocal() {
  const x = await kv.leer("local").catch(() => null);
  if (!hayParte.has("aj") && AJ.ayudante) ajustar({ ayudante: AJ.ayudante });
  if (!x || !(x.c.length || x.l.length || (x.o || []).length || (x.p || []).length)) return;
  mezclar(x);
  await kv.borrar("local").catch(() => {});
}
async function desconectar() {
  if (!D.usuario) { if (D.nube !== "no") { D.nube = "no"; avisar(); } return; }
  if (dejar) dejar();
  dejar = null;
  try { localStorage.removeItem("fonoteca_cuenta"); } catch { /* nada */ }
  Object.assign(D, { usuario: null, nube: "no", c: new Map(), l: new Map(), o: new Map(), p: new Map() });
  avisar();
}

async function escribir(porParte) {
  const x = await fb, u = D.usuario;
  if (!x || !u) return;
  const b = x.writeBatch(x.bd);
  for (const [p, cambios] of porParte) {
    const ref = x.doc(x.bd, "fonoteca_app", u.uid, "partes", p), upd = {};
    if (!hayParte.has(p)) { b.set(ref, { v: 1 }, { merge: true }); hayParte.add(p); }
    for (const id in cambios) upd["x." + id] = cambios[id] === null ? x.deleteField() : cambios[id];
    b.update(ref, upd);
  }
  b.commit().catch((e) => { console.error(e); if (e.code === "permission-denied") { D.nube = "reglas"; avisar(); } });
}
