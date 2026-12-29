// Fonoteca — pantallas y acciones. Datos en guardado.js, fuentes en fuentes.js y reproducción en reproductor.js.

import { D, AJ, alCambiar, avisar, ajustar, iniciar, guardar, guardarLista, guardarOrden, guardarArtista, borrar, borrarListas, crearLista, sumarALista, sumar, tieneLink, mismaCancion,
  respaldo, mezclar, reconectar, entrarConGoogle, entrarConMail, olvide, salir } from "./guardado.js";
import { kv } from "./bd.js";
import * as F from "./fuentes.js";
import * as P from "./reproductor.js";
import * as S from "./sinconexion.js";

const { R, actual, elegir, modoDe } = P;
const { PLAT, norm, normArtista } = F;
const APP_VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || "dev";

/* ====================== Utilidades ====================== */

const $ = (s, el = document) => el.querySelector(s);
const E = encodeURIComponent;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const orden = new Intl.Collator("es", { sensitivity: "base", numeric: true }).compare;
const hms = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); };
const largo = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const temas = (n) => `${n} ${n === 1 ? "tema" : "temas"}`;
const megas = (b) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace(".", ",")} MB`);
const enumerar = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a[a.length - 1]);
const web = (u) => (/^https?:\/\//i.test(u || "") ? u : "");   // solo direcciones web en los enlaces y portadas

const TRAZOS = {
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pausa: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
  sig: '<path d="M6 5v14l9-7zM16.5 5H19v14h-2.5z" fill="currentColor"/>', ant: '<path d="M18 5v14l-9-7zM5 5h2.500v14H5z" fill="currentColor"/>',
  azar: '<path d="M3 7h3.500l9 10H20M3 17h3.500l2.500-2.800M13 9.300 15.500 7H20M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500"/>',
  rep: '<path d="M4 12V9.500A2.500 2.500 0 0 1 6.500 7H19M16.500 4.500 19 7l-2.500 2.500M20 12v2.500a2.500 2.500 0 0 1-2.500 2.500H5M7.500 14.500 5 17l2.500 2.500"/>',
  estrella: '<path d="m12 4 2.400 5.100 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.800l5.600-.7z"/>', estrellaL: '<path d="m12 4 2.400 5.100 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.800l5.600-.7z" fill="currentColor"/>',
  mas: '<path d="M12 5.500v.01M12 12v.01M12 18.500v.01" stroke-width="3"/>', asa: '<path d="M5 8.500h14M5 12h14M5 15.500h14"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  bib: '<path d="M4 19V6h4v13zM8 19V4h4v15zM14 6.300l3.800-1.100L21.500 18l-3.800 1.100z"/>', listas: '<path d="M4 6.500h16M4 12h10M4 17.500h8M17 12.500v7l4-3.500z"/>', sumar: '<path d="M12 5v14M5 12h14"/>',
  reloj: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', lupa: '<circle cx="11" cy="11" r="6"/><path d="m15.500 15.500 4.500 4.500"/>',
  atras: '<path d="m14.500 5-7 7 7 7"/>', abajo: '<path d="m5 9 7 7 7-7"/>', arriba: '<path d="M12 19V6M6 11.500 12 6l6 5.500"/>', afuera: '<path d="M10 5H5v14h14v-5M13.500 5H19v5.500M19 5l-8 8"/>', pegar: '<path d="M9 5H6v15h12V5h-3M9 3.500h6v3H9z"/>',
  sube: '<path d="m5 15 7-7 7 7"/>', alerta: '<path d="M12 4 21 19.500H3z"/><path d="M12 10v4.500M12 17v.01"/>', lee: '<path d="M12 4a8 8 0 1 1-8 8"/>', varios: '<path d="M4 6.500 6 8.500 9.500 4.500M4 16.500l2 2 3.500-4M13 6.500h7.500M13 16.500h7.500"/>',
  guardado: '<path d="M12 4v10M7.500 10 12 14.500 16.500 10M5 19.500h14"/>', etiqueta: '<path d="M4 4.500h8l8 8-7.500 7.500-8.500-8.500zM8.500 9v.01"/>',
  tacho: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>', editar: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', cola: '<path d="M4 6.500h16M4 12h16M4 17.500h8M17.500 15v5M15 17.500h5"/>', copiar: '<path d="M9 9h10v11H9zM15 9V4.500H5V16h4"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

let tAviso = 0;
const cartel = $("#aviso");
function aviso(t, accion) {
  if (hoja.open && cartel.parentNode !== hoja) hoja.append(cartel);   // con una hoja abierta, lo de afuera no se puede tocar
  cartel.innerHTML = `<span>${esc(t)}</span>${accion ? `<button type="button" data-a="avisoAccion">${esc(accion.n)}</button>` : ""}`;
  aviso.f = accion && accion.f;
  cartel.classList.add("ver");
  clearTimeout(tAviso); tAviso = setTimeout(() => cartel.classList.remove("ver"), accion ? 7000 : 3800);
}
P.alAvisar(aviso);

// Mensaje debajo de un cuadro de texto: qué está pasando y cómo salió. t: lee | bien | mal | duda
const mensaje = (m) => (m ? `<div class="msj ${m.t}">${ic({ lee: "lee", bien: "ok" }[m.t] || "alerta")}<div><b>${esc(m.que)}</b>${m.hacer ? `<p>${esc(m.hacer)}</p>` : ""}${(m.lista || []).length ? `<ul>${m.lista.map((x) => `<li><span>${esc(x.u)}</span>${esc(x.que)} ${esc(x.hacer || "")}</li>`).join("")}</ul>` : ""}${m.extra || ""}</div></div>` : "");
const lugar = (m) => `<div class="lugar" role="status">${mensaje(m)}</div>`;
const decirEn = (f, m) => { const l = $(".lugar", f); if (l) l.innerHTML = mensaje(m); };
// Todo cuadro para buscar o pegar links tiene su «x», que lo vacía de una vez
const caja = (campo) => `<span class="caja">${campo}<button type="button" class="borra" data-a="vaciarCuadro" aria-label="Borrar el texto">${ic("x")}</button></span>`;

async function copiar(t, msg) {
  try { await navigator.clipboard.writeText(t); }
  catch { const x = document.createElement("textarea"); x.value = t; (hoja.open ? hoja : document.body).append(x); x.select(); document.execCommand("copy"); x.remove(); }
  aviso(msg);
}

/* ====================== Estado de pantalla ====================== */

const V = { sub: "artistas", q: "", plat: new Set(), lista: { ids: [], origen: "" }, hasta: 150, sel: null, grande: false, lleva: false, instalar: null };   // sel: { t: "c" temas | "g" artistas, discos o etiquetas | "l" listas, s: claves }
const TANDA = 150, posicion = new Map();
const ANCHA = matchMedia("(min-width: 1040px)");

const ruta = () => { const p = location.hash.replace(/^#\/?/, "").split("/").map((x) => { try { return decodeURIComponent(x); } catch { return x; } }); return { n: p[0] || "", a: p.slice(1) }; };
const ir = (h) => { V.grande = false; if (location.hash === h) pintar(); else location.hash = h; };

const ixs = {};
function indices(todo = false) {   // artistas, discos y etiquetas de lo que se ve (todo = sin el filtro por plataforma)
  const filtro = todo ? "" : [...V.plat].join(), k = D.v + "|" + filtro;
  if (ixs[todo] && ixs[todo].k === k) return ixs[todo];
  const ix = (ixs[todo] = { k, todas: [], art: new Map(), dis: new Map(), eti: new Map() });
  const en = (m, c, n, extra) => { const x = m.get(c); if (x) x.ids.push(extra.id); else m.set(c, { ...extra, n, k: c, ids: [extra.id] }); };
  for (const c of D.c.values()) {
    if (filtro && !c.l.some((l) => V.plat.has(l.p)) && !(V.plat.has("ar") && S.tiene(c.id))) continue;
    ix.todas.push(c.id);
    en(ix.art, normArtista(c.a), c.a, { id: c.id });
    if (c.d) en(ix.dis, normArtista(c.a) + "|" + norm(c.d), c.d, { id: c.id, a: c.a });
    c.g.forEach((g) => en(ix.eti, norm(g), g, { id: c.id }));
  }
  return ix;
}
const porDisco = (a, b) => { const x = D.c.get(a), y = D.c.get(b); return orden(x.y || "9999", y.y || "9999") || orden(x.d, y.d) || (x.k === "d" ? -1 : 0) - (y.k === "d" ? -1 : 0) || (x.n || 999) - (y.n || 999) || orden(x.t, y.t); };

/* ====================== Órdenes ====================== */

// Cada pestaña de la Biblioteca: el ajuste donde queda elegido y las formas de ordenar. «Manual» se suma siempre (guardado.js, Orden)
const porNombre = (a, b) => orden(a.n || "zzz", b.n || "zzz"), porCantidad = (a, b) => b.ids.length - a.ids.length || porNombre(a, b);
const ultimoDe = (g) => Math.max(...g.ids.map((id) => D.c.get(id).c || 0)), anioDe = (g) => D.c.get(g.id).y || "9999";
const porCampo = (f) => (a, b) => f(D.c.get(a), D.c.get(b));
const ORDENES = {
  art: ["ordenArtistas", { nombre: ["Nombre A-Z", porNombre], mas: ["Más temas", porCantidad], nuevas: ["Últimos agregados", (a, b) => ultimoDe(b) - ultimoDe(a)] }],
  dis: ["ordenDiscos", { nombre: ["Nombre A-Z", porNombre], artista: ["Artista", (a, b) => orden(a.a, b.a) || orden(anioDe(a), anioDe(b))], anio: ["Año", (a, b) => orden(anioDe(a), anioDe(b)) || porNombre(a, b)] }],
  eti: ["ordenEtiquetas", { nombre: ["Nombre A-Z", porNombre], mas: ["Más temas", porCantidad] }],
  can: ["ordenCanciones", { titulo: ["Título", porCampo((x, y) => orden(x.t, y.t))], artista: ["Artista", porCampo((x, y) => orden(x.a, y.a) || orden(x.t, y.t))], nuevas: ["Últimas agregadas", porCampo((x, y) => y.c - x.c)] }],
};
// Adentro de un artista (a:), un disco (d:) o una etiqueta (e:)
const ADENTRO = {
  a: ["Por disco", (ids) => { const x = ids.slice().sort(porDisco); return [...x.filter((id) => D.c.get(id).d), ...x.filter((id) => !D.c.get(id).d)]; }],
  d: ["Por número", (ids) => ids.slice().sort(porDisco)],
  e: ["Por artista", (ids) => ids.slice().sort((a, b) => orden(D.c.get(a).a, D.c.get(b).a) || porDisco(a, b))],
};
const manual = (k) => { const o = D.o.get(k); return o && o.act ? o : null; };
// Con orden a mano: lo que la persona acomodó, y al final lo que se sumó después
function acomodar(k, xs, claveDe = (x) => x) {
  const o = manual(k);
  if (!o) return xs;
  const p = new Map(o.v.map((c, i) => [c, i])), en = (x) => p.get(claveDe(x)) ?? 1e9;
  return xs.slice().sort((a, b) => en(a) - en(b));
}
function enOrden(k, xs) { const [aj, m] = ORDENES[k]; return acomodar(k, xs.slice().sort((m[AJ[aj]] || Object.values(m)[0])[1]), k === "can" ? undefined : (g) => g.k); }
const deAdentro = (k, ids) => acomodar(k, ADENTRO[k[0]][1](ids));
function clavesDe(k) {   // todo lo que entra en un orden, tal como está ahora y sin el filtro por plataforma
  const x = indices(true);
  if (k === "can") return enOrden(k, x.todas);
  if (ORDENES[k]) return enOrden(k, [...x[k].values()]).map((g) => g.k);
  const g = x[{ a: "art", d: "dis", e: "eti" }[k[0]]].get(k.slice(2));
  return g ? deAdentro(k, g.ids) : [];
}
function selOrden(k) {
  const [aj, m] = ORDENES[k] || ["", { auto: ADENTRO[k[0]] }], va = manual(k) ? "manual" : m[AJ[aj]] ? AJ[aj] : Object.keys(m)[0];
  return `<label class="orden"><span>Orden</span><select data-c="orden" data-k="${esc(k)}">${[...Object.entries(m), ["manual", ["Manual (arrastrar)"]]].map(([v, [n]]) => `<option value="${v}"${v === va ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
}

/* ====================== Piezas ====================== */

const tapa = (u, p) => (web(u) ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" draggable="false" data-p="${p || "ot"}">` : `<b class="p-${p || "ot"}"></b>`);
document.addEventListener("error", (e) => { const i = e.target; if (i.tagName === "IMG" && i.parentNode && i.closest(".tapa")) { const b = document.createElement("b"); b.className = "p-" + (i.dataset.p || "ot"); const foto = i.closest("#bu-img"); i.replaceWith(b); if (foto) { BU.sinFoto = true; pintarFicha(); } } }, true);
const platsDe = (c) => [...new Set(c.l.map((l) => l.p))];
const lomos = (c) => { const u = P.elegirLink(c).p; return `<span class="lomos">${platsDe(c).map((p) => `<i class="p-${p}${p === u ? " usa" : ""}"></i>`).join("")}</span>`; };
function estante(ids) {   // cuánto hay de cada plataforma, como lomos en un estante
  const n = {}; let max = 1;
  ids.forEach((id) => { const c = D.c.get(id); if (c) platsDe(c).forEach((p) => { n[p] = (n[p] || 0) + 1; max = Math.max(max, n[p]); }); });
  return `<span class="estante" aria-hidden="true">${F.ORDEN.filter((p) => n[p]).map((p) => `<i class="p-${p}" style="height:${Math.round(30 + 70 * n[p] / max)}%"></i>`).join("")}</span>`;
}
const platsTexto = (ids) => enumerar(F.ORDEN.filter((p) => ids.some((id) => D.c.get(id).l.some((l) => l.p === p))).map((p) => PLAT[p].n));
const duracion = (ids) => ids.reduce((s, id) => s + ((D.c.get(id) || {}).dur || 0), 0);
const boton = (a, icono, texto, clase = "", extra = "") => `<button type="button" class="btn ${clase}" data-a="${a}" ${extra}>${icono ? ic(icono) : ""}<span>${esc(texto)}</span></button>`;
const asa = (n) => `<button type="button" class="asa" aria-label="Mover ${esc(n)} (arrastrar, o flechas arriba y abajo)" title="Arrastrar para ordenar">${ic("asa")}</button>`;
const tilde = (si) => `<span class="tilde">${si ? ic("ok") : ""}</span>`;
const eligiendo = (t) => !!V.sel && V.sel.t === t;
const volver = (h, t) => `<a class="volver" href="${h}">${ic("atras")}${esc(t)}</a>`;

function fila(id, i, o) {
  const c = D.c.get(id);
  if (!c) return "";
  const l = elegir(c), suena = R.origen === o.origen && R.estado !== "vacio" && R.cola[R.i] === id, sel = eligiendo("c"), si = sel && V.sel.s.has(id);
  const sub = [o.sinArtista ? "" : `<b>${esc(c.a || "Sin artista")}</b>`, c.k === "d" ? "<em>Disco completo</em>" : "", !o.sinDisco && c.d && c.k !== "d" ? `<span>${esc(c.d)}</span>` : "",
    modoDe(l) === "afuera" ? `<em>Se abre en ${PLAT[l.p].n}</em>` : ""].filter(Boolean).join("");
  return `<li class="fila${suena ? " suena" : ""}${si ? " elegida" : ""}" data-id="${id}" data-i="${i}">
    <button type="button" class="cuerpo" data-a="tocar"${sel ? ` aria-pressed="${si}"` : ""}${suena ? ' aria-current="true"' : ""}>
      ${lomos(c)}${sel ? tilde(si) : ""}<span class="tapa">${tapa(c.img, P.elegirLink(c).p)}</span>
      <span class="txt"><span class="t">${esc(c.t)}</span><span class="s">${sub}<span class="sr">${enumerar(platsDe(c).map((p) => PLAT[p].n))}</span></span></span>
      ${S.tiene(id) ? `<span class="gd" title="Guardado: suena sin conexión">${ic("guardado")}</span>` : ""}${c.f ? `<span class="fv" title="Favorita">${ic("estrellaL")}</span>` : ""}<span class="dur">${c.dur ? hms(c.dur) : ""}</span></button>
    ${V.sel ? "" : `<button type="button" class="ico" data-a="detalle" aria-label="Opciones de ${esc(c.t)}">${ic("mas")}</button>${o.orden ? asa(c.t) : ""}`}</li>`;
}
function canciones(ids, origen, o = {}) {   // o.orden: dónde se guarda lo que se arrastra
  V.lista = { ids, origen, o: { ...o, origen } };
  const hasta = Math.max(TANDA, V.hasta);
  return `<ol class="filas" id="filas"${o.orden ? ` data-orden="${esc(o.orden)}"` : ""}>${ids.slice(0, hasta).map((id, i) => (o.cortes && o.cortes[i] ? o.cortes[i] : "") + fila(id, i, V.lista.o)).join("")}</ol>${ids.length > hasta ? '<div id="mas"></div>' : ""}`;
}
const verMas = new IntersectionObserver((x) => { if (x.some((e) => e.isIntersecting)) sumarFilas(); }, { rootMargin: "600px" });
function sumarFilas() {
  const { ids, o } = V.lista, d = V.hasta, h = d + TANDA, m = $("#mas"), f = $("#filas");
  if (!m || !f) return;
  f.insertAdjacentHTML("beforeend", ids.slice(d, h).map((id, i) => (o.cortes && o.cortes[d + i] ? o.cortes[d + i] : "") + fila(id, d + i, o)).join(""));
  V.hasta = h;
  if (h >= ids.length) m.remove();
}
// La misma barra en todas las pantallas: reproducir, elegir varios y el orden
const elegirVarios = () => `<button type="button" class="btn cuad" data-a="elegirVarios" aria-label="Seleccionar varios" title="Seleccionar varios">${ic("varios")}</button>`;
const barra = (ids, { orden: k, extra = "", lista = false, sel = ids.length > 1 } = {}) => `<div class="linea"><div class="bots">${ids.length ? boton("todo", "play", "Reproducir", "pri") + boton("aleatorio", "azar", "Aleatorio", "ic-cel") : ""}${extra}</div>${k || sel ? `<div class="bots">${k ? selOrden(k) : ""}${lista ? boton("grupoLista", "listas", "A una lista", "ic-cel") : ""}${sel ? elegirVarios() : ""}</div>` : ""}</div>`;
const vacio = (t, extra = "") => `<div class="vacio"><p>${t}</p>${extra}</div>`;

/* ====================== Biblioteca ====================== */

const SUBS = [["artistas", "Artistas"], ["discos", "Discos"], ["canciones", "Canciones"], ["etiquetas", "Etiquetas"]];

function biblioteca() {
  if (!D.c.size) {
    if (D.nube === "conectando") return vacio("Trayendo tu biblioteca…");
    if (D.nube === "sinred") return vacio("No se pudo conectar con tu cuenta. La biblioteca sigue guardada: revisá la conexión.", boton("reconectar", "", "Reintentar"));
    return `<div class="inicio"><h1>Tu música, esté donde esté</h1><p>Buscá un artista o pegá el link de un tema. Fonoteca lo guarda con su artista y su disco, sin importar si está en YouTube, SoundCloud, Bandcamp o Spotify.</p>
      <a class="btn pri" href="#/agregar">${ic("sumar")}Agregar música</a>${D.usuario ? "" : '<p class="nota">¿Ya la usás en otro dispositivo? <a href="#/ajustes">Entrá con tu cuenta</a> y aparece todo.</p>'}</div>`;
  }
  const usadas = F.ORDEN.filter((p) => [...D.c.values()].some((c) => c.l.some((l) => l.p === p)));
  if (guardadosAca().n) usadas.push("ar");
  return `${sinInternet()}<div class="buscador">${ic("lupa")}${caja(`<input id="bq" type="search" placeholder="Buscar en tu biblioteca" aria-label="Buscar en tu biblioteca" value="${esc(V.q)}">`)}</div>
    <div class="subs" role="tablist">${SUBS.map(([k, n]) => `<button type="button" role="tab" data-a="sub" data-v="${k}" aria-selected="${V.sub === k}">${n}</button>`).join("")}</div>
    ${usadas.length > 1 ? `<div class="chips" aria-label="Filtrar por plataforma">${usadas.map((p) => `<button type="button" class="chip p-${p}" data-a="plat" data-v="${p}" aria-pressed="${V.plat.has(p)}">${p === "ar" ? "Sin conexión" : PLAT[p].n}</button>`).join("")}</div>` : ""}
    <div id="bres">${bibResultado()}</div>`;
}
const guardadosAca = () => S.total((id) => D.c.has(id));
function sinInternet() {
  if (navigator.onLine !== false) return "";
  const n = guardadosAca().n;
  return `<p class="aviso-red">${ic("alerta")}<span>Sin conexión. ${n === 1 ? "Suena el tema que guardaste en este dispositivo." : n ? `Suenan los ${n} temas que guardaste en este dispositivo.` : "Para escuchar así, guardá antes el archivo de algún tema desde sus opciones."}</span></p>`;
}
function bibResultado() {
  const x = indices(), q = norm(V.q);
  if (q) {
    const da = [...x.art.values()].filter((a) => norm(a.n).includes(q)).sort((a, b) => orden(a.n, b.n)).slice(0, 12);
    const dd = [...x.dis.values()].filter((d) => norm(d.n).includes(q)).sort((a, b) => orden(a.n, b.n)).slice(0, 12);
    const dc = x.todas.filter((id) => { const c = D.c.get(id); return norm(c.t + " " + c.a + " " + c.d + " " + c.g.join(" ")).includes(q); }).sort((a, b) => orden(D.c.get(a).t, D.c.get(b).t));
    const nada = !da.length && !dd.length && !dc.length;
    return `${da.length ? `<h2>Artistas</h2>${grupos(da, "artista")}` : ""}${dd.length ? `<h2>Discos</h2>${grupos(dd, "disco")}` : ""}${dc.length ? `<h2>Canciones</h2>${canciones(dc, "busca:" + q)}` : ""}
      ${nada ? vacio(`No tenés nada con «${esc(V.q)}».`) : ""}<p class="nota"><a href="#/agregar" data-a="buscarFuera">Buscar «${esc(V.q)}» en las plataformas</a></p>`;
  }
  if (!x.todas.length) return vacio("Ningún tema en esa plataforma.");
  if (V.sub === "canciones") { const ids = enOrden("can", x.todas); return barra(ids, { orden: "can" }) + canciones(ids, "todas", { orden: "can" }); }
  const [k, tipo, falta] = { artistas: ["art", "artista"], discos: ["dis", "disco", "Todavía ningún tema tiene disco. Se completa solo cuando lo encuentra, o lo escribís en «Editar»."],
    etiquetas: ["eti", "etiqueta", "Las etiquetas sirven para agrupar por lo que quieras: un género, una época, un ensayo. Se escriben en «Editar» o al agregar."] }[V.sub];
  if (!x[k].size) return vacio(falta);
  V.lista = { ids: [], origen: "" };
  return `<div class="linea fin"><div class="bots">${selOrden(k)}${elegirVarios()}</div></div>${grupos(enOrden(k, [...x[k].values()]), tipo, k)}`;
}
function grupos(l, tipo, k = "") {   // filas de artistas, discos o etiquetas. k: el orden que se cambia al arrastrarlas
  const letras = k && !manual(k) && AJ[ORDENES[k][0]] === "nombre" && l.length > 12, sel = eligiendo("g");
  let letra = "";
  return `<ul class="grupos"${k ? ` data-orden="${k}"` : ""}>${l.map((g) => {
    const h = tipo === "disco" ? `#/disco/${E(g.a)}/${E(g.n)}` : `#/${tipo}/${E(g.n || "~")}`, clave = tipo.slice(0, 3) + ":" + g.k, si = sel && V.sel.s.has(clave);
    const c0 = D.c.get(g.ids.find((id) => D.c.get(id).img)) || D.c.get(g.ids[0]), L = (norm(g.n)[0] || "#").toUpperCase(), salto = letras && L !== letra;
    letra = L;
    const fila = `${sel ? tilde(si) : ""}${estante(g.ids)}${tipo === "disco" ? `<span class="tapa">${tapa(c0.img, c0.l[0].p)}</span>` : ""}
      <span class="txt"><span class="t">${esc(g.n || "Sin artista")}</span><span class="s">${tipo === "disco" ? `<b>${esc(g.a)}</b>` : ""}<span>${temas(g.ids.length)}</span><span class="pl">${platsTexto(g.ids)}</span></span></span>`;
    return `${salto ? `<li class="letra" aria-hidden="true">${esc(L)}</li>` : ""}<li class="grupo${si ? " elegida" : ""}" data-g="${esc(clave)}">${sel ? `<button type="button" class="cuerpo" data-a="elegirFila" aria-pressed="${si}">${fila}</button>` : `<a class="cuerpo" href="${h}" draggable="false">${fila}</a>${k ? asa(g.n || "Sin artista") : ""}`}</li>`;
  }).join("")}</ul>`;
}

function artista(n = "") {
  const g = indices().art.get(normArtista(n === "~" ? "" : n));
  if (!g) return volver("#/", "Biblioteca") + vacio(`No hay temas de ${esc(n)}${V.plat.size ? " en las plataformas elegidas" : ""}.`, `<a class="btn" href="#/buscar/0/${E(n)}">Buscar su música</a>`);
  const k = "a:" + g.k, todo = deAdentro(k, g.ids), hay = todo.some((id) => D.c.get(id).d), cortes = {};
  let antes = null;
  todo.forEach((id, i) => {
    const c = D.c.get(id), kd = norm(c.d);
    if (kd !== antes) cortes[i] = c.d ? `<li class="corte"><span class="ct-n"><a href="#/disco/${E(c.a)}/${E(c.d)}" draggable="false">${esc(c.d)}</a>${c.y ? `<span>${esc(c.y)}</span>` : ""}</span>${V.sel ? "" : asa("el disco " + c.d)}</li>` : hay ? `<li class="corte"><span class="ct-n">Sin disco</span>${V.sel ? "" : asa("los temas sin disco")}</li>` : "";
    antes = kd;
  });
  const cuanto = `${datosDe(todo)}. ${esc(platsTexto(todo))}.`;
  if (g.n) { preparar("0", g.n); if (!BU.ubicado && !BU.va && navigator.onLine !== false) ubicar(); }
  return `${volver("#/", "Biblioteca")}${g.n ? cabArtista(g.n, estante(todo), cuanto) : `<div class="cabv">${estante(todo)}<div><h1>Sin artista</h1><p>${cuanto}</p></div></div>`}
    ${barra(todo, { orden: k, lista: true, extra: g.n ? `<a class="btn" href="#/buscar/0/${E(g.n)}">${ic("lupa")}<span>Buscar más</span></a>` : "" })}${canciones(todo, "artista:" + g.k, { sinArtista: true, sinDisco: true, cortes, orden: k })}`;
}
// «12 temas, 48 min, 3 guardados»
const datosDe = (ids) => { const n = ids.filter(S.tiene).length; return [temas(ids.length), duracion(ids) && largo(duracion(ids)), n && `${n} ${n === 1 ? "guardado" : "guardados"} para escuchar sin conexión`].filter(Boolean).join(", "); };
function disco(a = "", d = "") {
  const g = indices().dis.get(normArtista(a) + "|" + norm(d));
  if (!g) return volver("#/", "Biblioteca") + vacio("Ese disco ya no está.");
  const k = "d:" + g.k, ids = deAdentro(k, g.ids), c = D.c.get(ids.find((id) => D.c.get(id).img)) || D.c.get(ids[0]);
  return `${volver(`#/artista/${E(a)}`, a)}<div class="cabv"><span class="tapa gr">${tapa(c.img, c.l[0].p)}</span><div><h1>${esc(g.n)}</h1><p><a href="#/artista/${E(a)}">${esc(a)}</a>${c.y ? ", " + esc(c.y) : ""}</p><p>${datosDe(ids)}</p></div></div>
    ${barra(ids, { orden: k, lista: true })}${canciones(ids, "disco:" + g.k, { sinArtista: true, sinDisco: true, orden: k })}`;
}
function etiqueta(n = "") {
  const g = indices().eti.get(norm(n));
  if (!g) return volver("#/", "Biblioteca") + vacio("Ningún tema tiene esa etiqueta.");
  const k = "e:" + g.k, ids = deAdentro(k, g.ids);
  return `${volver("#/", "Biblioteca")}<div class="cabv">${estante(ids)}<div><h1>${esc(g.n)}</h1><p>${datosDe(ids)}</p></div></div>${barra(ids, { orden: k, lista: true })}${canciones(ids, "etiqueta:" + g.k, { orden: k })}`;
}

/* ====================== Favoritos, Recientes y Listas ====================== */

function favoritos() {
  const ids = [...D.c.values()].filter((c) => c.f).sort((a, b) => b.f - a.f).map((c) => c.id);
  return `<div class="cabv"><div><h1>Favoritos</h1></div></div>${barra(ids)}${ids.length ? canciones(ids, "favoritos", { orden: "favoritos" }) : vacio("Marcá un tema como favorito desde sus opciones o desde el reproductor.")}`;
}
function recientes() {
  const ids = P.recientes.filter((id) => D.c.has(id));
  return `<div class="cabv"><div><h1>Recientes</h1></div></div>${barra(ids)}${ids.length ? canciones(ids, "recientes") : vacio("Acá quedan los últimos 50 temas que escuchaste en este dispositivo.")}`;
}
const ORDEN_LISTAS = { manual: ["Manual (arrastrar)", (a, b) => (a.o || 0) - (b.o || 0)], nombre: ["Nombre A-Z", (a, b) => orden(a.n, b.n)], nombreZ: ["Nombre Z-A", (a, b) => orden(b.n, a.n)],
  nuevas: ["Más nuevas primero", (a, b) => b.c - a.c], viejas: ["Más viejas primero", (a, b) => a.c - b.c], modif: ["Modificadas recientemente", (a, b) => (b.m || 0) - (a.m || 0)],
  mas: ["Más temas", (a, b) => b.s.length - a.s.length], menos: ["Menos temas", (a, b) => a.s.length - b.s.length] };
function listasOrdenadas() {
  const l = [...D.l.values()];
  return { fav: l.filter((x) => x.f).sort((a, b) => b.f - a.f), resto: l.filter((x) => !x.f).sort((ORDEN_LISTAS[AJ.ordenListas] || ORDEN_LISTAS.nombre)[1]) };
}
const filaLista = (l) => {
  const s = l.s.filter((id) => D.c.has(id)), sel = eligiendo("l"), si = sel && V.sel.s.has(l.id);
  const fila = `${sel ? tilde(si) : ""}${estante(s)}<span class="txt"><span class="t">${esc(l.n)}</span><span class="s"><span>${temas(s.length)}</span>${duracion(s) ? `<span>${largo(duracion(s))}</span>` : ""}</span></span>`;
  return `<li class="fila${si ? " elegida" : ""}" data-l="${l.id}">${sel ? `<button type="button" class="cuerpo" data-a="elegirFila" aria-pressed="${si}">${fila}</button>` : `<a class="cuerpo" href="#/lista/${l.id}" draggable="false">${fila}</a>
  <button type="button" class="ico" data-a="favLista" aria-pressed="${!!l.f}" aria-label="${l.f ? "Quitar de favoritas" : "Marcar como favorita"}">${ic(l.f ? "estrellaL" : "estrella")}</button><button type="button" class="ico" data-a="menuLista" aria-label="Opciones de ${esc(l.n)}">${ic("mas")}</button>${asa(l.n)}`}</li>`;
};
function listas() {
  const { fav, resto } = listasOrdenadas();
  return `<div class="cabv"><div><h1>Listas</h1></div></div><div class="linea">${boton("nuevaLista", "sumar", "Nueva lista", "pri")}${D.l.size > 1 ? `<div class="bots"><label class="orden"><span>Orden</span><select data-c="ordenListas">${Object.entries(ORDEN_LISTAS).map(([k, [n]]) => `<option value="${k}"${AJ.ordenListas === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>${elegirVarios()}</div>` : ""}</div>
    ${fav.length ? `<h2>Favoritas</h2><ol class="filas" data-orden="l:fav">${fav.map(filaLista).join("")}</ol>` : ""}${resto.length ? `${fav.length ? "<h2>Otras</h2>" : ""}<ol class="filas" data-orden="l:resto">${resto.map(filaLista).join("")}</ol>` : ""}
    ${D.l.size ? "" : vacio("Una lista puede mezclar temas de cualquier plataforma: por artista, por ánimo, para un viaje.")}`;
}
function lista(id) {
  const l = D.l.get(id);
  if (!l) return volver("#/listas", "Listas") + vacio(D.nube === "conectando" ? "Trayendo tus listas…" : "Esa lista ya no está.");
  const ids = l.s.filter((x) => D.c.has(x));
  return `${volver("#/listas", "Listas")}<div class="cabv" data-l="${id}">${estante(ids)}<div><h1>${esc(l.n)}</h1><p>${datosDe(ids)}</p></div>
    <button type="button" class="ico" data-a="favLista" aria-pressed="${!!l.f}" aria-label="${l.f ? "Quitar de favoritas" : "Marcar como favorita"}">${ic(l.f ? "estrellaL" : "estrella")}</button><button type="button" class="ico" data-a="menuLista" aria-label="Opciones de la lista">${ic("mas")}</button></div>
    ${barra(ids)}${ids.length ? canciones(ids, "lista:" + id, { orden: "lista" }) : vacio("La lista está vacía. En cualquier tema, abrí sus opciones y elegí «Agregar a una lista».", `<a class="btn" href="#/agregar">Agregar música</a>`)}`;
}

/* ====================== Agregar: links y sugerencias de artistas ====================== */

const AG = { texto: "", items: [], lista: "", eti: "", sug: null, hasta: 0, n: 0 };
const TANDA_ART = 25;
function agregar() {
  return `<div class="cabv"><div><h1>Agregar música</h1></div></div>
    <div class="entrada">${caja(`<textarea id="ag" rows="1" placeholder="Un artista, o links de temas" aria-label="Nombre de un artista o links de temas">${esc(AG.texto)}</textarea>`)}${boton("pegar", "pegar", "Pegar", "ic-cel")}</div><div id="agr">${agResultado()}</div>`;
}
agregar.tras = () => { const t = $("#ag"); crecer(t); if (ANCHA.matches || !AG.texto) t.focus({ preventScroll: true }); };
const ajustarAlto = (t) => { t.style.height = "auto"; if (t.value) t.style.height = Math.min(118, t.scrollHeight + 3) + "px"; };
const crecer = (t) => { t.style.height = "auto"; t.style.height = Math.min(AG.items.length ? 76 : 180, t.scrollHeight + 2) + "px"; };

function agResultado() {
  if (AG.items.length) {
    const n = AG.items.filter((x) => x.est !== "mal" && x.l.k !== "a").length, ls = listasOrdenadas();
    return `<ul class="rev">${AG.items.map(filaRev).join("")}</ul>
      ${n ? `<div class="destino"><label>Sumar también a una lista<select data-c="agLista"><option value="">Ninguna</option>${[...ls.fav, ...ls.resto].map((l) => `<option value="${l.id}"${AG.lista === l.id ? " selected" : ""}>${esc(l.n)}</option>`).join("")}<option value="+">Nueva lista…</option></select></label>
      <label>Etiquetas, separadas por coma<input id="agEti" list="etis" value="${esc(AG.eti)}" autocomplete="off"></label>${listaEtis()}${boton("agGuardar", "sumar", `Agregar ${temas(n)}`, "pri", AG.items.some((x) => x.est === "busca") ? "disabled" : "")}</div>` : ""}`;
  }
  if (F.pareceLink(AG.texto)) return lugar({ t: "mal", que: "Ese link no se reconoce.", hacer: "Copiá la dirección completa de un tema, un disco o un artista: en cada app, Compartir y después Copiar enlace." });
  if (AG.texto.trim()) return `<div id="sug">${sugerencias()}</div>`;
  return `<ul class="ayuda"><li><b>Escribí un artista</b> para ver en qué plataformas está y elegir sus temas.</li><li><b>Pegá uno o varios links</b> de YouTube, SoundCloud, Bandcamp o Spotify, todos juntos si querés.</li>
    <li><b>Desde el celular</b>, en la app de cada plataforma tocá Compartir y elegí Fonoteca. Aparece cuando la instalás.</li></ul>`;
}
const listaEtis = () => `<datalist id="etis">${[...indices().eti.values()].map((g) => `<option value="${esc(g.n)}">`).join("")}</datalist>`;
const linkCorto = (u) => { const x = String(u).replace(/^https?:\/\/(www\.)?/, ""); return x.length > 46 ? x.slice(0, 44) + "…" : x; };
function filaRev(x) {
  const p = PLAT[x.l.p].n, quitar = `<button type="button" class="ico" data-a="agQuitar" aria-label="Quitar">${ic("x")}</button>`;
  if (x.est === "mal") return `<li class="rv" data-r="${x.id}"><i class="p-${x.l.p}"></i><div class="campos una">${mensaje({ t: "mal", que: x.aviso, hacer: x.hacer })}<p class="nota">${esc(linkCorto(x.l.u))}</p>${x.l.k === "?" ? "" : boton("agOtraVez", "", "Leer de nuevo", "chico")}</div>${quitar}</li>`;
  if (x.est === "busca") return `<li class="rv" data-r="${x.id}"><i class="p-${x.l.p}"></i><div class="campos una">${mensaje({ t: "lee", que: `Leyendo el link de ${p}…` })}</div></li>`;
  if (x.l.k === "a") return `<li class="rv" data-r="${x.id}"><i class="p-${x.l.p}"></i><span class="tapa red">${tapa(x.img, x.l.p)}</span><div class="campos una"><input data-f="a" value="${esc(x.a)}" aria-label="Nombre del artista" placeholder="¿Cómo se llama el artista?"><p class="nota">Es la página de un artista en ${esc(p)}.</p>${boton("agPagina", "sumar", "Elegir sus temas", "pri")}</div>${quitar}</li>`;
  const ya = tieneLink(x.l), otra = !ya && mismaCancion(x.a, x.t, x.l.k), traer = x.l.k === "d" && (["yt", "sc", "dz"].includes(x.l.p) || (x.l.p === "bc" && F.hayAyudante()));
  return `<li class="rv" data-r="${x.id}"><i class="p-${x.l.p}"></i><span class="tapa">${tapa(x.img, x.l.p)}</span><div class="campos">
      <input data-f="t" value="${esc(x.t)}" aria-label="Título" placeholder="Título"><input data-f="a" value="${esc(x.a)}" aria-label="Artista" placeholder="Artista${x.a ? "" : " (falta)"}" list="arts">${x.l.k === "c" ? `<input data-f="d" value="${esc(x.d)}" aria-label="Disco" placeholder="Disco">` : ""}
      ${!x.a && x.quien && x.quien.length ? `<p class="nota quien">¿De quién es? ${x.quien.map((q) => `<button type="button" class="btn chico" data-a="agQuien" data-v="${esc(q)}">${esc(q)}</button>`).join(" ")}</p>` : ""}
      <p class="nota">${esc(p)}${x.l.k === "d" ? ", disco o lista completa" : ""}${x.dur ? ", " + hms(x.dur) : ""}. ${ya ? "Ya lo tenés." : otra ? "Ya tenés este tema: se le suma este link." : ""} ${esc(x.aviso || "")}</p>${traer ? boton("agTraer", "", "Traer sus temas uno por uno") : ""}</div>
    ${quitar}</li>`;
}
const pintarAg = () => { const r = $("#agr"); if (r) r.innerHTML = agResultado(); };
function pintarRev(x) { const li = $(`[data-r="${x.id}"]`); if (li && !li.contains(document.activeElement)) li.outerHTML = filaRev(x); const b = $('[data-a="agGuardar"]'); if (b) b.disabled = AG.items.some((y) => y.est === "busca"); }

let tAg = 0;
function agCambio(t) {
  AG.texto = t;
  clearTimeout(tAg);
  const ls = F.extraerLinks(t);
  if (ls.length) { reconocer(ls); if ($("#ag")) crecer($("#ag")); return; }
  AG.items = []; AG.sug = null; AG.hasta = TANDA_ART; pintarAg();
  if (t.trim().length > 1 && !F.pareceLink(t)) tAg = setTimeout(() => buscarArtistas(t), 350);
}
const pintarSug = () => { const s = $("#sug"); if (s) s.innerHTML = sugerencias(); };
async function buscarArtistas(t) {
  const vale = () => AG.texto === t, sug = { l: [], ap: [], det: {}, error: null };
  try { sug.l = await F.sugerirArtistas(t); } catch (e) { sug.error = e; }
  if (!vale()) return;
  AG.sug = sug; pintarSug();
  const iguales = sug.l.filter((x) => x.nivel === 0);
  if (!iguales.length) sug.ap = await F.artistasDeApple(t).catch(() => []);
  else await Promise.all(iguales.slice(0, 8).map(async (x) => { const u = await F.ultimoDisco(x.dz).catch(() => null); if (u) sug.det[x.dz] = u; }));   // para distinguir a los que se llaman igual
  if (vale()) pintarSug();
}
const cuantosDiscos = (n) => `${n} ${n === 1 ? "disco o simple" : "discos y simples"}`;
const tuyo = (x, solo) => { const k = normArtista(x.n), g = indices(true).art.get(k); return g && (solo || sabido(x.n).dz === x.dz) ? g : null; };   // con tocayos, solo el que ya elegiste antes
function filaArtista(x, det, solo = true, aca = false) {   // aca: se elige sin salir de la pantalla
  const g = tuyo(x, solo), [abre, cierra] = aca ? [`<button type="button" class="cuerpo" data-a="esteDz" data-v="${x.dz}">`, "</button>"] : [`<a href="#/buscar/${x.dz}/${E(x.n)}">`, "</a>"];
  return `<li>${abre}<span class="tapa red">${tapa(x.img)}</span><span class="txt"><span class="t">${esc(x.n)}</span><span class="s dos-l"><span>${cuantosDiscos(x.discos)}</span>${det ? `<span>Último: ${esc(det.t)}${det.y ? ` (${det.y})` : ""}</span>` : ""}${g ? `<span>${temas(g.ids.length)} en tu biblioteca</span>` : ""}</span></span>${cierra}</li>`;
}
function sugerencias() {
  const t = AG.texto.trim(), n = normArtista(t), s = AG.sug, l = s ? s.l : [];
  const iguales = l.filter((x) => x.nivel === 0), solo = iguales.length === 1;
  const mios = [...indices(true).art.values()].filter((a) => a.n && a.k.includes(n) && !iguales.some((x) => tuyo(x, solo) === a)).slice(0, 4);
  const otros = l.filter((x) => x.nivel > 0), hasta = Math.max(0, AG.hasta - iguales.length);
  const bloque = (tit, filas) => (filas.length ? `<h2>${tit}</h2><ul class="grupos">${filas.join("")}</ul>` : "");
  const busca = !s ? lugar({ t: "lee", que: "Buscando artistas…" }) : s.error ? lugar({ t: "mal", que: s.error.message, hacer: s.error.hacer }) : "";
  const noEsta = s ? `<div class="no-esta"><h2>${iguales.length ? "¿No es ninguno?" : "¿No está el que buscás?"}</h2><p>Buscalo en su plataforma, copiá el link de su página y pegalo acá arriba.</p><div class="bots">${["sp", "yt", "bc", "sc"].map((p) => `<a class="btn chico" href="${esc(F.buscarArtistaAfuera[p](t))}" target="_blank" rel="noopener"><i class="punto p-${p}"></i><span>${PLAT[p].n}</span></a>`).join("")}</div>
      <p class="nota">También podés <a href="#/buscar/0/${E(t)}">seguir con «${esc(t)}»</a> sin elegirlo de la lista, o <a href="#/buscar/0/${E(t)}/tema">buscarlo como tema</a>.</p></div>` : "";
  return `${busca}${bloque("En tu biblioteca", mios.map((a) => `<li><a href="#/buscar/0/${E(a.n)}">${estante(a.ids)}<span class="txt"><span class="t">${esc(a.n)}</span><span class="s"><span>${temas(a.ids.length)}</span></span></span></a></li>`))}
    ${bloque(iguales.length > 1 ? `Hay ${iguales.length} artistas que se llaman así` : "Se llama así", iguales.slice(0, AG.hasta).map((x) => filaArtista(x, s.det[x.dz], solo)))}${iguales.length ? noEsta : ""}
    ${s ? bloque("En el catálogo de Apple Music", s.ap.map((x, i) => `<li><button type="button" class="cuerpo" data-a="deApple" data-i="${i}"><span class="tapa red">${tapa("", "am")}</span><span class="txt"><span class="t">${esc(x.n)}</span><span class="s"><span>${esc(x.gen)}</span></span></span></button></li>`)) : ""}
    ${bloque(iguales.length ? "Parecidos" : "Artistas", otros.slice(0, hasta).map((x) => filaArtista(x)))}
    ${otros.length > hasta ? `<p>${boton("masArtistas", "", `Ver más (${otros.length - hasta})`)}</p>` : ""}
    ${iguales.length ? "" : noEsta}`;
}
async function reconocer(ls, ctx = "") {
  const antes = AG.items;
  AG.items = ls.map((l) => antes.find((x) => F.mismoLink(x.l0, l)) || { id: "r" + ++AG.n, l0: { ...l }, l, est: "busca", t: "", a: "", d: "", img: "", dur: 0, toc: {} });
  pintarAg();
  await Promise.all(AG.items.filter((x) => x.est === "busca" && !x.va).map((x) => { x.va = 1; return leerItem(x, ctx); }));
}
async function leerItem(x, ctx, fresco) {
  const poner = (d) => { for (const k in d) if (!x.toc[k]) x[k] = d[k]; };
  try {
    const d = await F.datosDeLink(x.l, ctx, fresco);
    poner(d); x.est = "ok"; pintarRev(x);
    if (x.l.k === "a") return pintarAg();
    if (!x.a && x.t) { x.quien = await quienPuede(x.t, x.l.k); if (x.quien.length) pintarRev(x); }
    await ubicarEnDisco(x);
  } catch (e) { x.est = "mal"; x.aviso = e.message; x.hacer = e.hacer || "Revisá el link o probá con otro."; pintarAg(); }
}
// Artistas que tienen un tema con ese título, primero los que ya están en la biblioteca
async function quienPuede(t, k) { const m = indices(true).art, ya = (n) => m.has(normArtista(n)); return (await F.quienSera(t, k).catch(() => [])).sort((a, b) => ya(b) - ya(a)).slice(0, 6); }
async function ubicarEnDisco(x) {
  const poner = (d) => { for (const k in d) if (!x.toc[k]) x[k] = d[k]; };
  if (x.l.k === "c" && x.a && !x.d) { const m = await F.completar(x).catch(() => null); if (m) { poner({ d: x.d || m.d, y: x.y || m.y, n: x.n || m.n, dur: x.dur || m.dur, img: x.l.p === "yt" || !x.img ? m.img || x.img : x.img }); pintarRev(x); } }
}
async function temasDe(l, artista) {   // los temas de un disco o lista, uno por uno
  if (l.p === "bc") return (await F.temasDeBandcamp(l, artista)).items;
  if (l.p === "dz") return F.temasDeDeezer(l);
  if (l.p === "sc") return temasSC(l, artista);
  if (F.hayAyudante()) { const r = []; let p = ""; do { const x = await F.listaDeYouTube(l, artista, p); r.push(...x.items); p = x.sig; } while (p && r.length < 300); return r; }
  return F.titulosDeYouTube((await idsDeLista(l.id)).slice(0, 100), artista);
}

/* ---- Lecturas con los reproductores oficiales (sin ayudante) ---- */
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
function cabLector(n) { const x = document.createElement("div"); x.className = "lec-cab"; x.innerHTML = `<span>La lista sale de este reproductor de ${n}</span><button type="button" class="ico" data-a="cerrarLec" aria-label="Cerrar este reproductor" title="Cerrar">${ic("x")}</button>`; return x; }
async function temasSC(l, artista, donde) {
  await P.apiSC();
  const f = document.createElement("iframe"), caja = donde || $("#lector");
  f.title = "SoundCloud"; f.width = "100%"; f.height = "166"; f.allow = "encrypted-media";
  f.src = "https://w.soundcloud.com/player/?show_teaser=false&url=" + E(P.urlSC(l));
  caja.replaceChildren(...(donde ? [cabLector("SoundCloud")] : []), f);
  const w = SC.Widget(f);
  await Promise.race([new Promise((ok) => w.bind(SC.Widget.Events.READY, ok)), espera(12000).then(() => { throw new Error("SoundCloud no respondió."); })]);
  let s = [];
  for (let i = 0; i < 12; i++) { await espera(400); s = await new Promise((ok) => w.getSounds((x) => ok(x || []))); if (s.length && s.every((x) => x.title)) break; }
  if (!donde) f.remove();
  return s.filter((x) => x.title && x.permalink_url).map((x) => F.deSoundCloud(x, artista));
}
// Los videos de un canal, sin ayudante. Con su id (UC…) se conoce su lista; UULF es la que no trae videos cortos.
// Con un @nombre no hay forma directa. Se prueba el canal que encontró la app y después el nombre como usuario antiguo de YouTube, que puede ser de otra persona: por eso se comprueba de quién son los videos
async function idsDeCanal(o, donde) {
  const deId = (id) => idsDeLista("UULF" + id.slice(2), donde).catch(() => idsDeLista("UU" + id.slice(2), donde));
  if (/^UC/.test(o.id)) return deId(o.id);
  const h = BU.info.links.find((l) => l.p === "yt" && /^UC/.test(l.id)), nombre = o.id.replace(/^(@|c\/|user\/)/, "");
  for (const hacer of [h && (() => deId(h.id)), () => idsDeLista(nombre, donde, true)]) {
    const ids = hacer && await hacer().catch(() => null);
    if (ids && await F.esDelCanal(ids, nombre)) return ids;
  }
  if (donde) donde.replaceChildren();
  throw F.falla(`No pude ver los videos de ${o.id[0] === "@" ? o.id : nombre} sin el ayudante.`, "En la PC, entrá al canal en YouTube y tocá «…más», Compartir canal y Copiar ID del canal. Pegalo acá arriba: empieza con UC.");
}
async function idsDeLista(id, donde, usuario) {   // usuario: id es un nombre de usuario antiguo, y se piden los videos que subió
  await P.apiYT();
  const f = document.createElement("iframe"), caja = donde || $("#lector");
  f.title = "YouTube"; f.width = "100%"; f.height = donde ? "220" : "200"; f.allow = "autoplay; encrypted-media; picture-in-picture";
  f.src = `https://www.youtube.com/embed/${usuario ? "?listType=user_uploads&" : "videoseries?"}list=${E(id)}&enablejsapi=1&playsinline=1&rel=0&origin=${E(location.origin)}`;
  caja.replaceChildren(...(donde ? [cabLector("YouTube")] : []), f);
  let mal = false, ids = null;
  const p = await Promise.race([new Promise((ok) => { const y = new YT.Player(f, { events: { onReady: () => ok(y), onError: () => { mal = true; } } }); }), espera(14000).then(() => null)]);
  for (let i = 0; p && i < 16 && !mal && !(ids && ids.length); i++) { await espera(400); ids = p.getPlaylist(); }
  const hay = ids && ids.length;
  if (!donde || !hay) caja.replaceChildren();
  if (!hay) throw new Error(mal ? "YouTube no deja leer estos videos desde otras páginas. Con el ayudante sí se puede." : "YouTube no informó los videos de esa lista.");
  return ids;
}

/* ====================== Buscar: dónde está un artista y qué temas elegir ====================== */

const BU = { k: "" };
const PANELES = ["sp", "yt", "bc", "sc"];
let paginas = {}, fichas = {};   // de este dispositivo. paginas: el número de Deezer que se dedujo de un tema (y lo elegido antes de la v0.0.4). fichas: lo que se encontró de cada artista, para no buscarlo cada vez
const DIAS_FICHA = 14 * 864e5;
// Lo que la persona eligió para un artista (va con la cuenta): le gana siempre a lo que encuentra la app
function sabido(n) {
  const k = normArtista(n), a = D.p.get(k), v = paginas[k] || {};
  if (!a) return { dz: v.dz || 0, mb: "", l: v.links || [], no: [] };
  return { ...a, dz: a.dz || v.dz || 0 };
}
function guardarSabido(n, r) {
  const k = normArtista(n), era = sabido(n), otra = normArtista(BU.n || "") === k && BU.info;
  if (otra) otra.links = otra.links.filter((l) => !era.l.some((y) => F.mismoLink(y, l)));   // la que se reemplaza no vuelve como si la hubiera encontrado la app
  const x = { k, dz: r.dz || 0, mb: r.mb || "", l: r.l, no: r.no };
  if (paginas[k]) { delete paginas[k]; kv.poner("paginas", paginas).catch(() => {}); }
  if (JSON.stringify(D.p.get(k)) !== JSON.stringify(x)) guardarArtista(x);
}
function recordar(n, x) {
  const e = sabido(n), l = (x.links || []).map(linkDe), otro = x.dz && e.dz && e.dz !== x.dz;   // si eligió a otro con el mismo nombre, las páginas del anterior no sirven
  guardarSabido(n, { dz: x.dz || e.dz, mb: x.mb || (otro ? "" : e.mb), l: otro ? l : [...l, ...e.l.filter((y) => !l.some((z) => z.p === y.p))], no: otro ? [] : e.no.filter((p) => !l.some((z) => z.p === p)) });
}
// BU es el artista a la vista, en su perfil o en Buscar: pasar de una pantalla a la otra no vuelve a buscar nada
function preparar(dz, n, modo = "") {
  const k = [dz, n, modo].join("|"), sabe = modo ? { dz: 0, l: [], no: [] } : sabido(n);
  if (BU.k && BU.modo === modo && (modo ? BU.k === k : normArtista(BU.n) === normArtista(n) && (+dz || sabe.dz || BU.dz) === BU.dz)) { if (V.abrirEn) BU.p = V.abrirEn; V.abrirEn = V.foto = ""; return; }
  if (+dz && !modo) { recordar(n, { dz: +dz }); sabe.l = sabido(n).l; }
  const g = modo ? null : fichas[normArtista(n)], num = +dz || sabe.dz, f = g && (!num || g.dz === num) ? g : {}, d = num || f.dz || 0, iguales = f.iguales || [];
  Object.assign(BU, { k, dz: d, n, modo, img: V.foto || f.img || "", sinFoto: false, ficha: f.ficha || null, iguales, tocayos: d || iguales.length < 2 ? [] : iguales,
    info: { mb: f.mb || null, candidatos: f.candidatos || [], dudoso: !!f.dudoso, links: [...sabe.l, ...(f.links || []).filter((l) => !sabe.l.some((y) => F.mismoLink(y, l)))], buscando: false },
    ubicado: Date.now() - (f.t || 0) < DIAS_FICHA, va: false, vez: (BU.vez || 0) + 1, p: V.abrirEn || "sp", sel: new Map(), pag: {}, q: n });
  V.abrirEn = V.foto = "";
}
function guardarFicha() {
  const suyas = sabido(BU.n).l, i = BU.info, f = { dz: BU.dz, img: BU.img, ficha: BU.ficha, iguales: BU.iguales.slice(0, 20), mb: i.mb, candidatos: i.candidatos, dudoso: i.dudoso, links: i.links.filter((l) => !suyas.some((y) => F.mismoLink(y, l))), t: Date.now() };
  if (navigator.onLine === false || !(f.img || f.links.length || f.mb || f.iguales.length || f.candidatos.length)) return;   // sin resultados puede ser un corte: se vuelve a intentar
  fichas[normArtista(BU.n)] = f; kv.poner("fichas", fichas).catch(() => {});
}
// Encabezado del artista: el mismo en su perfil (que suma cuánto hay guardado) y en Buscar
const fotoDe = () => (BU.sinFoto || /\/artist\/\//.test(BU.img) ? "" : BU.img);   // Deezer manda una dirección con el número vacío cuando no hay foto
const cabArtista = (n, est = "", cuanto = "") => { const f = fotoDe(); return `<div class="cabv art"><span id="bu-img" class="tapa gr red"${f ? "" : " hidden"}>${tapa(f)}</span>${est ? `<span id="bu-est"${f ? " hidden" : ""}>${est}</span>` : ""}<div><h1>${esc(n)}</h1>${cuanto ? `<p class="cuanto">${est}<span>${cuanto}</span></p>` : ""}<p id="bu-sub">${subFicha()}</p></div></div><div id="bu-links">${linksFicha()}</div>`; };
function buscar(dz = "0", n = "", modo = "") {
  preparar(dz, n, modo);
  if (V.antes != null) { if (!/^#\/buscar\//.test(V.antes)) BU.vuelve = V.antes || "#/"; V.antes = null; }   // de dónde se vino: ahí lleva «Volver»
  if (!modo && !BU.ubicado && !BU.va) ubicar();
  return `${volver(BU.vuelve || (indices(true).art.has(normArtista(n)) && !modo ? "#/artista/" + E(n) : "#/agregar"), "Volver")}${cabArtista(n)}
    <div class="subs" role="tablist">${PANELES.map((p) => `<button type="button" role="tab" class="p-${p}" data-a="panel" data-v="${p}" aria-selected="${BU.p === p}">${PLAT[p].n}</button>`).join("")}</div>
    <div id="pan"><div id="pan-a"></div><div id="pan-m" role="status"></div><div id="pan-c"></div><div id="lec"></div><div id="pan-b"></div></div>`;
}
buscar.tras = () => { cortarLecturas(); pintarPanel(); cargarPanel(); };
// Al redibujar o cambiar de pestaña, el reproductor del que se leía ya no está: esa lectura se empieza de nuevo
const cortarLecturas = () => Object.values(BU.pag).forEach((g) => { if (g && g.est === "carga") { g.est = g.items.length ? "ok" : ""; g.turno++; } });
function subFicha() {   // qué se sabe del artista y, si hay más de uno con ese nombre, cómo elegir
  if (BU.modo) return "Resultados para ese tema.";
  const i = BU.info, mb = i.mb, f = BU.ficha, elegir = (t) => `<button type="button" class="enlace" data-a="otroArtista">${t}</button>`;
  const datos = [mb && [mb.pais, mb.desde && "desde " + mb.desde].filter(Boolean).join(", "), f && `${cuantosDiscos(f.discos)}${f.ult ? `. Último: ${f.ult.t}${f.ult.y ? ` (${f.ult.y})` : ""}` : ""}`].filter(Boolean).map((x) => esc(x) + ".").join(" ");
  const resto = BU.tocayos.length ? `Hay ${BU.tocayos.length} artistas que se llaman así: ${elegir("elegir cuál es")}.` : i.buscando ? "Buscando sus páginas oficiales…" : !BU.ubicado || PANELES.some(oficial) || sabido(BU.n).no.length ? ""
    : ruta().n === "artista" ? "No encontré sus páginas oficiales." : "No encontré sus páginas oficiales: podés buscarlo en cada plataforma." + (i.dudoso ? ` MusicBrainz conoce a ${i.candidatos.length === 1 ? "uno que se llama" : `${i.candidatos.length} que se llaman`} igual: ${elegir("ver si es")}.` : "");
  return [datos, resto].filter(Boolean).join(" ");
}
const linksFicha = () => (BU.modo ? "" : `<p class="paginas">${F.ORDEN.map(oficial).filter(Boolean).map((l) => `<a class="chip p-${l.p}" href="${esc(l.u)}" target="_blank" rel="noopener">${PLAT[l.p].n}${ic("afuera")}</a>`).join("")}<button type="button" class="enlace" data-a="editarPaginas">Editar links</button></p>`);
function pintarFicha() {
  const im = $("#bu-img"), f = fotoDe(), pone = (el, h) => { if (el.html !== h) el.innerHTML = el.html = h; };
  if (!im || V.lleva || !["artista", "buscar"].includes(ruta().n)) return;
  pone($("#bu-sub"), subFicha()); pone($("#bu-links"), linksFicha());
  im.hidden = !f; if (f) pone(im, tapa(f));
  if ($("#bu-est")) $("#bu-est").hidden = !!f;
}
async function ubicar(pedido) {   // pedido: el de MusicBrainz que eligió la persona
  const v = ++BU.vez, vale = () => BU.vez === v;
  BU.va = true; BU.info.buscando = true;
  const iguales = pedido ? BU.iguales : await F.tocayos(BU.n), { mb, l: suyas } = sabido(BU.n), mbid = pedido || mb;
  if (!vale()) return;
  if (!pedido) {
    if (!BU.dz && iguales.length === 1) BU.dz = iguales[0].dz;
    BU.iguales = iguales; BU.tocayos = BU.dz ? [] : iguales;
    const x = iguales.find((y) => y.dz === BU.dz);
    if (x) { if (x.img && x.img !== BU.img) { BU.img = x.img; BU.sinFoto = false; } BU.ficha = { ...BU.ficha, discos: x.discos }; F.ultimoDisco(x.dz).then((u) => { if (vale() && u) { BU.ficha.ult = u; pintarFicha(); if (BU.ubicado) guardarFicha(); } }, () => {}); }
    pintarFicha();
  }
  await F.ubicarArtista({ dz: pedido ? 0 : BU.dz, nombre: BU.n, mbid, links: [...suyas, ...BU.info.links.filter((l) => !suyas.some((y) => F.mismoLink(y, l)))], unico: iguales.length < 2 }, (info) => {
    if (!vale()) return;
    if (mbid) info.candidatos = BU.info.candidatos;
    BU.info = info;
    if (!info.buscando) { BU.va = false; BU.ubicado = true; guardarFicha(); }
    pintarFicha();
    if (ruta().n === "buscar") { pintarPanel(); cargarPanel(); }
  });
}
const pagDe = (p) => BU.pag[p] || (BU.pag[p] = { est: "", items: [], sig: "", msg: null, msj: null, hecho: "", turno: 0 });   // msg: cómo salió la lista de temas · msj: cómo salió la lectura de los links pegados
// La página del artista en una plataforma: la que eligió la persona o, si no, la que encontró la app (en YouTube, mejor el canal con su id)
const hallada = (p, suyas) => { const l = BU.info.links.filter((x) => x.p === p && !suyas.some((y) => F.mismoLink(x, y))); return l.find((x) => p !== "yt" || /^UC/.test(x.id)) || l[0]; };
function oficial(p) {
  const s = BU.modo ? { l: [], no: [] } : sabido(BU.n);
  return s.l.find((l) => l.p === p) || (s.no.includes(p) ? undefined : hallada(p, s.l));
}
const EDITABLES = ["sp", "yt", "bc", "sc", "dz", "am"];
function hojaPaginas() {
  const s = sabido(BU.n), fila = (p) => {
    const o = oficial(p), mia = s.l.some((l) => l.p === p), no = s.no.includes(p);
    return `<div class="pg p-${p}" data-p="${p}"><label for="pg-${p}">${PLAT[p].n}</label><small>${mia ? "Elegido por vos" : no ? "Lo quitaste" : o ? "Lo encontró la app" : ""}</small>${caja(`<input id="pg-${p}" value="${esc(o ? o.u : "")}" placeholder="Sin link" inputmode="url" autocomplete="off" spellcheck="false">`)}${mia || no ? `<button type="button" class="enlace" data-a="paginaAuto">Volver al que encuentre la app</button>` : ""}${lugar()}</div>`;
  };
  abrirHoja(`${cabH("Links de " + BU.n)}<p class="nota">Son sus páginas en cada plataforma. Los temas que ya guardaste no cambian.</p>
    <form data-s="paginas">${[...EDITABLES, ...F.ORDEN.filter((p) => !EDITABLES.includes(p) && oficial(p))].map(fila).join("")}
    <p class="nota">En YouTube, lo más seguro es el ID del canal, que empieza con UC. Está en la PC, en su canal: «…más», Compartir canal, Copiar ID del canal. Con un @nombre, sus videos no siempre se pueden ver acá sin el ayudante.</p>
    <div class="bots"><button class="btn pri"><span>Guardar</span></button>${boton("cerrarHoja", "", "Cancelar")}</div></form>
    ${BU.iguales.length > 1 ? `<p>¿No es este artista? <button type="button" class="enlace" data-a="otroArtista" data-v="1">Elegir otro que se llama igual</button></p>` : ""}`, "pags");
}
const deQuien = () => (BU.modo ? "" : BU.n);

function panel() {
  const p = BU.p, g = pagDe(p), o = oficial(p), con = F.hayAyudante(), n = PLAT[p].n;
  const buscarla = `<a class="btn" href="${esc(o ? o.u : (BU.modo ? F.buscarAfuera : F.buscarArtistaAfuera)[p](BU.q || BU.n))}" target="_blank" rel="noopener">${ic("afuera")}<span>${o ? `Abrir su página en ${n}` : `Buscar «${esc(BU.n)}» en ${n}`}</span></a>`;
  const pegar = `<form class="entrada" data-s="pegarAca">${caja(`<textarea rows="1" name="t" placeholder="Pegá links de ${esc(n)}" aria-label="Pegar links de ${esc(n)}"></textarea>`)}<button class="btn pri"><span>Leer</span></button></form>`;
  let arriba = pegar, pista = "";
  if (p === "yt" && con) {
    arriba = `<form class="entrada" data-s="buscarYT">${caja(`<input name="q" type="search" value="${esc(BU.q)}" placeholder="Buscar en YouTube" aria-label="Buscar en YouTube">`)}<button class="btn"><span>Buscar</span></button></form>` + pegar;
    if (o) pista = `<p class="nota">${g.hecho === "canal" ? "Son los videos de su canal oficial." : `<button type="button" class="enlace" data-a="canal">Ver los videos de su canal oficial</button>`}</p>`;
  } else if (p === "yt" && (g.msg || !o)) pista = `<p class="nota">Para buscar en YouTube desde acá hace falta el <a href="#/ajustes">ayudante</a>. Mientras tanto, buscá allá, copiá los links y pegalos arriba.</p>${buscarla}`;
  else if (p === "sc" && !o) pista = `<p class="nota">No encontré su perfil oficial. Buscalo en SoundCloud y pegá arriba el link del perfil, para ver sus temas, o el de cada tema.</p>${buscarla}`;
  else if (p === "bc" && !(o && con)) pista = `<p class="nota">${con ? "No encontré su página oficial: pegala arriba y se ven sus discos." : `Para ver sus temas desde acá hace falta el <a href="#/ajustes">ayudante</a>.`} También podés pegar los links de los temas, o el código de «Share / Embed» de Bandcamp, que hace que el tema suene acá.</p>${buscarla}`;
  else if (p === "sp") pista = `<p class="nota">Spotify no permite listar sus temas en otras apps. ${o ? "Abrí su página" : "Buscalo allá"}, y en cada tema o disco tocá Compartir y después Copiar enlace. Podés pegar varios juntos.</p>${buscarla}`;
  const lista = `${g.est === "carga" || (p === "yt" && !con && o && !g.est && BU.info.buscando) ? lugar({ t: "lee", que: `Buscando temas en ${n}…` }) : g.msg ? lugar({ t: "mal", que: g.msg.message, hacer: g.msg.hacer }) : ""}
    ${g.items.length ? `<ul class="filas cands">${g.items.map((x, i) => filaCand(x, i)).join("")}</ul>` : g.est === "ok" && !g.msg ? '<p class="nota">No hay temas para mostrar.</p>' : ""}${g.sig ? `<p>${boton("masCand", "", "Ver más")}</p>` : ""}`;
  return { a: arriba, m: mensaje(g.msj), c: pista, b: lista };
}
function pintarPanel() {   // #lec queda quieto: ahí está el reproductor oficial del que se leen los temas
  if (!$("#pan")) return;
  const x = panel(), A0 = $("#pan-a");
  if (A0.html !== x.a) { A0.innerHTML = A0.html = x.a; }   // solo si cambió: no se pierde lo que se está escribiendo
  for (const k of ["m", "c"]) { const el = $("#pan-" + k); if (el.html !== x[k]) el.innerHTML = el.html = x[k]; }
  $("#pan-b").innerHTML = x.b;
}
function filaCand(x, i) {
  const k = F.claveLink(x.l), ya = tieneLink(x.l), otra = !ya && mismaCancion(x.a, x.t, x.l.k), si = BU.sel.has(k), d = x.l.k === "d";
  return `<li class="fila cand${si ? " elegida" : ""}${x.de ? " hija" : ""}" data-i="${i}"><button type="button" class="cuerpo" data-a="${ya ? "irACancion" : "elegirCand"}" aria-pressed="${si}"${ya ? ` data-id="${ya}"` : ""}><span class="tilde">${si || ya ? ic("ok") : ""}</span><span class="tapa">${tapa(x.img, x.l.p)}</span>
      <span class="txt"><span class="t">${esc(x.t)}</span><span class="s">${ya ? "<em>Ya lo tenés</em>" : otra ? "<em>Se suma a un tema que ya tenés</em>" : ""}${d ? "<em>Disco completo</em>" : ""}${x.canal || (BU.modo && x.a) ? `<span>${esc(x.canal || x.a)}</span>` : x.d && !d ? `<span>${esc(x.d)}</span>` : ""}</span></span><span class="dur">${x.dur ? hms(x.dur) : ""}</span></button>
    ${d ? `<button type="button" class="btn chico" data-a="abrirDisco">${x.abierto ? "Ocultar temas" : "Ver temas"}</button>` : `<button type="button" class="ico" data-a="probar" aria-label="Escuchar ${esc(x.t)}">${ic("play")}</button>`}</li>`;
}
async function cargarPanel(pedido) {
  const p = BU.p, g = pagDe(p), k = BU.k, o = oficial(p), con = F.hayAyudante();
  if (!pedido && (g.est || (BU.info.buscando && !o))) return;   // ya está, o todavía se busca su página oficial
  let hacer = null;
  if (p === "yt" && con) hacer = pedido === "texto" || pedido === "mas-texto" || !o ? async () => { const r = await F.buscarEnYouTube(BU.q || BU.n, deQuien(), pedido === "mas-texto" ? g.sig : ""); g.hecho = "texto"; return r; } : async () => { const r = await F.listaDeYouTube(o, deQuien(), pedido === "mas-canal" ? g.sig : ""); g.hecho = "canal"; return r; };
  else if (p === "yt" && o && BU.info.buscando && !/^UC/.test(o.id)) return;   // con un @nombre ayuda conocer el canal que encuentre la app
  else if (p === "yt" && o) hacer = async () => {
    if (!g.ids) g.ids = await idsDeCanal(o, $("#lec"));
    const n = g.items.filter((x) => !x.pegado).length + (g.salto || 0), lote = g.ids.slice(n, n + 24), items = await F.titulosDeYouTube(lote, deQuien());
    g.salto = (g.salto || 0) + lote.length - items.length; g.hecho = "canal";
    return { items, sig: n + 24 < g.ids.length ? "si" : "" };
  };
  else if (p === "sc" && o) hacer = async () => ({ items: await temasSC(o, deQuien(), $("#lec")), sig: "" });
  else if (p === "bc" && o && con) hacer = async () => ({ items: (await F.temasDeBandcamp(o, deQuien())).items, sig: "" });
  if (!hacer) return;
  const t = ++g.turno;
  g.est = "carga"; g.msg = null; if (!/^mas/.test(pedido || "")) g.items = g.items.filter((x) => x.pegado);
  pintarPanel();
  try { const r = await hacer(); if (BU.k !== k || g.turno !== t) return; g.items.push(...r.items.filter((x) => !g.items.some((y) => F.mismoLink(x.l, y.l)))); g.sig = r.sig; }
  catch (e) { if (g.turno !== t) return; g.msg = e.message ? e : { message: "No se pudo leer la lista." }; g.sig = ""; }
  g.est = "ok";
  if (BU.k === k && BU.p === p && ruta().n === "buscar") pintarPanel();
}

/* ====================== Ajustes ====================== */

function ajustes() {
  const estado = { no: "", sinred: "", conectando: "Conectando…", bien: "Tu biblioteca está sincronizada.", reglas: "Firebase todavía no acepta los datos de Fonoteca: faltan publicar sus reglas." }[D.nube];
  const todos = S.total(), aca = guardadosAca(), sel = (k, ops) => `<select data-c="${k}">${ops.map(([v, n]) => `<option value="${v}"${AJ[k] === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
  return `<div class="cabv"><div><h1>Cuenta y ajustes</h1></div></div>
  <section class="aj"><h2>Cuenta</h2>${D.usuario ? `<p>Entraste como <b>${esc(D.usuario.mail)}</b>. ${estado}</p>${boton("salir", "", "Salir de la cuenta")}` : `<p>Sin cuenta, la biblioteca queda en este dispositivo. Con cuenta, se ve igual en el celular y en la PC. Sirve la misma que usás en ANote y Listas.</p>${D.nube === "conectando" ? "<p>Conectando…</p>" : D.nube === "sinred" ? `<p>No se pudo conectar con tu cuenta. ${boton("reconectar", "", "Reintentar", "chico")}</p>` : ""}
    <div class="bots">${boton("google", "", "Entrar con Google", "pri")}${boton("mail", "", "Entrar con mail")}</div>`}</section>
  <section class="aj"><h2>Ayudante</h2><p>Permite buscar en YouTube y leer las páginas de Bandcamp desde Fonoteca. Es un script gratuito en tu cuenta de Google. <a href="https://github.com/luchorcompartidos/fonoteca#ayudante" target="_blank" rel="noopener">Ver cómo se crea</a>.</p>
    <form class="entrada" data-s="ayudante">${caja(`<input name="u" value="${esc(AJ.ayudante)}" placeholder="https://script.google.com/macros/s/…/exec" aria-label="Dirección del ayudante" inputmode="url" autocomplete="off">`)}<button class="btn"><span>Guardar y probar</span></button>${lugar(F.hayAyudante() ? { t: "bien", que: "El ayudante está configurado." } : null)}</form></section>
  <section class="aj"><h2>Sin conexión</h2><p>Un tema suena sin internet si guardás su archivo de audio: abrí sus opciones y elegí «Guardar para escuchar sin conexión». Los archivos quedan solo en este dispositivo.</p>
    ${todos.n ? `<p><b>${temas(aca.n)}</b> ${aca.n === 1 ? "guardado" : "guardados"}, ${megas(aca.tam)}.${todos.n > aca.n ? ` Hay además ${todos.n - aca.n === 1 ? "un archivo de un tema que no está" : `${todos.n - aca.n} archivos de temas que no están`} en esta biblioteca (${megas(todos.tam - aca.tam)}).` : ""}</p><div class="bots">${boton("verGuardados", "guardado", "Ver cuáles")}${boton("borrarGuardados", "tacho", "Borrar los archivos", "peligro")}</div>` : '<p class="nota">Todavía no guardaste ninguno.</p>'}</section>
  <section class="aj"><h2>Qué link suena</h2><p>Cuando un tema está en más de una plataforma, se usa la primera de este orden: arrastralas para cambiarlo. En cada tema podés elegir otra.</p>
    <ol class="ordenp" data-orden="plat">${AJ.orden.map((p) => `<li data-v="${p}"><i class="p-${p}"></i><span>${PLAT[p].n}</span><small>${{ dentro: "Suena acá", toque: "Suena acá, tocando su play", afuera: "Se abre en su sitio" }[PLAT[p].modo]}</small>${asa(PLAT[p].n)}</li>`).join("")}</ol>
    <label class="si"><input type="checkbox" data-c="saltear"${AJ.saltear ? " checked" : ""}> Al reproducir una lista, saltear lo que no suena solo (Bandcamp, Spotify y otros)</label></section>
  <section class="aj"><h2>Aspecto</h2><label class="orden"><span>Tema</span>${sel("tema", [["auto", "El del dispositivo"], ["claro", "Claro"], ["oscuro", "Oscuro"]])}</label></section>
  <section class="aj"><h2>Respaldo</h2><p>Un archivo con toda la biblioteca y las listas. Al importarlo se suma a lo que ya tenés.</p><div class="bots">${boton("exportar", "", "Exportar")}${boton("importar", "", "Importar")}</div></section>
  ${matchMedia("(display-mode: standalone)").matches ? "" : `<section class="aj"><h2>Instalar</h2><p>Instalada, Fonoteca aparece en el menú Compartir del celular.</p>${boton("instalar", "", "Instalar la app")}</section>`}
  <p class="nota">Los datos de artistas y discos salen de Deezer, Apple Music, MusicBrainz y Wikidata. La música de las plataformas suena siempre en su reproductor oficial. Fonoteca ${esc(APP_VERSION)}.</p>`;
}

/* ====================== Dibujar ====================== */

const VISTAS = { "": biblioteca, artista, disco, etiqueta, listas, lista, agregar, buscar, favoritos, recientes, ajustes };
const NAV = [["", "bib", "Biblioteca", ["", "artista", "disco", "etiqueta"]], ["listas", "listas", "Listas", ["listas", "lista"]], ["agregar", "sumar", "Agregar", ["agregar", "buscar"]], ["favoritos", "estrella", "Favoritos", ["favoritos"]], ["recientes", "reloj", "Recientes", ["recientes"]]];
let hash = null;
function pintar() {
  const r = ruta(), f = VISTAS[r.n] || biblioteca, v = $("#vista"), misma = hash === location.hash;
  if (!misma) { V.antes = hash; V.hasta = TANDA; if (V.sel) V.sel = null; }
  const y = misma ? v.scrollTop : posicion.get(location.hash) || 0, conF = misma && document.activeElement && v.contains(document.activeElement) ? document.activeElement.id : "";
  hash = location.hash;
  v.innerHTML = f(...r.a);
  if (f.tras) f.tras(...r.a);
  v.scrollTop = y;
  if (conF && $("#" + conF)) $("#" + conF).focus({ preventScroll: true });
  verMas.disconnect(); if ($("#mas")) verMas.observe($("#mas"));
  $("#nav").innerHTML = NAV.map(([h, i, n, de]) => `<a href="#/${h}"${de.includes(r.n) ? ' aria-current="page"' : ""} class="${h === "agregar" ? "suma" : ""}">${ic(i)}<span>${n}</span></a>`).join("");
  $("#irAjustes").innerHTML = `${ic("ajustes")}${D.nube === "reglas" ? "<b></b>" : ""}`;
  pintarAcc();
}
const repintar = () => { const n = ruta().n; if (V.lleva || n === "agregar") return; if (n === "buscar") { pintarPanel(); pintarAcc(); return; } if (n === "ajustes" && $("#vista").contains(document.activeElement) && document.activeElement.tagName === "INPUT") return; pintar(); };
let tRe = 0;
alCambiar(() => { cancelAnimationFrame(tRe); tRe = requestAnimationFrame(() => { repintar(); pintarSon(); }); });

// Barra de lo elegido. En el celular entran todas las acciones: ícono y una palabra
const accion = (a, icono, texto, clase = "", d = "") => `<button type="button" class="acc-b ${clase}" data-a="${a}" ${d}>${ic(icono)}<span>${texto}</span></button>`;
function pintarAcc() {
  const a = $("#acc"), n = ruta().n, enBuscar = n === "buscar", b = enBuscar ? (BU.sel ? BU.sel.size : 0) : V.sel ? V.sel.s.size : 0;
  a.hidden = enBuscar ? !b : !V.sel;
  const elige = !a.hidden && !ANCHA.matches;
  if (elige !== !!V.eligeAca) { V.eligeAca = elige; V.abierto = false; pintarSon(); }
  if (a.hidden) { a.innerHTML = ""; return; }
  const cab = (salir, todos, listo) => `<div class="acc-cab"><button type="button" class="ico" data-a="${salir}" aria-label="Terminar la selección">${ic("x")}</button><b role="status">${b} ${b === 1 ? "elegido" : "elegidos"}</b>${boton(todos, "", listo ? "Ninguno" : "Todos", "chico")}</div>`;
  if (enBuscar) { const p = elegibles(); a.innerHTML = `${cab("candNada", "candTodos", p.length && p.every((x) => BU.sel.has(F.claveLink(x.l))))}<div class="acc-bot">${accion("candBib", "sumar", "A Biblioteca", "pri")}${accion("candLista", "listas", "A una lista")}</div>`; return; }
  const d = b ? "" : "disabled", deListas = V.sel.t === "l", todos = clavesALaVista();
  a.innerHTML = `${cab("selFin", "selTodo", todos.length && b === todos.length)}<div class="acc-bot">${accion("selTocar", "play", "Reproducir", "", d)}${accion("selCola", "cola", "A la cola", "", d)}${accion("selLista", "listas", deListas ? "A otra lista" : "A una lista", "", d)}
    ${accion("selFav", "estrella", deListas ? "Favoritas" : "Favoritos", "", d)}${deListas ? "" : accion("selEti", "etiqueta", "Etiquetar", "", d) + accion("selAudio", "guardado", "Guardar", "", d)}
    ${n === "lista" ? accion("selSacar", "x", "Quitar", "", d) : n === "recientes" ? accion("selOlvidar", "x", "Quitar", "", d) : ""}${accion("selBorrar", "tacho", "Eliminar", "peligro", d)}</div>`;
}
const elegibles = () => pagDe(BU.p).items.filter((x) => !tieneLink(x.l) && !x.abierto);

/* ---- Selección múltiple ---- */
const claveLi = (li) => (li.dataset.id ? ["c", li.dataset.id] : li.dataset.g ? ["g", li.dataset.g] : li.dataset.l ? ["l", li.dataset.l] : null);
const clavesALaVista = () => (V.sel.t === "c" ? V.lista.ids : [...document.querySelectorAll(V.sel.t === "g" ? "#vista [data-g]" : "#vista li[data-l]")].map((li) => claveLi(li)[1]));
function empezarSel(li) {
  const [t, k] = li ? claveLi(li) : [$("#vista [data-g]") && !$("#filas") ? "g" : $("#vista li[data-l]") ? "l" : "c", ""];
  V.sel = { t, s: new Set(k ? [k] : []), ult: k };
  history.pushState({ sel: 1 }, "");   // «Atrás» termina la selección sin salir de la pantalla
  pintar();
}
function terminarSel() { V.sel = null; pintar(); if (history.state && history.state.sel) history.back(); }
function marcarLi(li, si) { li.classList.toggle("elegida", si); $(".cuerpo", li).setAttribute("aria-pressed", si); $(".tilde", li).innerHTML = si ? ic("ok") : ""; }
function alternarSel(li, tramo) {   // tramo = con Mayúsculas: también todo lo que hay en el medio
  const k = claveLi(li)[1], s = V.sel.s, si = !s.has(k), v = clavesALaVista(), i = v.indexOf(k), j = v.indexOf(V.sel.ult);
  for (const x of tramo && j >= 0 ? v.slice(Math.min(i, j), Math.max(i, j) + 1) : [k]) { if (si) s.add(x); else s.delete(x); }
  V.sel.ult = k;
  document.querySelectorAll("#vista li").forEach((x) => { const c = claveLi(x); if (c && c[0] === V.sel.t && x.classList.contains("elegida") !== s.has(c[1])) marcarLi(x, s.has(c[1])); });
  pintarAcc();
}
function elegidas() {   // los temas de lo elegido, en el orden en que se ven
  const { t, s } = V.sel, x = indices(), cs = clavesALaVista().filter((k) => s.has(k));
  if (t === "c") return cs;
  const de = (k) => (t === "l" ? D.l.get(k).s : deAdentro({ art: "a:", dis: "d:", eti: "e:" }[k.slice(0, 3)] + k.slice(4), (x[k.slice(0, 3)].get(k.slice(4)) || { ids: [] }).ids));
  return [...new Set(cs.flatMap(de))].filter((id) => D.c.has(id));
}

/* ---- Reproductor ---- */
// Barra abajo (celular), pantalla completa (V.grande, en el celular) o columna a la derecha (pantallas anchas). Plegado queda solo la barra;
// si suena YouTube, el video sigue a la vista en una esquina: sus reglas no permiten que suene escondido ni a menos de 200 × 200 px.
const enColumna = () => ANCHA.matches && !AJ.plegado;
const plegado = () => AJ.plegado || (V.eligeAca && !V.abierto);   // en el celular, mientras se elige se pliega solo para que quede lugar (V.abierto = lo desplegaron igual)
const ventana = `<div class="vt"><button type="button" class="ico" data-a="plegar"></button><button type="button" class="ico" data-a="cerrarSon" aria-label="Cerrar el reproductor" title="Cerrar">${ic("x")}</button></div>`;
$("#yt-cab").innerHTML = `<span class="mover" title="Arrastrar a otra esquina">${ic("asa")}<span>Mover</span></span>${ventana}`;
$("#son-cab").innerHTML = `<button type="button" class="ico" data-a="achicar" aria-label="Achicar el reproductor">${ic("abajo")}</button><b id="son-de"></b>${ventana}`;
$("#ctl").innerHTML = `<div class="prog"><input type="range" id="pos" min="0" max="0" value="0" step="1" aria-label="Avance del tema"><span id="t1"></span><span id="t2"></span></div>
  <div class="ctl-f"><button type="button" class="ct" data-a="agrandar"></button><div class="bs"><button type="button" class="ico" data-a="azar" aria-label="Aleatorio">${ic("azar")}</button><button type="button" class="ico" data-a="anterior" aria-label="Anterior">${ic("ant")}</button><button type="button" class="ico toca" data-a="alternar"></button><button type="button" class="ico" data-a="siguiente" aria-label="Siguiente">${ic("sig")}</button><button type="button" class="ico" data-a="rep" aria-label="Repetir"></button></div>${ventana}</div>
  <p id="son-msg"></p><div class="ctl-m"></div>`;
let firmaCola = "", moviendo = false;
const nombreOrigen = () => { const [t, k] = R.origen.split(/:(.*)/s); return t === "lista" ? (D.l.get(k) || {}).n || "Lista" : { todas: "Canciones", favoritos: "Favoritos", recientes: "Recientes", artista: (actual() || {}).a, disco: (actual() || {}).d, etiqueta: k, busca: "Búsqueda" }[t] || "Cola"; };
function pintarSon() {
  const c = actual(), s = $("#son"), hay = !!c && R.estado !== "vacio";
  const clase = (n, si) => document.body.classList.toggle(n, !!si), grande = hay && V.grande && !ANCHA.matches;
  s.hidden = !hay; clase("con-son", hay); clase("grande", grande); clase("col", enColumna()); clase("plegado", plegado() && !grande);
  document.title = hay && /sonando|espera|afuera/.test(R.estado) ? `${c.t}${c.a ? ", " + c.a : ""}` : "Fonoteca";
  if (!hay) { clase("flota", false); firmaCola = ""; marcarSuena(); return; }
  const l = R.link || elegir(c), modo = modoDe(l), activo = R.estado !== "listo";
  s.dataset.v = !activo ? "" : modo === "afuera" ? "af" : l.p; s.dataset.e = R.estado;
  clase("flota", plegado() && !grande && s.dataset.v === "yt"); document.body.dataset.esq = AJ.esquina;
  document.querySelectorAll('[data-a="plegar"]').forEach((b) => { b.innerHTML = ic(plegado() ? "sube" : "abajo"); b.title = plegado() ? "Desplegar" : "Plegar"; b.setAttribute("aria-label", b.title + " el reproductor"); b.hidden = !ANCHA.matches && !/^(yt|bc)$/.test(s.dataset.v); });
  $("#son-de").textContent = R.prueba ? "Prueba: todavía no está en tu biblioteca" : nombreOrigen();
  $(".ct", s).innerHTML = `${lomos(c)}<span class="tapa">${tapa(c.img, P.elegirLink(c).p)}</span><span class="txt"><span class="t">${esc(c.t)}</span><span class="s"><b>${esc(c.a || "Sin artista")}</b><span>${PLAT[l.p].n}</span></span></span>`;
  $(".ct", s).setAttribute("aria-label", `${c.t}, de ${c.a}. Ver el reproductor`);
  const t = $(".toca", s), suena = R.estado === "sonando" || R.estado === "cargando", manual = activo && modo !== "dentro";
  t.innerHTML = ic(suena ? "pausa" : "play"); t.setAttribute("aria-label", suena ? "Pausar" : "Reproducir"); t.disabled = manual; t.classList.toggle("carga", R.estado === "cargando");
  $('[data-a="azar"]', s).setAttribute("aria-pressed", R.azar);
  const rp = $('[data-a="rep"]', s); rp.innerHTML = ic("rep") + (R.rep === 2 ? "<b>1</b>" : ""); rp.setAttribute("aria-pressed", R.rep > 0); rp.title = ["No repetir", "Repetir la lista", "Repetir el tema"][R.rep];
  $("#son-msg").textContent = R.estado === "espera" ? `Tocá play en el recuadro de Bandcamp.${R.dur && R.cola.length > 1 ? " Al terminar, la lista sigue sola." : ""}` : modo === "toque" && activo && R.estado === "pausa" ? "Cuenta en pausa. Si seguís escuchando, tocá Siguiente al terminar." : "";
  if (s.dataset.v === "af") $("#v-af").innerHTML = `<span class="tapa gr">${tapa(c.img, l.p)}</span><div><p>Este tema está en ${PLAT[l.p].n}.${R.cola.length > 1 ? " Cuando termine, volvé y tocá Siguiente." : ""}</p><a class="btn pri" href="${esc(web(l.u))}" target="_blank" rel="noopener" data-a="abrioAfuera">${ic("afuera")}Abrir en ${PLAT[l.p].n}</a>${R.prueba ? "" : `<a class="enlace" href="#/buscar/0/${E(c.a + " " + c.t)}/tema" data-a="cerrarGrande">Buscarlo en otra plataforma</a>`}</div>`;
  const otros = [...(!R.prueba && S.tiene(c.id) ? [P.ARCHIVO(c.id)] : []), ...c.l].filter((x) => F.claveLink(x) !== F.claveLink(l));
  $(".ctl-m", s).innerHTML = R.prueba ? boton("probGuardar", "sumar", "Agregar a Biblioteca", "pri") : `<button type="button" class="ico" data-a="favActual" aria-pressed="${!!c.f}" aria-label="Favorita">${ic(c.f ? "estrellaL" : "estrella")}</button><button type="button" class="ico" data-a="listaActual" aria-label="Agregar a una lista">${ic("listas")}</button><button type="button" class="ico" data-a="detalleActual" aria-label="Opciones del tema">${ic("mas")}</button>${otros.map((x) => `<button type="button" class="chip p-${x.p}" data-a="usarLink" data-k="${esc(F.claveLink(x))}">Pasar ${x.p === "ar" ? "al archivo guardado" : "a " + PLAT[x.p].n}</button>`).join("")}`;
  pintarTiempo();
  const f = R.cola.join() + "|" + R.i + "|" + D.v;
  if (f !== firmaCola && !V.lleva && (V.grande || enColumna())) {
    firmaCola = f;
    const d = Math.max(0, R.i - 40), h = R.i + 160;
    $("#cola").innerHTML = R.prueba ? "" : `<div class="cola-c"><h2>En cola</h2><span>${temas(R.cola.length)}</span><button type="button" class="enlace" data-a="vaciar">Vaciar</button></div><ol class="filas" id="colaL" data-orden="cola" data-d="${d}">${R.cola.slice(d, h).map((id, j) => { const x = D.c.get(id); return x ? `<li class="fila${d + j === R.i ? " suena" : ""}" data-id="${id}" data-q="${d + j}"><button type="button" class="cuerpo" data-a="saltarA">${lomos(x)}<span class="txt"><span class="t">${esc(x.t)}</span><span class="s"><b>${esc(x.a)}</b></span></span><span class="dur">${x.dur ? hms(x.dur) : ""}</span></button><button type="button" class="ico" data-a="quitarCola" aria-label="Quitar de la cola">${ic("x")}</button>${asa(x.t)}</li>` : ""; }).join("")}</ol>`;
    const act = $("#colaL .suena"); if (act && V.grande) act.scrollIntoView({ block: "nearest" });
  }
  marcarSuena();
}
function pintarTiempo() {
  const p = $("#pos"), max = Math.round(R.dur || 0), con = R.link && modoDe(R.link) !== "afuera" && R.estado !== "listo";
  p.max = max || 1; p.disabled = !con || !max || modoDe(R.link) !== "dentro";
  if (!moviendo) p.value = Math.min(R.pos, max || 1);
  p.style.setProperty("--p", max ? (100 * p.value) / max + "%" : "0%");
  $("#t1").textContent = con ? hms(moviendo ? p.value : R.pos) : ""; $("#t2").textContent = max ? hms(max) : "";
}
P.alTiempo(pintarTiempo);
P.alCambiarR(pintarSon);
function marcarSuena() {   // señala el tema que suena, solo en la pantalla desde donde se reprodujo
  const id = R.estado !== "vacio" && R.origen === V.lista.origen ? R.cola[R.i] : "";
  document.querySelectorAll("#filas .fila").forEach((x) => x.classList.toggle("suena", x.dataset.id === id));
}
ANCHA.addEventListener("change", () => { firmaCola = ""; pintarSon(); });
// Dónde está la parte útil de la pantalla: el video que flota se ubica en sus esquinas
const medirVista = () => { const r = $("#vista").getBoundingClientRect(), e = document.documentElement; for (const [k, n] of [["--va", r.top], ["--vd", innerWidth - r.right], ["--vb", innerHeight - r.bottom], ["--vi", r.left]]) e.style.setProperty(k, Math.max(0, Math.round(n)) + "px"); };
new ResizeObserver(medirVista).observe($("#vista"));
addEventListener("resize", medirVista);
$("#yt-cab").addEventListener("pointerdown", (e) => {   // mover el video a otra esquina
  const m = e.target.closest(".mover"), caja = $("#v-yt");
  if (!m || e.button) return;
  e.preventDefault(); m.setPointerCapture(e.pointerId); caja.classList.add("va");
  const mueve = (ev) => { caja.style.translate = `${ev.clientX - e.clientX}px ${ev.clientY - e.clientY}px`; };
  const fin = (ev) => {
    m.removeEventListener("pointermove", mueve); caja.classList.remove("va");
    const r = caja.getBoundingClientRect(), v = $("#vista").getBoundingClientRect(); caja.style.translate = "";
    if (ev.type === "pointerup") ajustar({ esquina: (r.top + r.height / 2 < v.top + v.height / 2 ? "a" : "b") + (r.left + r.width / 2 < v.left + v.width / 2 ? "i" : "d") });
  };
  m.addEventListener("pointermove", mueve); m.addEventListener("pointerup", fin, { once: true }); m.addEventListener("pointercancel", fin, { once: true });
});

/* ====================== Hojas (diálogos) ====================== */

const hoja = $("#hoja");
function abrirHoja(h, clase = "", quieta = false) {
  const y = quieta && hoja.open ? hoja.scrollTop : 0;
  document.body.append(cartel); hoja.className = clase; hoja.innerHTML = h;
  if (!hoja.open) hoja.showModal();
  hoja.append(cartel); hoja.scrollTop = y;
}
const cerrarHoja = () => { if (hoja.open) hoja.close(); };
hoja.addEventListener("click", (e) => { if (e.target === hoja) cerrarHoja(); });
hoja.addEventListener("close", () => { document.body.append(cartel); if (hoja.alCerrar) { const f = hoja.alCerrar; hoja.alCerrar = null; f(); } });
const cabH = (t) => `<div class="hc"><h2>${esc(t)}</h2><button type="button" class="ico" data-a="cerrarHoja" aria-label="Cerrar">${ic("x")}</button></div>`;
function confirmar(t, texto, ok) { return new Promise((r) => { let v = false; abrirHoja(`${cabH(t)}<p>${esc(texto)}</p><div class="bots">${boton("confirmarSi", "", ok, "peligro")}${boton("cerrarHoja", "", "Cancelar")}</div>`); confirmar.si = () => { v = true; cerrarHoja(); }; hoja.alCerrar = () => r(v); }); }
function pedir(t, etiqueta, valor = "", ok = "Guardar") { return new Promise((r) => { let v = null; abrirHoja(`${cabH(t)}<form data-s="pedir"><label>${esc(etiqueta)}<input name="v" value="${esc(valor)}" required maxlength="120" autocomplete="off"></label><div class="bots"><button class="btn pri">${esc(ok)}</button></div></form>`); const i = $("input", hoja); i.focus(); i.select(); pedir.va = (x) => { v = x.trim(); cerrarHoja(); }; hoja.alCerrar = () => r(v); }); }
async function elegirLista(ids) {
  const { fav, resto } = listasOrdenadas();
  abrirHoja(`${cabH("Agregar a una lista")}<ul class="opc"><li><button type="button" data-a="aListaNueva">${ic("sumar")}Nueva lista</button></li>${[...fav, ...resto].map((l) => `<li><button type="button" data-a="aLista" data-v="${l.id}">${ic(l.f ? "estrellaL" : "listas")}<span>${esc(l.n)}</span><small>${ids.length && ids.every((i) => l.s.includes(i)) ? "Ya está" : temas(l.s.length)}</small></button></li>`).join("")}</ul>`);
  elegirLista.ids = ids;
}
function ponerEnLista(idL, ids) { const n = sumarALista(idL, ids), l = D.l.get(idL); aviso(n ? `${n === 1 ? "Agregado" : `${n} temas agregados`} a «${l.n}».` : `Ya ${ids.length === 1 ? "estaba" : "estaban"} en «${l.n}».`, { n: "Ver", f: () => ir("#/lista/" + idL) }); }

const opcion = (a, i, t, cl = "", extra = "") => `<li><button type="button" class="${cl}" data-a="${a}">${ic(i)}<span>${esc(t)}</span>${extra}</button></li>`;
function detalle(id, o = {}) {   // o.edita: clave del link que se está cambiando · o.msj: mensaje debajo de los links
  const c = D.c.get(id), r = ruta();
  if (!c) return;
  const u = F.claveLink(elegir(c)), g = S.tiene(id) && S.guardados.get(id);
  const filaLink = (l) => {
    const k = F.claveLink(l), usa = k === u, n = PLAT[l.p].n;
    if (o.edita === k) return `<li class="ed" data-k="${esc(k)}"><i class="p-${l.p}"></i><form data-s="cambiarLink"><label>Link de ${n}${caja(`<textarea name="u" rows="2" placeholder="Pegá el link nuevo" spellcheck="false">${esc(l.u)}</textarea>`)}</label>${lugar()}<div class="bots"><button class="btn pri"><span>Leer y actualizar</span></button>${boton("noEditarLink", "", "Cancelar")}</div></form></li>`;
    return `<li data-k="${esc(k)}"><i class="p-${l.p}"></i><button type="button" class="ln" data-a="preferir" aria-pressed="${usa}"><b>${n}</b><small>${l.x ? "No funcionó la última vez" : usa ? "Es el que suena" : "Tocá para que suene este"}</small></button><a class="ico" href="${esc(web(l.u))}" target="_blank" rel="noopener" aria-label="Abrir en ${n}" title="Abrir">${ic("afuera")}</a><button type="button" class="ico" data-a="copiarLink" aria-label="Copiar el link de ${n}" title="Copiar">${ic("copiar")}</button><button type="button" class="ico" data-a="editarLink" aria-label="Editar el link de ${n}" title="Editar el link">${ic("editar")}</button>${c.l.length > 1 ? `<button type="button" class="ico" data-a="quitarLink" aria-label="Quitar el link de ${n}" title="Quitar">${ic("x")}</button>` : ""}</li>`;
  };
  const archivo = g ? `<li data-k="${esc(F.claveLink(P.ARCHIVO(id)))}"><i class="p-ar"></i><button type="button" class="ln" data-a="preferirArchivo" aria-pressed="${S.usa(id)}"><b>Archivo guardado</b><small>${S.usa(id) ? "Es el que suena, también sin conexión" : "Tocá para que suene este"}, ${megas(g.tam)}</small></button><button type="button" class="ico" data-a="quitarArchivo" aria-label="Borrar el archivo guardado" title="Borrar el archivo">${ic("tacho")}</button></li>` : "";
  abrirHoja(`<div data-id="${id}"><div class="hc"><span class="tapa gr">${tapa(c.img, P.elegirLink(c).p)}</span><div><h2>${esc(c.t)}</h2><p>${c.a ? `<a href="#/artista/${E(c.a)}" data-a="irDeHoja">${esc(c.a)}</a>` : "Sin artista"}</p>${c.d && c.k !== "d" ? `<p><a href="#/disco/${E(c.a)}/${E(c.d)}" data-a="irDeHoja">${esc(c.d)}</a>${c.y ? " (" + esc(c.y) + ")" : ""}</p>` : ""}${c.g.length ? `<p class="nota">${esc(c.g.join(", "))}</p>` : ""}</div><button type="button" class="ico" data-a="cerrarHoja" aria-label="Cerrar">${ic("x")}</button></div>
    <ul class="links">${archivo}${c.l.map(filaLink).join("")}</ul>
    <form class="entrada" data-s="otroLink">${caja(`<input name="u" placeholder="Pegá otro link de este tema" aria-label="Otro link de este tema" autocomplete="off">`)}<button class="btn"><span>Sumar</span></button>${lugar(o.msj)}</form>
    <ul class="opc">${opcion("dTocar", "play", "Reproducir")}${opcion("dSigue", "sig", "Reproducir a continuación")}${opcion("dCola", "cola", "Agregar a la cola")}${opcion("dFav", c.f ? "estrellaL" : "estrella", c.f ? "Quitar de Favoritos" : "Agregar a Favoritos")}${opcion("dLista", "listas", "Agregar a una lista")}${opcion("dEditar", "editar", "Editar título, artista, disco y etiquetas")}${c.k === "d" ? "" : opcion("dAudio", "guardado", g ? "Cambiar el archivo guardado" : "Guardar para escuchar sin conexión")}
    <li><a href="#/buscar/0/${E(c.a + " " + c.t)}/tema" data-a="irDeHoja">${ic("lupa")}<span>Buscarlo en otras plataformas</span></a></li>${V.lista.ids.includes(id) && $("#filas") ? opcion("dElegir", "varios", "Seleccionar varios") : ""}
    ${r.n === "lista" ? opcion("dSacar", "x", "Quitar de esta lista") : r.n === "recientes" ? opcion("dOlvidar", "x", "Quitar de Recientes") : ""}${opcion("dBorrar", "tacho", "Eliminar de la biblioteca", "peligro")}</ul></div>`, "alta", o.quieta);
  if (o.edita) { const t = $(".ed textarea", hoja); t.focus(); t.select(); }
}
function editar(id) {
  const c = D.c.get(id), campo = (n, t, v, x = "") => `<label>${t}<input name="${n}" value="${esc(v)}" autocomplete="off" ${x}></label>`;
  abrirHoja(`${cabH("Editar")}<form data-s="editar" data-id="${id}">${campo("t", "Título", c.t, "required")}${campo("a", "Artista", c.a, 'list="arts2"')}<datalist id="arts2">${[...indices().art.values()].map((g) => `<option value="${esc(g.n)}">`).join("")}</datalist>${campo("d", "Disco", c.d)}<div class="dos">${campo("n", "Número de tema", c.n || "", 'inputmode="numeric" pattern="[0-9]*"')}${campo("y", "Año", c.y, 'inputmode="numeric" pattern="[0-9]{4}"')}</div>${campo("g", "Etiquetas, separadas por coma", c.g.join(", "), 'list="etis"')}${listaEtis()}<div class="bots"><button class="btn pri">Guardar</button>${boton("cerrarHoja", "", "Cancelar")}</div></form>`);
}
// Guardar para escuchar sin conexión: uno o varios temas, con archivos que la persona ya tiene
function hojaAudio(ids) {
  const cs = ids.map((id) => D.c.get(id)).filter((c) => c && c.k !== "d"), uno = cs.length === 1 && cs[0];
  if (!cs.length) return aviso("Los discos completos no se pueden guardar: separá antes sus temas.");
  const links = (p) => (uno ? uno.l.filter((l) => l.p === p) : []).map((l) => `<a class="btn chico" href="${esc(web(l.u))}" target="_blank" rel="noopener">${ic("afuera")}<span>Abrir en ${PLAT[p].n}</span></a>`).join("");
  hojaAudio.cs = cs;
  abrirHoja(`${cabH("Guardar sin conexión")}<p>${uno ? `«${esc(uno.t)}»${uno.a ? `, de ${esc(uno.a)}` : ""}` : `${temas(cs.length)} elegidos`}. Elegí ${uno ? "el archivo" : "los archivos"} de audio y ${uno ? "queda guardado" : "quedan guardados"} en este dispositivo: así ${uno ? "suena" : "suenan"} sin internet.</p>
    <div class="bots"><label class="btn pri">${ic("guardado")}<span>${uno ? "Elegir el archivo" : "Elegir los archivos"}</span><input type="file" data-c="audio" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac"${uno ? "" : " multiple"} class="sr"></label></div>${lugar()}<div id="aud"></div>
    <h2>¿De dónde sale el archivo?</h2>
    <ul class="ayuda"><li><b>Bandcamp:</b> al comprar un tema, o si es gratis, su página ofrece bajarlo en MP3 y otros formatos. Si baja un .zip, descomprimilo antes. ${links("bc")}</li>
    <li><b>SoundCloud:</b> solo si el autor habilitó la descarga; aparece en el menú «Más» del tema. ${links("sc")}</li><li><b>YouTube y Spotify:</b> no permiten bajar temas para otras apps. Sin conexión suenan solo adentro de las suyas, con su plan pago.</li><li><b>Tuyos:</b> grabaciones, ensayos o discos que ya tenés en el equipo.</li></ul>`, "alta");
}
async function audiosElegidos(fs) {
  const cs = hojaAudio.cs, caja = $("#aud"), n = fs.length;
  if (!n) return;
  if (cs.length === 1) return guardarAudios([[cs[0].id, fs[0]]]);
  const libres = new Set(cs), pares = fs.map((f) => { const c = S.emparejar(f.name, [...libres]); if (c) libres.delete(c); return [c ? c.id : "", f]; }), hay = pares.filter(([id]) => id).length;
  hojaAudio.pares = pares;
  decirEn(hoja, hay === n ? { t: "bien", que: `Reconocí ${n === 1 ? "el archivo" : `los ${n} archivos`} por el nombre.`, hacer: "Revisá que estén bien y guardalos." } : { t: "duda", que: `Reconocí ${hay} de ${n} archivos por el nombre.`, hacer: "Elegí de qué tema es cada uno de los que faltan." });
  caja.innerHTML = `<ul class="pares">${pares.map(([id, f], i) => `<li><label><span>${esc(f.name)}</span><select data-c="parAudio" data-i="${i}"><option value="">No guardar</option>${cs.map((c) => `<option value="${c.id}"${c.id === id ? " selected" : ""}>${esc(c.t)}</option>`).join("")}</select></label></li>`).join("")}</ul><div class="bots">${boton("guardarPares", "guardado", "Guardar", "pri")}</div>`;
}
async function guardarAudios(pares) {
  const mal = []; let bien = 0;
  for (const [id, f] of pares) {
    decirEn(hoja, { t: "lee", que: pares.length > 1 ? `Guardando ${bien + mal.length + 1} de ${pares.length}…` : "Guardando el archivo…" });
    try { const dur = await S.guardarAudio(id, f), c = D.c.get(id); if (c && !c.dur && dur) guardar({ ...c, dur }); bien++; } catch (e) { mal.push({ u: f.name, que: e.message }); }
  }
  avisar();
  if (!hoja.open) return;
  if (mal.length) { decirEn(hoja, { t: "mal", que: bien ? `Se guardaron ${bien} de ${pares.length}.` : pares.length === 1 ? mal[0].que : "No se pudo guardar ninguno.", lista: bien || pares.length > 1 ? mal : [] }); return; }
  const c = D.c.get(pares[0][0]);
  cerrarHoja(); aviso(pares.length === 1 ? `«${c.t}» ya suena sin conexión en este dispositivo.` : `${temas(bien)} ya suenan sin conexión en este dispositivo.`);
}
const separar = (t) => [...new Map(String(t).split(",").map((x) => x.trim()).filter(Boolean).map((x) => [norm(x), x])).values()];

function hojaMail(nueva = false) {
  abrirHoja(`${cabH(nueva ? "Crear cuenta" : "Entrar con mail")}<form data-s="mail" data-n="${nueva ? 1 : ""}"><label>Mail<input name="m" type="email" autocomplete="email" required></label><label>Contraseña<input name="p" type="password" autocomplete="${nueva ? "new-password" : "current-password"}" minlength="6" required></label><p class="mal" id="mail-e" role="alert"></p><div class="bots"><button class="btn pri">${nueva ? "Crear cuenta" : "Entrar"}</button></div></form>
    <p class="nota"><button type="button" class="enlace" data-a="mailModo" data-v="${nueva ? "" : 1}">${nueva ? "Ya tengo cuenta" : "Crear una cuenta"}</button> <button type="button" class="enlace" data-a="mailOlvide">Olvidé mi contraseña</button></p>`);
}
const errorCuenta = (e) => ({ "auth/invalid-credential": "Mail o contraseña incorrectos.", "auth/wrong-password": "Mail o contraseña incorrectos.", "auth/user-not-found": "Mail o contraseña incorrectos.", "auth/invalid-email": "El mail no es válido.", "auth/email-already-in-use": "Ese mail ya tiene cuenta: probá entrar.", "auth/weak-password": "La contraseña necesita al menos 6 caracteres.", "auth/too-many-requests": "Demasiados intentos. Esperá un rato.", "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permitila y probá de nuevo.", "auth/popup-closed-by-user": "", "auth/cancelled-popup-request": "" }[e.code] ?? "No se pudo entrar. Revisá la conexión y probá de nuevo.");

/* ====================== Acciones ====================== */

const idDe = (b) => (b.closest("[data-id]") || {}).dataset?.id;
const listaDe = (b) => D.l.get((b.closest("[data-l]") || {}).dataset?.l);
const marcarFav = (ids, si) => { const t = Date.now(); guardar(ids.map((id, i) => ({ ...D.c.get(id), f: si ? t - i : 0 }))); };
const candDe = (b) => pagDe(BU.p).items[+b.closest("[data-i]").dataset.i];
const textoLista = (l) => `${l.n}\n\n` + l.s.map((id) => D.c.get(id)).filter(Boolean).map((c, i) => `${i + 1}. ${c.a ? c.a + " - " : ""}${c.t}\n${elegir(c).u}`).join("\n");
function guardarCands(xs) {
  const r = sumar(xs.map((x) => ({ ...x, a: x.a || deQuien() })));
  BU.sel.clear(); Object.values(BU.pag).forEach((g) => { if (g) g.msj = null; }); completarNuevas(r.ids); contarAgregado(r); pintarPanel(); pintarAcc();
  return r;
}
const contarAgregado = (r, enL = "") => aviso([r.nuevas && `${temas(r.nuevas)} ${r.nuevas === 1 ? "agregado" : "agregados"}`, r.sumadas && `${r.sumadas === 1 ? "un link sumado a un tema que ya tenías" : `${r.sumadas} links sumados a temas que ya tenías`}`, r.repetidas && `${r.repetidas === 1 ? "uno ya estaba" : `${r.repetidas} ya estaban`}`].filter(Boolean).join(", ").replace(/^./, (x) => x.toUpperCase()) + (enL ? `, en «${enL}»` : "") + ".", { n: "Ver", f: () => { const c = D.c.get(r.ids[0]); ir(c && c.a ? "#/artista/" + E(c.a) : "#/"); } });
function reconocido(a, dz) {
  const k = normArtista(a);
  if (sabido(a).dz) return;
  paginas[k] = { ...paginas[k], dz }; kv.poner("paginas", paginas).catch(() => {});
  if (BU.tocayos && BU.tocayos.length && normArtista(BU.n) === normArtista(a)) { BU.dz = dz; BU.tocayos = []; ubicar(); }
}
async function completarNuevas(ids) {   // disco, portada y duración desde el catálogo de consulta, sin frenar nada
  const faltan = ids.map((id) => D.c.get(id)).filter((c) => c && c.k === "c" && c.a && !c.d), listos = [];
  for (let i = 0; i < faltan.length; i += 3) await Promise.all(faltan.slice(i, i + 3).map(async (c) => { const m = await F.completar(c).catch(() => null), x = D.c.get(c.id); if (m && m.dz) reconocido(c.a, m.dz); if (m && x && !x.d && x.t === c.t && x.a === c.a) listos.push({ ...x, d: m.d, y: x.y || m.y, n: x.n || m.n, dur: x.dur || m.dur, img: x.l[0].p === "yt" || !x.img ? m.img || x.img : x.img }); }));
  if (listos.length) guardar(listos);
}

/* ---- Leer un link desde un cuadro de texto ---- */
const linkDe = (l) => { const n = { p: l.p, k: l.k, u: l.u }; if (l.id) n.id = l.id; if (l.fuera) n.fuera = 1; return n; };
function unLink(f, texto) {   // el link que hay en el cuadro, o null y el motivo debajo
  const ls = F.extraerLinks(texto), l = ls.find((x) => x.k === "c" || x.k === "d") || ls[0], mal = (que, hacer) => { decirEn(f, { t: "mal", que, hacer }); return null; };
  if (!texto.trim()) return mal("El cuadro está vacío.", "Copiá el link del tema (Compartir, Copiar enlace) y pegalo acá.");
  if (!l) return mal("Eso no es un link.", "Copiá la dirección completa: empieza con https://");
  if (l.k === "a") return mal("Ese link es de la página de un artista.", "Hace falta el de un tema o un disco.");
  return l;
}
async function leerEn(f, l, artista, fresco) {
  const b = f.querySelector(".btn"); b.disabled = true;
  decirEn(f, { t: "lee", que: `Leyendo el link de ${PLAT[l.p].n}…` });
  try { return await F.datosDeLink({ ...l }, artista, fresco); }
  catch (e) { decirEn(f, { t: "mal", que: e.message, hacer: e.hacer }); return null; }
  finally { b.disabled = false; }
}
const yaEsDe = (f, id) => { decirEn(f, { t: "mal", que: `Ese link ya es de otro tema: «${D.c.get(id).t}»${D.c.get(id).a ? `, de ${D.c.get(id).a}` : ""}.`, extra: `<p><button type="button" class="enlace" data-a="verTema" data-v="${id}">Ver ese tema</button></p>` }); };
// Cambia un link por otro. todo = además se actualizan título, artista, disco, portada y duración con lo que dice el link nuevo
function cambiarLink(id, k, d, a, todo, quien = []) {
  const c = D.c.get(id), n = linkDe(d.l), x = { ...c, l: c.l.map((l) => (F.claveLink(l) === k ? n : l)), pref: c.pref === k ? F.claveLink(n) : c.pref };
  if (todo) Object.assign(x, { t: d.t || c.t, a, d: d.d || "", y: d.y || "", n: d.n || 0, img: d.img || "", dur: d.dur || 0, k: n.k });
  guardar(x);
  const msj = todo && !d.a ? { t: "duda", que: `${PLAT[n.p].n} no informa de quién es: ${a ? `quedó «${a}»` : "quedó sin artista"}.`, hacer: quien.length ? "Si es de otro, elegilo:" : "Si es de otro, corregilo en «Editar título, artista, disco y etiquetas».", extra: quien.length ? `<div class="bots">${quien.map((q) => `<button type="button" class="btn chico" data-a="esDe" data-v="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : "" } : null;
  if (todo) completarNuevas([id]).then(() => { if (hoja.open && $(`[data-id="${id}"]`, hoja) && !$(".ed", hoja)) detalle(id, { quieta: true, msj }); });
  detalle(id, { msj });
  aviso(todo ? `Listo: ahora es «${x.t}»${x.a ? `, de ${x.a}` : ""}.` : `Link de ${PLAT[n.p].n} cambiado.`, { n: "Deshacer", f: () => { guardar(c); if (hoja.open) detalle(id); } });
}

const A = {
  avisoAccion: () => { cartel.classList.remove("ver"); if (aviso.f) aviso.f(); },
  vaciarCuadro: (b) => { const c = $("input, textarea", b.parentNode), f = b.closest("form"); c.value = ""; c.dispatchEvent(new Event("input", { bubbles: true })); if (f) decirEn(f, null); if (f && f.dataset.s === "pegarAca") { pagDe(BU.p).msj = null; pintarPanel(); } c.focus(); },
  sub: (b) => { V.sub = b.dataset.v; V.hasta = TANDA; pintar(); },
  plat: (b) => { const p = b.dataset.v; if (V.plat.has(p)) V.plat.delete(p); else V.plat.add(p); V.hasta = TANDA; pintar(); },
  buscarFuera: () => { AG.items = []; agCambio(V.q); },
  tocar: (b, e) => { const li = b.closest("li"); if (eligiendo("c")) return alternarSel(li, e.shiftKey); if (e.ctrlKey || e.metaKey || e.shiftKey) return empezarSel(li); P.tocar(V.lista.ids, +li.dataset.i, V.lista.origen); },
  elegirFila: (b, e) => alternarSel(b.closest("li"), e.shiftKey), elegirVarios: () => empezarSel(),
  todo: () => P.tocar(V.lista.ids, 0, V.lista.origen, false), aleatorio: () => P.tocar(V.lista.ids, 0, V.lista.origen, true),
  detalle: (b) => detalle(idDe(b)), grupoLista: () => elegirLista(V.lista.ids.slice()),

  // reproductor
  agrandar: () => { if (ANCHA.matches) { if (AJ.plegado) ajustar({ plegado: false }); return; } if (V.grande) return; V.grande = true; history.pushState({ son: 1 }, ""); firmaCola = ""; pintarSon(); },
  achicar: () => (history.state && history.state.son ? history.back() : (V.grande = false, pintarSon())), cerrarGrande: () => { V.grande = false; pintarSon(); },
  plegar: () => { const si = !plegado(); V.abierto = !si; ajustar({ plegado: si }); },
  cerrarSon: () => { if (V.grande) A.achicar(); const f = P.cerrar(); aviso("Reproductor cerrado.", f && { n: "Deshacer", f }); },
  alternar: () => P.alternar(), siguiente: () => P.siguiente(), anterior: () => P.anterior(), azar: () => P.ponerAzar(!R.azar), rep: () => P.ponerRep((R.rep + 1) % 3),
  saltarA: (b) => P.saltarA(+b.closest("[data-q]").dataset.q), quitarCola: (b) => P.quitarDeCola(+b.closest("[data-q]").dataset.q), vaciar: () => { V.grande = false; P.vaciar(); },
  favActual: () => { const c = actual(); marcarFav([c.id], !c.f); }, listaActual: () => elegirLista([actual().id]), detalleActual: () => detalle(actual().id),
  usarLink: (b) => { const c = actual(); P.usarLink(c.l.find((l) => F.claveLink(l) === b.dataset.k) || P.ARCHIVO(c.id)); }, abrioAfuera: () => P.reciente(),
  probGuardar: () => { const x = R.prueba, r = sumar([{ ...x, l: x.l[0] }]); completarNuevas(r.ids); contarAgregado(r); P.vaciar(); },

  // hojas y detalle de un tema
  cerrarHoja, confirmarSi: () => confirmar.si(), irDeHoja: () => { cerrarHoja(); V.grande = false; },
  dTocar: (b) => { const id = idDe(b), i = V.lista.ids.indexOf(id); cerrarHoja(); if (i >= 0) P.tocar(V.lista.ids, i, V.lista.origen); else P.tocar([id]); },
  dSigue: (b) => { P.aLaCola([idDe(b)], true); cerrarHoja(); aviso("Suena a continuación."); }, dCola: (b) => { P.aLaCola([idDe(b)]); cerrarHoja(); aviso("Agregado a la cola."); },
  dFav: (b) => { const c = D.c.get(idDe(b)); marcarFav([c.id], !c.f); cerrarHoja(); }, dLista: (b) => elegirLista([idDe(b)]), dEditar: (b) => editar(idDe(b)),
  dElegir: (b) => { const li = $(`#filas [data-id="${idDe(b)}"]`); cerrarHoja(); if (li) empezarSel(li); }, verTema: (b) => detalle(b.dataset.v),
  dSacar: (b) => { const id = idDe(b), l = D.l.get(ruta().a[0]); guardarLista({ ...l, s: l.s.filter((x) => x !== id) }); cerrarHoja(); aviso("Quitado de la lista.", { n: "Deshacer", f: () => guardarLista(l) }); },
  dOlvidar: (b) => { P.quitarReciente(idDe(b)); cerrarHoja(); pintar(); }, dBorrar: (b) => eliminar([idDe(b)]),
  editarLink: (b) => detalle(idDe(b), { edita: b.closest("[data-k]").dataset.k, quieta: true }), noEditarLink: (b) => detalle(idDe(b), { quieta: true }),
  cambiarTodo: (b) => { const x = b.closest("form").pend; cambiarLink(x.id, x.k, x.d, x.a, true, x.quien); }, esDe: (b) => { const c = D.c.get(idDe(b)); guardar({ ...c, a: b.dataset.v, d: "", y: "", n: 0 }); completarNuevas([c.id]).then(() => { if (hoja.open && !$(".ed", hoja)) detalle(c.id, { quieta: true }); }); detalle(c.id, { quieta: true }); }, cambiarSolo: (b) => { const x = b.closest("form").pend; cambiarLink(x.id, x.k, x.d, x.a, false); },
  dAudio: (b) => hojaAudio([idDe(b)]), preferirArchivo: (b) => { const id = idDe(b); S.preferirArchivo(id, true); avisar(); detalle(id, { quieta: true }); },
  quitarArchivo: async (b) => { const id = idDe(b), c = D.c.get(id); if (await confirmar("Borrar el archivo guardado", `«${c.t}» deja de sonar sin conexión en este dispositivo. El tema y sus links siguen igual.`, "Borrar")) { await S.quitarAudios([id]); avisar(); aviso("Archivo borrado."); } },
  guardarPares: () => guardarAudios(hojaAudio.pares.filter(([id]) => id)),
  preferir: (b) => { const c = D.c.get(idDe(b)), k = b.closest("[data-k]").dataset.k; S.preferirArchivo(c.id, false); guardar({ ...c, pref: k, l: c.l.map((l) => (F.claveLink(l) === k ? { ...l, x: undefined } : l)) }); detalle(c.id, { quieta: true }); },
  copiarLink: (b) => { const c = D.c.get(idDe(b)), k = b.closest("[data-k]").dataset.k; copiar(c.l.find((l) => F.claveLink(l) === k).u, "Link copiado."); },
  quitarLink: (b) => { const c = D.c.get(idDe(b)), k = b.closest("[data-k]").dataset.k; guardar({ ...c, pref: c.pref === k ? "" : c.pref, l: c.l.filter((l) => F.claveLink(l) !== k) }); detalle(c.id, { quieta: true }); aviso("Link quitado.", { n: "Deshacer", f: () => { guardar(c); if (hoja.open) detalle(c.id, { quieta: true }); } }); },
  aLista: (b) => { const ids = elegirLista.ids; cerrarHoja(); ponerEnLista(b.dataset.v, typeof ids === "function" ? ids() : ids); }, aListaNueva: async () => { const ids = elegirLista.ids, n = await pedir("Nueva lista", "Nombre", "", "Crear"); if (n) { const x = typeof ids === "function" ? ids() : ids, id = crearLista(n, [...new Set(x)]); aviso(`«${n}» creada con ${temas(x.length)}.`, { n: "Ver", f: () => ir("#/lista/" + id) }); } },

  // selección
  selFin: () => terminarSel(),
  selTodo: () => { const v = clavesALaVista(), s = V.sel.s, si = !v.every((k) => s.has(k)); s.clear(); if (si) v.forEach((k) => s.add(k)); pintar(); },
  selTocar: () => { const x = elegidas(); terminarSel(); P.tocar(x, 0, ""); }, selCola: () => { const x = elegidas(); terminarSel(); P.aLaCola(x); aviso(`${temas(x.length)} a la cola.`); },
  selLista: () => { const x = elegidas(); terminarSel(); elegirLista(x); }, selAudio: () => { const x = elegidas(); terminarSel(); hojaAudio(x); },
  selFav: () => {
    if (V.sel.t === "l") { const t = Date.now(), ls = [...V.sel.s].map((id, i) => ({ ...D.l.get(id), f: t - i, quieta: true })); terminarSel(); guardarLista(ls); return aviso(ls.length === 1 ? "Lista marcada como favorita." : `${ls.length} listas marcadas como favoritas.`); }
    const x = elegidas(); terminarSel(); marcarFav(x, true); aviso(`${temas(x.length)} en Favoritos.`);
  },
  selEti: async () => { const x = elegidas(), t = await pedir("Etiquetar", `Etiquetas para ${temas(x.length)}, separadas por coma`); if (t) { const g = separar(t); terminarSel(); guardar(x.map((id) => { const c = D.c.get(id); return { ...c, g: separar([...c.g, ...g].join(",")) }; })); aviso(`${temas(x.length)} con ${g.length === 1 ? "la etiqueta" : "las etiquetas"} ${enumerar(g)}.`); } },
  selSacar: () => { const x = new Set(elegidas()), l = D.l.get(ruta().a[0]); terminarSel(); guardarLista({ ...l, s: l.s.filter((i) => !x.has(i)) }); aviso(`${temas(x.size)} ${x.size === 1 ? "quitado" : "quitados"} de la lista.`, { n: "Deshacer", f: () => guardarLista(l) }); },
  selOlvidar: () => { const x = elegidas(); P.quitarReciente(x); terminarSel(); },
  selBorrar: () => (V.sel.t === "l" ? eliminarListas([...V.sel.s]) : eliminar(elegidas())),

  // listas
  nuevaLista: async () => { const n = await pedir("Nueva lista", "Nombre", "", "Crear"); if (n) ir("#/lista/" + crearLista(n)); },
  favLista: (b) => { const l = listaDe(b); guardarLista({ ...l, f: l.f ? 0 : Date.now(), quieta: true }); },
  menuLista: (b) => { const l = listaDe(b), op = (a, i, t, c = "") => `<li><button type="button" class="${c}" data-a="${a}">${ic(i)}<span>${t}</span></button></li>`; abrirHoja(`<div data-l="${l.id}">${cabH(l.n)}<ul class="opc">${op("lTocar", "play", "Reproducir")}${op("lCola", "cola", "Agregar a la cola")}${op("lNombre", "editar", "Cambiar el nombre")}${op("lDuplicar", "sumar", "Duplicar")}${op("lCopiar", "copiar", "Copiar como texto con los links")}${op("lBorrar", "tacho", "Eliminar la lista", "peligro")}</ul></div>`); },
  lTocar: (b) => { const l = listaDe(b); cerrarHoja(); P.tocar(l.s, 0, "lista:" + l.id); }, lCola: (b) => { const l = listaDe(b); cerrarHoja(); P.aLaCola(l.s); aviso(`${temas(l.s.length)} a la cola.`); },
  lNombre: async (b) => { const l = listaDe(b), n = await pedir("Cambiar el nombre", "Nombre", l.n); if (n) guardarLista({ ...D.l.get(l.id), n }); }, lDuplicar: (b) => { const l = listaDe(b); cerrarHoja(); crearLista(l.n + " (copia)", l.s.slice()); aviso("Lista duplicada."); },
  lCopiar: (b) => { const l = listaDe(b); copiar(textoLista(l), "Lista copiada, con un link por tema."); cerrarHoja(); }, lBorrar: (b) => eliminarListas([listaDe(b).id]),

  // agregar
  pegar: async () => { try { const t = await navigator.clipboard.readText(); if (t.trim()) { const x = $("#ag"); x.value = F.extraerLinks(t).length && F.extraerLinks(AG.texto).length ? AG.texto.trim() + "\n" + t : t; crecer(x); agCambio(x.value); } else aviso("No hay nada copiado."); } catch { $("#ag").focus(); aviso("El navegador no deja leer lo copiado: pegalo en el recuadro."); } },
  masArtistas: () => { AG.hasta += TANDA_ART; pintarSug(); },
  deApple: (b) => { const x = AG.sug.ap[+b.dataset.i]; recordar(x.n, { links: [{ p: "am", k: "a", id: String(x.am), u: "https://music.apple.com/ar/artist/x/" + x.am }] }); BU.k = ""; ir("#/buscar/0/" + E(x.n)); },
  agOtraVez: (b) => { const x = AG.items.find((y) => y.id === b.closest("[data-r]").dataset.r); x.est = "busca"; pintarAg(); leerItem(x, "", true); },
  agQuitar: (b) => { const id = b.closest("[data-r]").dataset.r; AG.items = AG.items.filter((x) => x.id !== id); if (!AG.items.length) { AG.texto = ""; $("#ag").value = ""; } pintarAg(); },
  agQuien: (b) => { const x = AG.items.find((y) => y.id === b.closest("[data-r]").dataset.r); x.a = b.dataset.v; x.toc.a = 1; b.blur(); pintarRev(x); ubicarEnDisco(x); },
  agTraer: async (b) => { const x = AG.items.find((y) => y.id === b.closest("[data-r]").dataset.r); b.disabled = true; b.textContent = "Trayendo los temas…"; try { const l = await temasDe(x.l, ""); if (!l.length) throw new Error("No informó temas."); const i = AG.items.indexOf(x); AG.items.splice(i, 1, ...l.map((y) => ({ id: "r" + ++AG.n, l0: { ...y.l }, est: "ok", toc: {}, va: 1, ...y, d: y.d || (x.l.p === "yt" ? "" : x.t) }))); pintarAg(); } catch (e) { x.aviso = "No pude traer los temas: " + e.message; pintarAg(); } },
  agPagina: (b) => {   // la página de un artista: desde ahí se eligen sus temas, y queda recordada como suya
    const li = b.closest("[data-r]"), x = AG.items.find((y) => y.id === li.dataset.r), n = x.a.trim(), c = $("input", li);
    if (!n) { c.focus(); return aviso("Escribí cómo se llama el artista."); }
    recordar(n, { links: [linkDe(x.l)] }); BU.k = ""; V.abrirEn = PANELES.includes(x.l.p) ? x.l.p : "sp"; V.foto = x.img; ir("#/buscar/0/" + E(n));
  },
  agGuardar: async () => {
    const xs = AG.items.filter((x) => x.est === "ok" && x.l.k !== "a" && x.t.trim()).map((x) => ({ ...x, t: x.t.trim(), a: x.a.trim() })), idL = AG.lista;
    if (!xs.length) return;
    const r = sumar(xs, { etiquetas: separar(AG.eti) });
    if (idL && D.l.has(idL)) sumarALista(idL, r.ids);
    Object.assign(AG, { texto: "", items: [], eti: "" }); $("#ag").value = ""; crecer($("#ag")); pintarAg(); contarAgregado(r, idL && (D.l.get(idL) || {}).n); completarNuevas(r.ids);
  },

  // buscar
  panel: (b) => { BU.p = b.dataset.v; cortarLecturas(); const l = $("#lec"); if (l) l.replaceChildren(); document.querySelectorAll('.subs [data-a="panel"]').forEach((x) => x.setAttribute("aria-selected", x === b)); pintarPanel(); cargarPanel(); },
  canal: () => { cargarPanel("canal"); }, masCand: () => { const g = pagDe(BU.p); cargarPanel(g.hecho === "texto" ? "mas-texto" : "mas-canal"); },
  elegirCand: (b) => { const x = candDe(b), k = F.claveLink(x.l); if (BU.sel.has(k)) BU.sel.delete(k); else BU.sel.set(k, x); const li = b.closest("li"); li.outerHTML = filaCand(x, +li.dataset.i); pintarAcc(); }, irACancion: (b) => detalle(b.dataset.id),
  probar: (b) => { const x = candDe(b), id = tieneLink(x.l); if (id) P.tocar([id]); else P.probar(x); },
  abrirDisco: async (b) => {
    const x = candDe(b), g = pagDe(BU.p), i = g.items.indexOf(x);
    if (x.abierto) { x.abierto = false; g.items = g.items.filter((y) => y.de !== x); return pintarPanel(); }
    b.disabled = true; b.textContent = "Leyendo…";
    try { const l = await temasDe(x.l, deQuien()); x.abierto = true; g.items.splice(i + 1, 0, ...l.map((y) => ({ ...y, de: x }))); } catch (e) { aviso(e.message); }
    pintarPanel();
  },
  candTodos: () => { const p = elegibles(), si = !p.every((x) => BU.sel.has(F.claveLink(x.l))); p.forEach((x) => { const k = F.claveLink(x.l); if (si) BU.sel.set(k, x); else BU.sel.delete(k); }); pintarPanel(); pintarAcc(); },
  cerrarLec: () => { cortarLecturas(); $("#lec").replaceChildren(); },
  candBib: () => guardarCands([...BU.sel.values()]), candLista: () => { const xs = [...BU.sel.values()]; elegirLista([]); elegirLista.ids = () => guardarCands(xs).ids; }, candNada: () => { BU.sel.clear(); pintarPanel(); pintarAcc(); },
  otroArtista: (b) => {
    if (BU.tocayos.length || b.dataset.v) {
      const det = {}, ver = () => abrirHoja(`${cabH("¿Cuál es?")}<ul class="grupos">${BU.iguales.map((x) => filaArtista(x, det[x.dz], false, ruta().n === "artista")).join("")}</ul>`, "cual", true);
      ver();
      return Promise.all(BU.iguales.slice(0, 8).map((x) => F.ultimoDisco(x.dz).then((u) => { if (u) det[x.dz] = u; }, () => {}))).then(() => { if (hoja.open && hoja.className === "cual") ver(); });
    }
    abrirHoja(`${cabH("¿Es alguno de estos?")}<ul class="opc">${BU.info.candidatos.map((c) => `<li><button type="button" data-a="esteArtista" data-v="${c.mbid}"><span>${esc(c.n)}</span><small>${esc([c.pais, c.nota].filter(Boolean).join(", ") || "Sin más datos")}</small></button></li>`).join("")}<li><button type="button" data-a="ningunArtista"><span>Ninguno</span></button></li></ul>`);
  },
  ningunArtista: () => { BU.info.dudoso = false; cerrarHoja(); pintarFicha(); guardarFicha(); },
  esteDz: (b) => { recordar(BU.n, { dz: +b.dataset.v }); BU.k = ""; cerrarHoja(); pintar(); },
  editarPaginas: () => hojaPaginas(),
  paginaAuto: (b) => { const r = b.closest(".pg"), i = $("input", r), h = hallada(r.dataset.p, sabido(BU.n).l); r.dataset.auto = "1"; i.value = h ? h.u : ""; i.placeholder = h ? "Sin link" : "Se busca al guardar"; $("small", r).textContent = "Lo elige la app"; b.hidden = true; $(".lugar", r).innerHTML = ""; },
  esteArtista: (b) => { cerrarHoja(); recordar(BU.n, { mb: b.dataset.v }); BU.pag = {}; BU.info = { ...BU.info, mb: null, buscando: true, dudoso: false }; pintar(); ubicar(b.dataset.v); },

  // ajustes
  google: async () => { try { await entrarConGoogle(); } catch (e) { const m = errorCuenta(e); if (m) aviso(m); } }, mail: () => hojaMail(), mailModo: (b) => hojaMail(!!b.dataset.v),
  mailOlvide: async () => { const m = $('[name="m"]', hoja).value.trim(); if (!m) { $("#mail-e").textContent = "Escribí tu mail y volvé a tocar «Olvidé mi contraseña»."; return; } try { await olvide(m); cerrarHoja(); aviso("Te mandamos un mail para elegir otra contraseña."); } catch (e) { $("#mail-e").textContent = errorCuenta(e); } },
  reconectar: () => reconectar(), salir: async () => { if (await confirmar("Salir de la cuenta", "La biblioteca queda guardada en tu cuenta y deja de verse en este dispositivo.", "Salir")) { P.vaciar(); await salir().catch(() => aviso("No se pudo salir. Probá de nuevo.")); } },
  verGuardados: () => { V.sub = "canciones"; V.q = ""; V.plat = new Set(["ar"]); ir("#/"); },
  borrarGuardados: async () => { const t = S.total(); if (await confirmar("Borrar los archivos", `Se borran los archivos de ${temas(t.n)} (${megas(t.tam)}) de este dispositivo. Los temas y sus links siguen igual.`, "Borrar")) { await S.quitarAudios([...S.guardados.keys()]); V.plat.delete("ar"); avisar(); aviso("Archivos borrados."); } },
  exportar: () => { const f = new Date(), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(respaldo())], { type: "application/json" })); a.download = `Fonoteca_${f.getFullYear()}${String(f.getMonth() + 1).padStart(2, "0")}${String(f.getDate()).padStart(2, "0")}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); aviso(`Respaldo con ${temas(D.c.size)}.`); },
  importar: () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { try { const x = JSON.parse(await i.files[0].text()); if (x.app !== "fonoteca") throw 0; const r = mezclar(x); aviso(`Respaldo sumado: ${temas(r.canciones)} y ${r.listas} ${r.listas === 1 ? "lista" : "listas"}.`); } catch { aviso("Ese archivo no es un respaldo de Fonoteca."); } }; i.click(); },
  instalar: async () => { if (V.instalar) { V.instalar.prompt(); V.instalar = null; } else abrirHoja(`${cabH("Instalar Fonoteca")}<p>En Chrome o Edge, abrí el menú ⋮ del navegador y elegí «Instalar app» o «Agregar a la pantalla principal».</p><p>En iPhone, con Safari: Compartir y «Agregar a inicio».</p>`); },
};
async function eliminar(ids) {
  const xs = ids.map((id) => D.c.get(id)), en = [...D.l.values()].filter((l) => l.s.some((i) => ids.includes(i)));
  if (!(await confirmar(ids.length === 1 ? "Eliminar el tema" : `Eliminar ${temas(ids.length)}`, `${ids.length === 1 ? `«${xs[0].t}» se elimina` : "Se eliminan"} de tu biblioteca${en.length ? " y de " + (en.length === 1 ? `la lista «${en[0].n}»` : `${en.length} listas`) : ""}. En la plataforma no cambia nada.`, "Eliminar"))) return;
  if (V.sel) terminarSel();
  S.marcarBorrado(ids, true); borrar(ids);
  aviso(ids.length === 1 ? "Tema eliminado." : `${temas(ids.length)} eliminados.`, { n: "Deshacer", f: () => { S.marcarBorrado(ids, false); guardar(xs); guardarLista(en); } });
}
async function eliminarListas(ids) {
  const ls = ids.map((id) => D.l.get(id));
  if (!(await confirmar(ls.length === 1 ? "Eliminar la lista" : `Eliminar ${ls.length} listas`, `${ls.length === 1 ? `«${ls[0].n}» se elimina. Sus` : `Se eliminan ${enumerar(ls.map((l) => `«${l.n}»`))}. Sus`} temas siguen en la biblioteca.`, "Eliminar"))) return;
  if (V.sel) terminarSel();
  borrarListas(ids); if (ruta().n === "lista") ir("#/listas");
  aviso(ls.length === 1 ? "Lista eliminada." : `${ls.length} listas eliminadas.`, { n: "Deshacer", f: () => guardarLista(ls) });
}

const ENVIAR = {
  pedir: (f) => pedir.va(f.v.value),
  editar: (f) => { const c = D.c.get(f.dataset.id); guardar({ ...c, t: f.t.value.trim() || c.t, a: f.a.value.trim(), d: f.d.value.trim(), n: +f.n.value || 0, y: f.y.value.trim(), g: separar(f.g.value) }); cerrarHoja(); aviso("Cambios guardados."); },
  cambiarLink: async (f) => {
    const id = idDe(f), k = f.closest("[data-k]").dataset.k, c = D.c.get(id), viejo = c.l.find((l) => F.claveLink(l) === k), l = unLink(f, f.u.value);
    if (!l) return;
    const ya = tieneLink(l), mismo = F.mismoLink(l, viejo);
    if (ya && ya !== id) return yaEsDe(f, ya);
    if (ya && !mismo) return decirEn(f, { t: "mal", que: "Este tema ya tiene ese link." });
    const d = await leerEn(f, l, "", true);
    if (!d || !f.isConnected) return;
    const otro = tieneLink(d.l);   // un link corto recién ahora se sabe de qué tema es
    if (otro && otro !== id) return yaEsDe(f, otro);
    // Spotify no dice de quién es: si no se puede confirmar, queda el artista que ya tenía y se ofrecen los que tienen un tema con ese título
    let a = d.a, quien = [];
    if (!a) {
      const sigue = norm(d.t) === norm(c.t) || (await F.completar({ a: c.a, t: d.t }).catch(() => null));   // el catálogo confirma que es del mismo artista
      quien = sigue ? [] : await quienPuede(d.t, d.l.k);
      a = quien.length === 1 ? quien[0] : c.a;
      if (sigue || quien.length === 1) { d.a = a; quien = []; }
    }
    if (!f.isConnected) return;
    const cambia = norm(d.t) !== norm(c.t) || normArtista(a) !== normArtista(c.a);
    if (c.l.length === 1 || !cambia) return cambiarLink(id, k, d, a, c.l.length === 1, quien);
    f.pend = { id, k, d, a, quien };
    decirEn(f, { t: "duda", que: `El link nuevo es de «${d.t}»${d.a ? `, de ${d.a}` : ""}.`, hacer: "Este tema tiene más links. ¿Qué cambio?", extra: `<div class="bots">${boton("cambiarTodo", "", "Todo el tema", "chico pri")}${boton("cambiarSolo", "", "Solo este link", "chico")}</div>` });
  },
  otroLink: async (f) => {
    const id = idDe(f), l = unLink(f, f.u.value), ya = l && tieneLink(l);
    if (!l) return;
    if (ya === id) return decirEn(f, { t: "mal", que: "Este tema ya tiene ese link." });
    if (ya) return yaEsDe(f, ya);
    const d = await leerEn(f, l, D.c.get(id).a);
    if (!d) return;
    const c = D.c.get(id), n = linkDe(d.l), otro = tieneLink(n);
    if (otro) return otro === id ? decirEn(f, { t: "mal", que: "Este tema ya tiene ese link." }) : yaEsDe(f, otro);
    guardar({ ...c, l: [...c.l, n], dur: c.dur || d.dur, img: c.img || d.img });
    if (hoja.open) detalle(id, { quieta: true, msj: { t: "bien", que: `Link de ${PLAT[n.p].n} sumado.`, hacer: norm(d.t) === norm(c.t) ? "" : `Ahí figura como «${d.t}».` } });
  },
  buscarYT: (f) => { BU.q = f.q.value.trim() || BU.n; cargarPanel("texto"); },
  paginas: (f) => {   // «Editar links» de un artista. Lo que no se toca queda como está
    const s = sabido(BU.n), r = { dz: s.dz, mb: s.mb, l: s.l.slice(), no: s.no.slice() }, cambio = new Set(); let mal = null, otraVez = false;
    for (const fila of f.querySelectorAll(".pg")) {
      const p = fila.dataset.p, campo = $("input", fila), v = campo.value.trim(), o = oficial(p), sacar = () => { r.l = r.l.filter((l) => l.p !== p); r.no = r.no.filter((x) => x !== p); cambio.add(p); };
      $(".lugar", fila).innerHTML = "";
      if (fila.dataset.auto) { sacar(); if (!hallada(p, s.l)) otraVez = true; continue; }
      if (v === (o ? o.u : "")) continue;
      if (!v) { sacar(); r.no.push(p); continue; }
      const ls = F.extraerLinks(v), l = ls.find((x) => x.p === p && x.k === "a") || ls[0], n = PLAT[p].n;
      const pero = !l ? ["Eso no es un link.", "Copiá la dirección completa: empieza con https://"] : l.p !== p ? [`Ese link es de ${PLAT[l.p].n === "Otro" ? "otro sitio" : PLAT[l.p].n}.`, `Acá va su página en ${n}.`]
        : l.corto || l.k === "?" ? ["Ese link no muestra de quién es.", `Abrilo en el navegador y copiá la dirección completa de su página en ${n}.`] : l.k !== "a" ? ["Ese link es de un tema o un disco.", `Hace falta el de la página del artista en ${n}.`] : null;
      if (pero) { decirEn(fila, { t: "mal", que: pero[0], hacer: pero[1] }); mal = mal || campo; continue; }
      sacar(); r.l.push(linkDe(l)); if (p === "dz" && +l.id !== s.dz) { r.dz = +l.id; r.mb = ""; otraVez = true; }
    }
    if (mal) return mal.focus();
    cerrarHoja();
    if (!cambio.size) return;
    guardarSabido(BU.n, r);
    cambio.forEach((p) => { const g = BU.pag[p]; if (g) Object.assign(g, { est: "", msg: null, msj: null, ids: null, sig: "", salto: 0, items: g.items.filter((x) => x.pegado), turno: g.turno + 1 }); });
    aviso("Links guardados.");
    if (otraVez) { delete fichas[normArtista(BU.n)]; V.abrirEn = BU.p; BU.k = ""; } else guardarFicha();
    const u = ruta(); if (u.n === "buscar" && +u.a[0] && r.dz !== +u.a[0]) return location.replace("#/buscar/0/" + E(BU.n));
    pintar();
  },
  pegarAca: async (f) => {   // links pegados en la pestaña de una plataforma
    const campo = f.t, t = campo.value, ls = F.extraerLinks(t), k = BU.k, donde = PLAT[BU.p].n;
    let g = pagDe(BU.p);
    const decir = (m) => { g.msj = m; pintarPanel(); };
    if (!t.trim()) return decir({ t: "mal", que: "El cuadro está vacío.", hacer: `En ${donde}, tocá Compartir y Copiar enlace, y pegalo acá.` });
    if (!ls.length) return decir({ t: "mal", que: "Eso no es un link.", hacer: "Copiá la dirección completa: empieza con https://" });
    const pags = ls.filter((l) => l.k === "a" && PANELES.includes(l.p)), resto = ls.filter((l) => !pags.includes(l));
    if (pags.length) {   // la página del artista: queda como la suya y, donde se puede, se ven sus temas
      if (BU.modo) BU.info.links = [...pags, ...BU.info.links.filter((l) => !pags.some((x) => x.p === l.p))]; else recordar(BU.n, { links: pags });
      pags.forEach((l) => { const x = pagDe(l.p); x.est = ""; x.msg = null; x.ids = null; });
      if (!resto.length) {
        const p = pags[0].p; BU.p = p; g = pagDe(p); campo.value = ""; $("#lec").replaceChildren();
        g.msj = { t: "bien", que: `Listo: quedó como la página de ${BU.n} en ${PLAT[p].n}.`, hacer: p === "sp" ? "Abrila, copiá el link de cada tema o disco y pegalo acá." : p === "sc" || F.hayAyudante() ? "Abajo aparecen sus temas." : "" };
        return pintar();
      }
    }
    const b = $(".btn", f); b.disabled = true;
    decir({ t: "lee", que: resto.length === 1 ? `Leyendo el link de ${PLAT[resto[0].p].n}…` : `Leyendo ${resto.length} links…` });
    const r = await Promise.all(resto.map((l) => F.datosDeLink({ ...l }, deQuien(), true).then((x) => ({ ...x, pegado: 1 }), (e) => ({ u: linkCorto(l.u), crudo: l.u, que: e.message, hacer: e.hacer || "" }))));
    b.disabled = false;
    if (BU.k !== k) return;
    const mal = r.filter((x) => x.que), bien = r.filter((x) => !x.que && x.l.k !== "a"), ya = bien.filter((x) => tieneLink(x.l)), nuevos = bien.filter((x) => !ya.includes(x));
    bien.forEach((x) => { if (!g.items.some((y) => F.mismoLink(x.l, y.l))) g.items.unshift(x); });
    nuevos.forEach((x) => BU.sel.set(F.claveLink(x.l), x));
    if (f.isConnected) { campo.value = mal.map((x) => x.crudo).join("\n"); ajustarAlto(campo); }   // queda solo lo que falló, para corregirlo
    const leidos = !bien.length ? "" : bien.length === 1 ? (ya.length ? `Ya tenés «${bien[0].t}» en tu biblioteca.` : `Listo: leí «${bien[0].t}».`) : `Listo: leí ${bien.length} links${ya.length ? `; ${ya.length === 1 ? "uno ya lo tenías" : `${ya.length} ya los tenías`}` : ""}.`;
    const sigue = nuevos.length ? `${nuevos.length === 1 ? "Quedó tildado" : "Quedaron tildados"}: elegí abajo «A Biblioteca» o «A una lista».` : "", nota = bien.length === 1 && bien[0].aviso ? bien[0].aviso + " " : "";
    if (!mal.length) decir({ t: "bien", que: leidos, hacer: nota + sigue });
    else if (resto.length === 1) decir({ t: "mal", que: mal[0].que, hacer: mal[0].hacer });
    else decir({ t: bien.length ? "duda" : "mal", que: bien.length ? `Leí ${bien.length} de ${resto.length} links.` : `No pude leer ninguno de los ${resto.length} links.`, hacer: sigue, lista: mal });
    pintarAcc();
  },
  ayudante: async (f) => {
    const u = f.u.value.trim(), decir = (m) => decirEn(f, m);
    if (!u) { F.ponerAyudante(""); ajustar({ ayudante: "" }); return; }
    if (!F.ponerAyudante(u)) return decir({ t: "mal", que: "Esa no es la dirección del ayudante.", hacer: "Tiene que empezar con https://script.google.com/macros/s/ y terminar en /exec." });
    decir({ t: "lee", que: "Probando el ayudante…" });
    try { const d = await F.ayudante(""); document.activeElement.blur(); ajustar({ ayudante: u }); BU.k = ""; aviso(d.yt ? "El ayudante funciona." : "Responde, pero le falta el servicio YouTube Data API v3."); } catch (e) { decir({ t: "mal", que: e.message, hacer: e.hacer }); F.ponerAyudante(AJ.ayudante); }
  },
  mail: async (f) => { const b = f.querySelector("button"); b.disabled = true; try { await entrarConMail(f.m.value.trim(), f.p.value, !!f.dataset.n); cerrarHoja(); } catch (e) { $("#mail-e").textContent = errorCuenta(e); } b.disabled = false; },
};
const CAMBIOS = {
  orden: (v, x) => {
    const k = x.dataset.k, o = D.o.get(k), hoy = clavesDe(k);
    if (v === "manual") return guardarOrden(k, o ? o.v : hoy);
    if (ORDENES[k]) ajustar({ [ORDENES[k][0]]: v });
    if (o && o.act) guardarOrden(k, o.v, 0);
  },
  audio: (v, x) => audiosElegidos([...x.files]), parAudio: (v, x) => { hojaAudio.pares[+x.dataset.i][0] = v; },
  ordenListas: (v) => ajustar({ ordenListas: v }), saltear: (v, x) => ajustar({ saltear: x.checked }), tema: (v) => { ajustar({ tema: v }); aplicarTema(); },
  agLista: async (v, x) => { if (v !== "+") { AG.lista = v; return; } const n = await pedir("Nueva lista", "Nombre", "", "Crear"); AG.lista = n ? crearLista(n) : AG.lista; pintarAg(); },
};

/* ====================== Eventos ====================== */

let larga = false;
document.addEventListener("click", (e) => {
  if (larga) { larga = false; e.preventDefault(); e.stopPropagation(); return; }
  const b = e.target.closest("[data-a]");
  if (!b || b.disabled) return;
  const f = A[b.dataset.a];
  if (f) { if (b.tagName !== "A") e.preventDefault(); f(b, e); }
}, true);
document.addEventListener("input", (e) => { const r = e.target.closest(".pg"); if (r) { delete r.dataset.auto; $(".lugar", r).innerHTML = ""; } });
document.addEventListener("submit", (e) => { const f = e.target; if (ENVIAR[f.dataset.s]) { e.preventDefault(); ENVIAR[f.dataset.s](f); } });
document.addEventListener("change", (e) => { const x = e.target, f = CAMBIOS[x.dataset && x.dataset.c]; if (f) f(x.value, x); if (x.id === "pos") { moviendo = false; P.irA(+x.value); } });
document.addEventListener("input", (e) => {
  const x = e.target;
  if (x.id === "bq") { V.q = x.value; V.hasta = TANDA; $("#bres").innerHTML = bibResultado(); verMas.disconnect(); if ($("#mas")) verMas.observe($("#mas")); marcarSuena(); }
  else if (x.id === "ag") { crecer(x); agCambio(x.value); }
  else if (x.matches("form.entrada textarea")) ajustarAlto(x);
  else if (x.id === "agEti") AG.eti = x.value;
  else if (x.id === "pos") { moviendo = true; pintarTiempo(); }
  else if (x.dataset.f && x.closest("[data-r]")) { const i = AG.items.find((y) => y.id === x.closest("[data-r]").dataset.r); i[x.dataset.f] = x.value; i.toc[x.dataset.f] = 1; }
});

// Mantener apretado: en una fila empieza la selección; en la cola o en la barra de abajo abre las opciones del tema.
// Con el mouse, el botón derecho abre las opciones y Ctrl o Mayúsculas + clic empieza la selección.
let tLargo = 0, x0 = 0, y0 = 0, tacto = false;
function mantener(el) {
  const li = el.closest("#vista li"), cand = el.closest(".cand"), k = li && claveLi(li), cola = el.closest("#colaL .fila");
  if (cand) { const b = $('[data-a="elegirCand"]', cand); if (!b) return false; A.elegirCand(b); }
  else if (k && !V.sel) empezarSel(li);
  else if (cola) detalle(cola.dataset.id);
  else if (el.closest(".ct") && !R.prueba && actual()) detalle(actual().id);
  else return false;
  return true;
}
function conDerecho(el) {
  const li = el.closest("#vista li"), k = li && claveLi(li);
  if (k && !V.sel && k[0] === "c") detalle(k[1]);
  else if (k && !V.sel && k[0] === "l") A.menuLista(li);
  else return mantener(el);
  return true;
}
document.addEventListener("pointerdown", (e) => {
  larga = false; clearTimeout(tLargo); tacto = e.pointerType !== "mouse";
  if (e.button || !tacto || V.sel || !e.target.closest(".cuerpo, .ct")) return;
  x0 = e.clientX; y0 = e.clientY; const el = e.target;
  tLargo = setTimeout(() => { if (el.isConnected && mantener(el)) { larga = true; if (navigator.vibrate) navigator.vibrate(12); } }, 480);
});
document.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 9) clearTimeout(tLargo); });
["pointerup", "pointercancel"].forEach((n) => document.addEventListener(n, () => { clearTimeout(tLargo); if (larga) setTimeout(() => { larga = false; }, 350); }));
document.addEventListener("contextmenu", (e) => {
  const en = e.target.closest && e.target.closest(".cuerpo, .ct");
  if (!en) return;
  if (!tacto) { if (conDerecho(en)) e.preventDefault(); return; }
  e.preventDefault(); clearTimeout(tLargo);   // en el celular llega al mantener apretado, a veces antes que el contador propio
  if (!larga && !V.sel) larga = mantener(en);
});
document.addEventListener("dragstart", (e) => { if (e.target.closest && e.target.closest(".cuerpo, .corte, .asa")) e.preventDefault(); });

// Arrastrar para ordenar: con ≡ o, con el mouse, desde cualquier parte de la fila
document.addEventListener("pointerdown", (e) => {
  const li = !e.button && !V.sel && e.target.closest("[data-orden] > li"), a = li && e.target.closest(".asa");
  if (!li || li.matches(".letra")) return;
  if (a) { e.preventDefault(); return llevar(li, e, a); }
  if (e.pointerType !== "mouse" || e.target.closest(".ico, .corte a")) return;
  const ver = (ev) => { if (Math.abs(ev.clientY - e.clientY) > 8) { soltarlo(); llevar(li, ev, li); } };   // recién cuando se movió: si no, es un clic
  const soltarlo = () => { document.removeEventListener("pointermove", ver); document.removeEventListener("pointerup", soltarlo); };
  document.addEventListener("pointermove", ver); document.addEventListener("pointerup", soltarlo);
});
function llevar(li, e, quien) {
  const ol = li.parentNode, caja = ol.closest("#vista, #son, #hoja") || document.scrollingElement, corte = li.matches(".corte"), bloques = new Map();
  let y = e.clientY, dy = 0, vivo = true;
  quien.setPointerCapture(e.pointerId); V.lleva = true; li.classList.add("lleva");
  if (corte) {   // un disco entero: se ven solo los títulos y cada uno se lleva sus temas
    while ($("#mas")) sumarFilas();
    let c = null;
    for (const x of ol.children) if (x.matches(".corte")) bloques.set((c = x), []); else if (c) bloques.get(c).push(x);
    ol.classList.add("solo-cortes"); li.scrollIntoView({ block: "nearest" });
    const r = li.getBoundingClientRect(); dy = r.top + r.height / 2 - y;
  }
  const antes = [...ol.children], mitad = (x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
  const vecina = (x, hacia) => { do x = x[hacia]; while (x && corte && !x.matches(".corte")); return x; };
  const mover = () => {   // se mueven las vecinas: si se moviera la fila arrastrada, el navegador soltaría el puntero
    let v; const yy = y + dy;
    while ((v = vecina(li, "previousElementSibling")) && yy < mitad(v)) li.after(v);
    while ((v = vecina(li, "nextElementSibling")) && yy > mitad(v)) li.before(v);
  };
  const paso = () => { if (!vivo) return; const r = caja.getBoundingClientRect(), v = y < r.top + 60 ? -9 : y > Math.min(r.bottom, innerHeight) - 60 ? 9 : 0; if (v) { caja.scrollTop += v; mover(); } requestAnimationFrame(paso); };
  const alMover = (ev) => { y = ev.clientY; mover(); };
  const fin = (ev) => {
    vivo = false; V.lleva = false; li.classList.remove("lleva"); quien.removeEventListener("pointermove", alMover);
    for (const n of ["pointerup", "pointercancel"]) quien.removeEventListener(n, fin);
    larga = true; setTimeout(() => { larga = false; }, 60);   // el clic que sigue no abre nada
    if (corte) { ol.classList.remove("solo-cortes"); bloques.forEach((xs, c) => c.after(...xs)); }
    if (ev.type === "pointercancel" || antes.every((x, i) => x === ol.children[i])) { firmaCola = ""; pintar(); pintarSon(); } else soltar(ol);
  };
  quien.addEventListener("pointermove", alMover); quien.addEventListener("pointerup", fin); quien.addEventListener("pointercancel", fin); paso();
}
function soltar(ol) {   // guarda el orden que quedó en pantalla
  const k = ol.dataset.orden, hijos = [...ol.children];
  if (k === "plat") return ajustar({ orden: hijos.map((x) => x.dataset.v) });
  if (k === "cola") { const d = +ol.dataset.d, m = hijos.map((x) => x.dataset.id); firmaCola = ""; return P.ordenarCola([...R.cola.slice(0, d), ...m, ...R.cola.slice(d + m.length)]); }
  if (k === "l:fav" || k === "l:resto") {
    const ls = hijos.map((x) => D.l.get(x.dataset.l));
    if (k === "l:fav") { const fs = ls.map((l) => l.f).sort((a, b) => b - a); return guardarLista(ls.map((l, i) => ({ ...l, f: fs[i] - i, quieta: true }))); }
    if (AJ.ordenListas !== "manual") { ajustar({ ordenListas: "manual" }); aviso("El orden de las listas pasó a Manual."); }
    return guardarLista(ls.map((l, i) => ({ ...l, o: i + 1, quieta: true })));
  }
  const vis = hijos.map((x) => x.dataset.id || (x.dataset.g || "").slice(4)).filter((x, i) => x || hijos[i].dataset.g), r = ruta();
  if (k === "lista") { const l = D.l.get(r.a[0]), v = [...vis, ...V.lista.ids.slice(vis.length)]; return guardarLista({ ...l, s: [...v, ...l.s.filter((i) => !v.includes(i))] }); }
  if (k === "favoritos") { const t = Date.now(); return guardar([...vis, ...V.lista.ids.slice(vis.length)].map((id, i) => ({ ...D.c.get(id), f: t - i }))); }
  // Biblioteca: lo que está filtrado o todavía sin dibujar conserva su lugar
  const era = D.o.get(k), todo = clavesDe(k), en = new Set(vis), prox = vis.slice();
  guardarOrden(k, todo.map((x) => (en.has(x) ? prox.shift() : x)));
  if (!(era && era.act)) aviso("Quedó en el orden que armaste (Manual).", { n: "Deshacer", f: () => guardarOrden(k, era ? era.v : todo, 0) });
}
function moverConTeclas(e) {
  const a = e.target, li = a.closest("li"), ol = li.parentNode, sube = e.key === "ArrowUp", v = sube ? li.previousElementSibling : li.nextElementSibling, i = [...ol.querySelectorAll(".asa")].indexOf(a);
  e.preventDefault();
  if (!v || li.matches(".corte") || v.matches(".corte, .letra")) return;
  if (sube) li.after(v); else li.before(v);
  const donde = ol.id ? "#" + ol.id : `[data-orden="${CSS.escape(ol.dataset.orden)}"]`;
  soltar(ol);
  requestAnimationFrame(() => requestAnimationFrame(() => { const x = document.querySelectorAll(`${donde} .asa`)[i + (sube ? -1 : 1)]; if (x) x.focus(); }));
}

document.addEventListener("keydown", (e) => {
  if (/^Arrow(Up|Down)$/.test(e.key) && e.target.matches && e.target.matches(".asa")) return moverConTeclas(e);
  if (e.key === "Enter" && !e.shiftKey && e.target.matches && e.target.matches("form textarea")) { e.preventDefault(); return e.target.form.requestSubmit(); }
  if (e.ctrlKey || e.metaKey || e.altKey || hoja.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === " " && !/BUTTON|A/.test(e.target.tagName)) { e.preventDefault(); P.alternar(); }
  if (e.key === "/" && $("#bq")) { e.preventDefault(); $("#bq").focus(); }
  if (e.key === "Escape" && V.sel) terminarSel();
});
$("#vista").addEventListener("scroll", () => posicion.set(location.hash, $("#vista").scrollTop), { passive: true });
window.addEventListener("hashchange", () => { cerrarHoja(); cartel.classList.remove("ver"); pintar(); pintarSon(); });
window.addEventListener("popstate", () => {
  const x = history.state || {}, g = !!x.son;
  if (V.sel && !x.sel && !g) { V.sel = null; pintar(); }
  if (g !== V.grande) { V.grande = g; firmaCola = ""; pintarSon(); }
});
["online", "offline"].forEach((n) => window.addEventListener(n, () => { if (ruta().n !== "agregar" && ruta().n !== "buscar") pintar(); pintarSon(); }));
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); V.instalar = e; });
window.addEventListener("appinstalled", () => aviso("Fonoteca quedó instalada."));

/* ====================== Arranque ====================== */

const OSCURO = matchMedia("(prefers-color-scheme: dark)");
function aplicarTema() { document.documentElement.dataset.tema = AJ.tema === "auto" ? (OSCURO.matches ? "oscuro" : "claro") : AJ.tema; }
OSCURO.addEventListener("change", aplicarTema);
aplicarTema();

const lector = document.createElement("div"); lector.id = "lector"; document.body.append(lector);   // reproductor momentáneo para leer una lista
F.ponerAyudante(AJ.ayudante);
alCambiar(() => F.ponerAyudante(AJ.ayudante));

// «Compartir → Fonoteca»: …/?compartido_texto=… (también sirve para que otra app mande un link)
// Hasta la v0.0.1 el catálogo no respondía y los temas quedaban sin disco, año ni duración: se completan una sola vez
let repasada = false; try { repasada = localStorage.getItem("fonoteca_repaso") === "1"; } catch { /* sin guardar */ }
alCambiar(function repaso() {
  if (repasada || !D.c.size || (D.usuario && D.nube !== "bien") || navigator.onLine === false) return;
  repasada = true; try { localStorage.setItem("fonoteca_repaso", "1"); } catch { /* sin guardar */ }
  setTimeout(() => completarNuevas([...D.c.values()].filter((c) => !c.d).slice(0, 200).map((c) => c.id)), 2500);
});

let ultimoCompartido = "";
function recibir(url) {
  const q = new URL(url).searchParams, t = ["compartido_titulo", "compartido_texto", "compartido_url"].map((k) => q.get(k) || "").join("\n").trim();
  if (!t || (url === ultimoCompartido && AG.items.length)) return false;
  ultimoCompartido = url;
  const ls = F.extraerLinks(t);
  AG.items = []; AG.texto = ls.length ? ls.map((l) => l.u).join("\n") : t;
  return true;
}
const compartido = recibir(location.href);
if (compartido) history.replaceState(null, "", location.pathname + "#/agregar");
pintar();
if (compartido) agCambio(AG.texto);
const leerPaginas = kv.leer("paginas").then((x) => { if (x) paginas = { ...x, ...paginas }; }, () => {});
const leerFichas = kv.leer("fichas").then((x) => { if (x) fichas = { ...x, ...fichas }; }, () => {});
Promise.all([leerPaginas, leerFichas, S.iniciarAudios().catch(() => {}), iniciar()]).then(P.retomar).then(() => { BU.k = ""; pintar(); if (compartido) pintarAg(); });
// Si ya estaba abierta, lo compartido llega sin recargar (así no se corta lo que suena)
if ("launchQueue" in window) window.launchQueue.setConsumer((x) => { if (x.targetURL && recibir(x.targetURL)) { ir("#/agregar"); setTimeout(() => { pintar(); agCambio(AG.texto); }, 60); } });
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js?v=" + E(APP_VERSION)).catch((e) => console.warn("Service worker:", e)));
window.FNT = { D, R, AJ, F, P, S, V };   // para las pruebas
