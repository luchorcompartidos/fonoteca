// Fonoteca — pantallas y acciones. Datos en guardado.js, fuentes en fuentes.js y reproducción en reproductor.js.

import { D, AJ, alCambiar, ajustar, iniciar, guardar, guardarLista, borrar, borrarLista, crearLista, sumarALista, sumar, tieneLink, mismaCancion,
  respaldo, mezclar, reconectar, entrarConGoogle, entrarConMail, olvide, salir } from "./guardado.js";
import * as F from "./fuentes.js";
import * as P from "./reproductor.js";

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
  tacho: '<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>', editar: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', cola: '<path d="M4 6.500h16M4 12h16M4 17.500h8M17.500 15v5M15 17.500h5"/>', copiar: '<path d="M9 9h10v11H9zM15 9V4.500H5V16h4"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

let tAviso = 0;
function aviso(t, accion) {
  const a = $("#aviso");
  a.innerHTML = `<span>${esc(t)}</span>${accion ? `<button type="button" data-a="avisoAccion">${esc(accion.n)}</button>` : ""}`;
  aviso.f = accion && accion.f;
  a.classList.add("ver");
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), accion ? 7000 : 3800);
}
P.alAvisar(aviso);

async function copiar(t, msg) {
  try { await navigator.clipboard.writeText(t); }
  catch { const x = document.createElement("textarea"); x.value = t; (hoja.open ? hoja : document.body).append(x); x.select(); document.execCommand("copy"); x.remove(); }
  aviso(msg);
}

/* ====================== Estado de pantalla ====================== */

const V = { sub: "artistas", q: "", plat: new Set(), lista: { ids: [], origen: "" }, hasta: 150, sel: null, grande: false, instalar: null };
const TANDA = 150, posicion = new Map();
const ANCHA = matchMedia("(min-width: 1040px)");

const ruta = () => { const p = location.hash.replace(/^#\/?/, "").split("/").map((x) => { try { return decodeURIComponent(x); } catch { return x; } }); return { n: p[0] || "", a: p.slice(1) }; };
const ir = (h) => { V.grande = false; if (location.hash === h) pintar(); else location.hash = h; };

let ix = { k: "" };
function indices() {   // artistas, discos y etiquetas de lo que se ve
  const k = D.v + "|" + [...V.plat].join();
  if (ix.k === k) return ix;
  ix = { k, todas: [], art: new Map(), dis: new Map(), eti: new Map() };
  const en = (m, c, n, extra) => { const x = m.get(c); if (x) x.ids.push(extra.id); else m.set(c, { n, ids: [extra.id], ...extra }); };
  for (const c of D.c.values()) {
    if (V.plat.size && !c.l.some((l) => V.plat.has(l.p))) continue;
    ix.todas.push(c.id);
    en(ix.art, normArtista(c.a), c.a, { id: c.id });
    if (c.d) en(ix.dis, normArtista(c.a) + "|" + norm(c.d), c.d, { id: c.id, a: c.a });
    c.g.forEach((g) => en(ix.eti, norm(g), g, { id: c.id }));
  }
  return ix;
}
const porDisco = (a, b) => { const x = D.c.get(a), y = D.c.get(b); return orden(x.y || "9999", y.y || "9999") || orden(x.d, y.d) || (x.k === "d" ? -1 : 0) - (y.k === "d" ? -1 : 0) || (x.n || 999) - (y.n || 999) || orden(x.t, y.t); };

/* ====================== Piezas ====================== */

const tapa = (u, p) => (web(u) ? `<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<b class="p-${p || "ot"}"></b>`);
const platsDe = (c) => [...new Set(c.l.map((l) => l.p))];
const lomos = (c) => { const u = elegir(c).p; return `<span class="lomos">${platsDe(c).map((p) => `<i class="p-${p}${p === u ? " usa" : ""}"></i>`).join("")}</span>`; };
function estante(ids) {   // cuánto hay de cada plataforma, como lomos en un estante
  const n = {}; let max = 1;
  ids.forEach((id) => { const c = D.c.get(id); if (c) platsDe(c).forEach((p) => { n[p] = (n[p] || 0) + 1; max = Math.max(max, n[p]); }); });
  return `<span class="estante" aria-hidden="true">${F.ORDEN.filter((p) => n[p]).map((p) => `<i class="p-${p}" style="height:${Math.round(30 + 70 * n[p] / max)}%"></i>`).join("")}</span>`;
}
const platsTexto = (ids) => enumerar(F.ORDEN.filter((p) => ids.some((id) => D.c.get(id).l.some((l) => l.p === p))).map((p) => PLAT[p].n));
const duracion = (ids) => ids.reduce((s, id) => s + ((D.c.get(id) || {}).dur || 0), 0);
const boton = (a, icono, texto, clase = "", extra = "") => `<button type="button" class="btn ${clase}" data-a="${a}" ${extra}>${icono ? ic(icono) : ""}${esc(texto)}</button>`;
const volver = (h, t) => `<a class="volver" href="${h}">${ic("atras")}${esc(t)}</a>`;

function fila(id, i, o) {
  const c = D.c.get(id);
  if (!c) return "";
  const l = elegir(c), suena = R.origen === o.origen && R.estado !== "vacio" && R.cola[R.i] === id;
  const sub = [o.sinArtista ? "" : `<b>${esc(c.a || "Sin artista")}</b>`, c.k === "d" ? "<em>Disco completo</em>" : "", !o.sinDisco && c.d && c.k !== "d" ? `<span>${esc(c.d)}</span>` : "",
    modoDe(l) === "afuera" ? `<em>Se abre en ${PLAT[l.p].n}</em>` : ""].filter(Boolean).join("");
  return `<li class="fila${suena ? " suena" : ""}${V.sel && V.sel.has(id) ? " elegida" : ""}" data-id="${id}" data-i="${i}">
    <button type="button" class="cuerpo" data-a="tocar"${V.sel ? ` aria-pressed="${V.sel.has(id)}"` : ""}${suena ? ' aria-current="true"' : ""}>
      ${lomos(c)}<span class="tapa">${V.sel && V.sel.has(id) ? ic("ok") : tapa(c.img, l.p)}</span>
      <span class="txt"><span class="t">${esc(c.t)}</span><span class="s">${sub}<span class="sr">${enumerar(platsDe(c).map((p) => PLAT[p].n))}</span></span></span>
      ${c.f ? `<span class="fv" title="Favorita">${ic("estrellaL")}</span>` : ""}<span class="dur">${c.dur ? hms(c.dur) : ""}</span></button>
    <button type="button" class="ico" data-a="detalle" aria-label="Opciones de ${esc(c.t)}">${ic("mas")}</button>
    ${o.arrastra && !V.sel ? `<span class="asa" title="Arrastrar para ordenar">${ic("asa")}</span>` : ""}</li>`;
}
function canciones(ids, origen, o = {}) {
  V.lista = { ids, origen, o: { ...o, origen } };
  const hasta = Math.max(TANDA, V.hasta);
  return `<ol class="filas" id="filas">${ids.slice(0, hasta).map((id, i) => (o.cortes && o.cortes[i] ? o.cortes[i] : "") + fila(id, i, V.lista.o)).join("")}</ol>${ids.length > hasta ? '<div id="mas"></div>' : ""}`;
}
const verMas = new IntersectionObserver((x) => { if (x.some((e) => e.isIntersecting)) sumarFilas(); }, { rootMargin: "600px" });
function sumarFilas() {
  const { ids, o } = V.lista, d = V.hasta, h = d + TANDA, m = $("#mas"), f = $("#filas");
  if (!m || !f) return;
  f.insertAdjacentHTML("beforeend", ids.slice(d, h).map((id, i) => (o.cortes && o.cortes[d + i] ? o.cortes[d + i] : "") + fila(id, d + i, o)).join(""));
  V.hasta = h;
  if (h >= ids.length) m.remove();
}
const botonera = (ids) => (ids.length ? `<div class="bots">${boton("todo", "play", "Reproducir", "pri")}${boton("aleatorio", "azar", "Aleatorio")}</div>` : "");
const aListaTodo = () => boton("grupoLista", "listas", "A una lista");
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
  return `<div class="buscador">${ic("lupa")}<input id="bq" type="search" placeholder="Buscar en tu biblioteca" aria-label="Buscar en tu biblioteca" value="${esc(V.q)}"></div>
    <div class="subs" role="tablist">${SUBS.map(([k, n]) => `<button type="button" role="tab" data-a="sub" data-v="${k}" aria-selected="${V.sub === k}">${n}</button>`).join("")}</div>
    ${usadas.length > 1 ? `<div class="chips" aria-label="Filtrar por plataforma">${usadas.map((p) => `<button type="button" class="chip p-${p}" data-a="plat" data-v="${p}" aria-pressed="${V.plat.has(p)}">${PLAT[p].n}</button>`).join("")}</div>` : ""}
    <div id="bres">${bibResultado()}</div>`;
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
  if (V.sub === "artistas") return grupos([...x.art.values()].sort((a, b) => orden(a.n || "zzz", b.n || "zzz")), "artista", true);
  if (V.sub === "discos") return x.dis.size ? grupos([...x.dis.values()].sort((a, b) => orden(a.n, b.n)), "disco", true) : vacio("Todavía ningún tema tiene disco. Se completa solo cuando lo encuentra, o lo escribís en «Editar».");
  if (V.sub === "etiquetas") return x.eti.size ? grupos([...x.eti.values()].sort((a, b) => orden(a.n, b.n)), "etiqueta", true) : vacio("Las etiquetas sirven para agrupar por lo que quieras: un género, una época, un ensayo. Se escriben en «Editar» o al agregar.");
  const f = { titulo: (a, b) => orden(a.t, b.t), artista: (a, b) => orden(a.a, b.a) || orden(a.t, b.t), nuevas: (a, b) => b.c - a.c }[AJ.ordenCanciones] || ((a, b) => orden(a.t, b.t));
  const ids = x.todas.slice().sort((a, b) => f(D.c.get(a), D.c.get(b)));
  return `<div class="linea">${botonera(ids)}<label class="orden">Orden <select data-c="ordenCanciones">${[["titulo", "Título"], ["artista", "Artista"], ["nuevas", "Últimas agregadas"]].map(([k, n]) => `<option value="${k}"${AJ.ordenCanciones === k ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>${canciones(ids, "todas")}`;
}
function grupos(l, tipo, letras) {   // filas de artistas, discos o etiquetas
  let letra = "";
  return `<ul class="grupos">${l.map((g) => {
    const h = tipo === "disco" ? `#/disco/${E(g.a)}/${E(g.n)}` : `#/${tipo}/${E(g.n || "~")}`;
    const c0 = D.c.get(g.ids.find((id) => D.c.get(id).img)) || D.c.get(g.ids[0]), L = (norm(g.n)[0] || "#").toUpperCase(), salto = letras && l.length > 12 && L !== letra;
    letra = L;
    return `${salto ? `<li class="letra" aria-hidden="true">${esc(L)}</li>` : ""}<li><a href="${h}">${estante(g.ids)}${tipo === "disco" ? `<span class="tapa">${tapa(c0.img, c0.l[0].p)}</span>` : ""}
      <span class="txt"><span class="t">${esc(g.n || "Sin artista")}</span><span class="s">${tipo === "disco" ? `<b>${esc(g.a)}</b>` : ""}<span>${temas(g.ids.length)}</span><span class="pl">${platsTexto(g.ids)}</span></span></span></a></li>`;
  }).join("")}</ul>`;
}

function artista(n = "") {
  const g = indices().art.get(normArtista(n === "~" ? "" : n));
  if (!g) return volver("#/", "Biblioteca") + vacio(`No hay temas de ${esc(n)}${V.plat.size ? " en las plataformas elegidas" : ""}.`, `<a class="btn" href="#/buscar/0/${E(n)}">Buscar su música</a>`);
  const ids = g.ids.slice().sort(porDisco), cortes = {};
  const conDisco = ids.filter((id) => D.c.get(id).d), sueltas = ids.filter((id) => !D.c.get(id).d), todo = [...conDisco, ...sueltas];
  let antes = null;
  todo.forEach((id, i) => {
    const c = D.c.get(id), k = norm(c.d);
    if (k !== antes) cortes[i] = c.d ? `<li class="corte"><a href="#/disco/${E(c.a)}/${E(c.d)}">${esc(c.d)}</a>${c.y ? `<span>${esc(c.y)}</span>` : ""}</li>` : conDisco.length ? '<li class="corte">Sin disco</li>' : "";
    antes = k;
  });
  return `${volver("#/", "Biblioteca")}<div class="cabv">${estante(ids)}<div><h1>${esc(g.n || "Sin artista")}</h1><p>${temas(ids.length)}${duracion(ids) ? ", " + largo(duracion(ids)) : ""}. ${esc(platsTexto(ids))}.</p></div></div>
    <div class="linea">${botonera(ids)}<div class="bots">${aListaTodo()}${g.n ? `<a class="btn" href="#/buscar/0/${E(g.n)}">${ic("lupa")}Buscar más</a>` : ""}</div></div>${canciones(todo, "artista:" + normArtista(g.n), { sinArtista: true, sinDisco: true, cortes })}`;
}
function disco(a = "", d = "") {
  const g = indices().dis.get(normArtista(a) + "|" + norm(d));
  if (!g) return volver("#/", "Biblioteca") + vacio("Ese disco ya no está.");
  const ids = g.ids.slice().sort(porDisco), c = D.c.get(ids.find((id) => D.c.get(id).img)) || D.c.get(ids[0]);
  return `${volver(`#/artista/${E(a)}`, a)}<div class="cabv"><span class="tapa gr">${tapa(c.img, c.l[0].p)}</span><div><h1>${esc(g.n)}</h1><p><a href="#/artista/${E(a)}">${esc(a)}</a>${c.y ? ", " + esc(c.y) : ""}</p><p>${temas(ids.length)}${duracion(ids) ? ", " + largo(duracion(ids)) : ""}</p></div></div>
    <div class="linea">${botonera(ids)}${aListaTodo()}</div>${canciones(ids, "disco:" + normArtista(a) + "|" + norm(d), { sinArtista: true, sinDisco: true })}`;
}
function etiqueta(n = "") {
  const g = indices().eti.get(norm(n));
  if (!g) return volver("#/", "Biblioteca") + vacio("Ningún tema tiene esa etiqueta.");
  const ids = g.ids.slice().sort((a, b) => orden(D.c.get(a).a, D.c.get(b).a) || porDisco(a, b));
  return `${volver("#/", "Biblioteca")}<div class="cabv">${estante(ids)}<div><h1>${esc(g.n)}</h1><p>${temas(ids.length)}</p></div></div><div class="linea">${botonera(ids)}${aListaTodo()}</div>${canciones(ids, "etiqueta:" + norm(n))}`;
}

/* ====================== Favoritos, Recientes y Listas ====================== */

function favoritos() {
  const ids = [...D.c.values()].filter((c) => c.f).sort((a, b) => b.f - a.f).map((c) => c.id);
  return `<div class="cabv"><div><h1>Favoritos</h1></div></div><div class="linea">${botonera(ids)}</div>${ids.length ? canciones(ids, "favoritos", { arrastra: true }) : vacio("Marcá un tema como favorito desde sus opciones o desde el reproductor.")}`;
}
function recientes() {
  const ids = P.recientes.filter((id) => D.c.has(id));
  return `<div class="cabv"><div><h1>Recientes</h1></div></div>${ids.length ? canciones(ids, "recientes") : vacio("Acá quedan los últimos 50 temas que escuchaste en este dispositivo.")}`;
}
const ORDEN_LISTAS = { manual: ["Manual (arrastrar)", (a, b) => (a.o || 0) - (b.o || 0)], nombre: ["Nombre A-Z", (a, b) => orden(a.n, b.n)], nombreZ: ["Nombre Z-A", (a, b) => orden(b.n, a.n)],
  nuevas: ["Más nuevas primero", (a, b) => b.c - a.c], viejas: ["Más viejas primero", (a, b) => a.c - b.c], modif: ["Modificadas recientemente", (a, b) => (b.m || 0) - (a.m || 0)],
  mas: ["Más temas", (a, b) => b.s.length - a.s.length], menos: ["Menos temas", (a, b) => a.s.length - b.s.length] };
function listasOrdenadas() {
  const l = [...D.l.values()];
  return { fav: l.filter((x) => x.f).sort((a, b) => b.f - a.f), resto: l.filter((x) => !x.f).sort((ORDEN_LISTAS[AJ.ordenListas] || ORDEN_LISTAS.nombre)[1]) };
}
const filaLista = (l) => { const s = l.s.filter((id) => D.c.has(id)); return `<li class="fila" data-l="${l.id}"><a class="cuerpo" href="#/lista/${l.id}">${estante(s)}<span class="txt"><span class="t">${esc(l.n)}</span><span class="s"><span>${temas(s.length)}</span>${duracion(s) ? `<span>${largo(duracion(s))}</span>` : ""}</span></span></a>
  <button type="button" class="ico" data-a="favLista" aria-pressed="${!!l.f}" aria-label="${l.f ? "Quitar de favoritas" : "Marcar como favorita"}">${ic(l.f ? "estrellaL" : "estrella")}</button><button type="button" class="ico" data-a="menuLista" aria-label="Opciones de ${esc(l.n)}">${ic("mas")}</button><span class="asa" title="Arrastrar para ordenar">${ic("asa")}</span></li>`; };
function listas() {
  const { fav, resto } = listasOrdenadas();
  return `<div class="cabv"><div><h1>Listas</h1></div></div><div class="linea">${boton("nuevaLista", "sumar", "Nueva lista", "pri")}${D.l.size > 1 ? `<label class="orden">Orden <select data-c="ordenListas">${Object.entries(ORDEN_LISTAS).map(([k, [n]]) => `<option value="${k}"${AJ.ordenListas === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}</div>
    ${fav.length ? `<h2>Favoritas</h2><ol class="filas" data-orden="fav">${fav.map(filaLista).join("")}</ol>` : ""}${resto.length ? `${fav.length ? "<h2>Otras</h2>" : ""}<ol class="filas" data-orden="manual">${resto.map(filaLista).join("")}</ol>` : ""}
    ${D.l.size ? "" : vacio("Una lista puede mezclar temas de cualquier plataforma: por artista, por ánimo, para un viaje.")}`;
}
function lista(id) {
  const l = D.l.get(id);
  if (!l) return volver("#/listas", "Listas") + vacio(D.nube === "conectando" ? "Trayendo tus listas…" : "Esa lista ya no está.");
  const ids = l.s.filter((x) => D.c.has(x));
  return `${volver("#/listas", "Listas")}<div class="cabv" data-l="${id}">${estante(ids)}<div><h1>${esc(l.n)}</h1><p>${temas(ids.length)}${duracion(ids) ? ", " + largo(duracion(ids)) : ""}</p></div>
    <button type="button" class="ico" data-a="favLista" aria-pressed="${!!l.f}" aria-label="${l.f ? "Quitar de favoritas" : "Marcar como favorita"}">${ic(l.f ? "estrellaL" : "estrella")}</button><button type="button" class="ico" data-a="menuLista" aria-label="Opciones de la lista">${ic("mas")}</button></div>
    <div class="linea">${botonera(ids)}</div>${ids.length ? canciones(ids, "lista:" + id, { arrastra: true }) : vacio("La lista está vacía. En cualquier tema, abrí sus opciones y elegí «Agregar a una lista».", `<a class="btn" href="#/agregar">Agregar música</a>`)}`;
}

/* ====================== Agregar: links y sugerencias de artistas ====================== */

const AG = { texto: "", items: [], lista: "", eti: "", sug: null, n: 0 };
function agregar() {
  return `<div class="cabv"><div><h1>Agregar música</h1></div></div>
    <div class="entrada"><textarea id="ag" rows="1" placeholder="Un artista, o links de temas" aria-label="Nombre de un artista o links de temas">${esc(AG.texto)}</textarea>${boton("pegar", "pegar", "Pegar")}</div><div id="agr">${agResultado()}</div>`;
}
agregar.tras = () => { const t = $("#ag"); crecer(t); if (ANCHA.matches || !AG.texto) t.focus({ preventScroll: true }); };
const crecer = (t) => { t.style.height = "auto"; t.style.height = Math.min(AG.items.length ? 76 : 180, t.scrollHeight + 2) + "px"; };

function agResultado() {
  if (AG.items.length) {
    const n = AG.items.filter((x) => x.est !== "mal" && x.l.k !== "a").length, ls = listasOrdenadas();
    return `<ul class="rev">${AG.items.map(filaRev).join("")}</ul>
      ${n ? `<div class="destino"><label>Sumar también a una lista<select data-c="agLista"><option value="">Ninguna</option>${[...ls.fav, ...ls.resto].map((l) => `<option value="${l.id}"${AG.lista === l.id ? " selected" : ""}>${esc(l.n)}</option>`).join("")}<option value="+">Nueva lista…</option></select></label>
      <label>Etiquetas, separadas por coma<input id="agEti" list="etis" value="${esc(AG.eti)}" autocomplete="off"></label>${listaEtis()}${boton("agGuardar", "sumar", `Agregar ${temas(n)}`, "pri", AG.items.some((x) => x.est === "busca") ? "disabled" : "")}</div>` : ""}`;
  }
  if (AG.texto.trim()) return `<div id="sug">${sugerencias()}</div>`;
  return `<ul class="ayuda"><li><b>Escribí un artista</b> para ver en qué plataformas está y elegir sus temas.</li><li><b>Pegá uno o varios links</b> de YouTube, SoundCloud, Bandcamp o Spotify, todos juntos si querés.</li>
    <li><b>Desde el celular</b>, en la app de cada plataforma tocá Compartir y elegí Fonoteca. Aparece cuando la instalás.</li></ul>`;
}
const listaEtis = () => `<datalist id="etis">${[...indices().eti.values()].map((g) => `<option value="${esc(g.n)}">`).join("")}</datalist>`;
function filaRev(x) {
  const p = PLAT[x.l.p].n;
  if (x.est === "mal") return `<li class="rv mal" data-r="${x.id}"><i class="p-${x.l.p}"></i><p><b>${esc(p)}</b> ${esc(x.aviso)}</p><button type="button" class="ico" data-a="agQuitar" aria-label="Quitar">${ic("x")}</button></li>`;
  if (x.l.k === "a") return `<li class="rv" data-r="${x.id}"><i class="p-${x.l.p}"></i><p>Es la página de un artista en ${esc(p)}.</p>${boton("agPagina", "", "Ver sus temas")}<button type="button" class="ico" data-a="agQuitar" aria-label="Quitar">${ic("x")}</button></li>`;
  if (x.est === "busca") return `<li class="rv busca" data-r="${x.id}"><i class="p-${x.l.p}"></i><p>Leyendo el link de ${esc(p)}…</p></li>`;
  const ya = tieneLink(x.l), otra = !ya && mismaCancion(x.a, x.t, x.l.k), traer = x.l.k === "d" && (["yt", "sc", "dz"].includes(x.l.p) || (x.l.p === "bc" && F.hayAyudante()));
  return `<li class="rv" data-r="${x.id}"><i class="p-${x.l.p}"></i><span class="tapa">${tapa(x.img, x.l.p)}</span><div class="campos">
      <input data-f="t" value="${esc(x.t)}" aria-label="Título" placeholder="Título"><input data-f="a" value="${esc(x.a)}" aria-label="Artista" placeholder="Artista${x.a ? "" : " (falta)"}" list="arts">${x.l.k === "c" ? `<input data-f="d" value="${esc(x.d)}" aria-label="Disco" placeholder="Disco">` : ""}
      ${!x.a && x.quien && x.quien.length ? `<p class="nota quien">¿De quién es? ${x.quien.map((q) => `<button type="button" class="btn chico" data-a="agQuien" data-v="${esc(q)}">${esc(q)}</button>`).join(" ")}</p>` : ""}
      <p class="nota">${esc(p)}${x.l.k === "d" ? ", disco o lista completa" : ""}${x.dur ? ", " + hms(x.dur) : ""}. ${ya ? "Ya lo tenés." : otra ? "Ya tenés este tema: se le suma este link." : ""} ${esc(x.aviso || "")}</p>${traer ? boton("agTraer", "", "Traer sus temas uno por uno") : ""}</div>
    <button type="button" class="ico" data-a="agQuitar" aria-label="Quitar">${ic("x")}</button></li>`;
}
const pintarAg = () => { const r = $("#agr"); if (r) r.innerHTML = agResultado(); };
function pintarRev(x) { const li = $(`[data-r="${x.id}"]`); if (li && !li.contains(document.activeElement)) li.outerHTML = filaRev(x); const b = $('[data-a="agGuardar"]'); if (b) b.disabled = AG.items.some((y) => y.est === "busca"); }

let tAg = 0;
function agCambio(t) {
  AG.texto = t;
  clearTimeout(tAg);
  const ls = F.extraerLinks(t);
  if (ls.length) { reconocer(ls); if ($("#ag")) crecer($("#ag")); return; }
  AG.items = []; AG.sug = null; pintarAg();
  if (t.trim().length > 1) tAg = setTimeout(async () => {
    const x = await F.sugerirArtistas(t).catch((e) => ({ error: e.message }));
    if (AG.texto === t) { AG.sug = x; const s = $("#sug"); if (s) s.innerHTML = sugerencias(); }
  }, 350);
}
function sugerencias() {
  const t = AG.texto.trim(), q = norm(t), mios = [...indices().art.values()].filter((a) => a.n && norm(a.n).includes(q)).slice(0, 4), s = AG.sug;
  const tuyo = (n) => { const g = indices().art.get(normArtista(n)); return g ? `, ${temas(g.ids.length)} en tu biblioteca` : ""; };
  const de = Array.isArray(s) ? s : [];
  return `<ul class="grupos">${mios.filter((a) => !de.some((x) => normArtista(x.n) === normArtista(a.n))).map((a) => `<li><a href="#/buscar/0/${E(a.n)}">${estante(a.ids)}<span class="txt"><span class="t">${esc(a.n)}</span><span class="s"><span>${temas(a.ids.length)} en tu biblioteca</span></span></span></a></li>`).join("")}
    ${de.map((x) => `<li><a href="#/buscar/${x.dz}/${E(x.n)}"><span class="tapa red">${tapa(x.img)}</span><span class="txt"><span class="t">${esc(x.n)}</span><span class="s"><span>${x.discos} ${x.discos === 1 ? "disco" : "discos"}${tuyo(x.n)}</span></span></span></a></li>`).join("")}</ul>
    ${s === null ? '<p class="nota">Buscando artistas…</p>' : s.error ? `<p class="nota">No se pudo consultar la lista de artistas. ${esc(s.error)}</p>` : !de.length && !mios.length ? '<p class="nota">Ningún artista con ese nombre en el catálogo de consulta.</p>' : ""}
    ${t.length > 1 ? `<p class="nota"><a href="#/buscar/0/${E(t)}">Buscar «${esc(t)}» como artista</a> o <a href="#/buscar/0/${E(t)}/tema">como tema</a></p>` : ""}`;
}
async function reconocer(ls, ctx = "") {
  const antes = AG.items;
  AG.items = ls.map((l) => antes.find((x) => F.mismoLink(x.l0, l)) || { id: "r" + ++AG.n, l0: { ...l }, l, est: l.k === "a" ? "ok" : "busca", t: "", a: "", d: "", img: "", dur: 0, toc: {} });
  pintarAg();
  await Promise.all(AG.items.filter((x) => x.est === "busca" && !x.va).map((x) => { x.va = 1; return leerItem(x, ctx); }));
}
async function leerItem(x, ctx) {
  const poner = (d) => { for (const k in d) if (!x.toc[k]) x[k] = d[k]; };
  try {
    const d = await F.datosDeLink(x.l, ctx);
    poner(d); x.est = "ok"; pintarRev(x);
    if (!x.a && x.t) { x.quien = await F.quienSera(x.t, x.l.k).catch(() => []); if (x.quien.length) pintarRev(x); }
    await ubicarEnDisco(x);
  } catch (e) { x.est = "mal"; x.aviso = e.message; pintarRev(x); }
}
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
async function temasSC(l, artista, donde) {
  await P.apiSC();
  const f = document.createElement("iframe"), caja = donde || $("#lector");
  f.title = "SoundCloud"; f.width = "100%"; f.height = "166"; f.allow = "encrypted-media";
  f.src = "https://w.soundcloud.com/player/?show_teaser=false&url=" + E(P.urlSC(l));
  caja.replaceChildren(f);
  const w = SC.Widget(f);
  await Promise.race([new Promise((ok) => w.bind(SC.Widget.Events.READY, ok)), espera(12000).then(() => { throw new Error("SoundCloud no respondió."); })]);
  let s = [];
  for (let i = 0; i < 12; i++) { await espera(400); s = await new Promise((ok) => w.getSounds((x) => ok(x || []))); if (s.length && s.every((x) => x.title)) break; }
  if (!donde) f.remove();
  return s.filter((x) => x.title && x.permalink_url).map((x) => F.deSoundCloud(x, artista));
}
async function idsDeLista(id, donde) {
  await P.apiYT();
  const f = document.createElement("iframe"), caja = donde || $("#lector");
  f.title = "YouTube"; f.width = "100%"; f.height = donde ? "220" : "200"; f.allow = "autoplay; encrypted-media; picture-in-picture";
  f.src = `https://www.youtube.com/embed/videoseries?list=${E(id)}&enablejsapi=1&playsinline=1&rel=0&origin=${E(location.origin)}`;
  caja.replaceChildren(f);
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
const PANELES = ["yt", "sc", "bc", "sp"];
function buscar(dz = "0", n = "", modo = "") {
  const k = [dz, n, modo].join("|");
  if (BU.k !== k) {
    Object.assign(BU, { k, dz: +dz || 0, n, modo, img: "", info: { links: [], candidatos: [], buscando: !modo }, p: "yt", tocoP: false, sel: new Map(), pag: {}, q: n });
    if (!modo) ubicar();
  }
  const i = BU.info, mb = i.mb;
  return `${volver("#/agregar", "Agregar")}<div class="cabv"><span id="bu-img" class="tapa gr red"${BU.img ? "" : " hidden"}>${tapa(BU.img)}</span><div><h1>${esc(n)}</h1><p id="bu-sub">${subFicha(mb, i)}</p></div></div><div id="bu-links">${linksFicha(i)}</div>
    <div class="subs" role="tablist">${PANELES.map((p) => `<button type="button" role="tab" class="p-${p}" data-a="panel" data-v="${p}" aria-selected="${BU.p === p}">${PLAT[p].n}</button>`).join("")}</div><div id="pan"><div id="pan-a"></div><div id="lec"></div><div id="pan-b"></div></div>`;
}
buscar.tras = () => { cortarLecturas(); pintarPanel(); cargarPanel(); };
// Al redibujar o cambiar de pestaña, el reproductor del que se leía ya no está: esa lectura se empieza de nuevo
const cortarLecturas = () => Object.values(BU.pag).forEach((g) => { if (g && g.est === "carga") { g.est = g.items.length ? "ok" : ""; g.turno++; } });
const subFicha = (mb, i) => (BU.modo ? "Resultados para ese tema." : i.buscando && !mb ? "Buscando sus páginas oficiales…" : mb ? [mb.pais, mb.desde && "desde " + mb.desde].filter(Boolean).map(esc).join(", ") + "." : "No encontré datos de este artista. Podés buscar igual en cada plataforma.")
  + (i.candidatos.length > 1 ? ` <button type="button" class="enlace" data-a="otroArtista">¿Es otro ${esc(BU.n)}?</button>` : "");
const linksFicha = (i) => (i.links.length ? `<p class="paginas">${F.ORDEN.map(oficial).filter(Boolean).map((l) => `<a class="chip p-${l.p}" href="${esc(l.u)}" target="_blank" rel="noopener">${PLAT[l.p].n}${ic("afuera")}</a>`).join("")}</p>` : "");
async function ubicar(mbid) {
  const k = BU.k, vale = () => BU.k === k;
  if (!BU.dz || !BU.img) { const x = await F.artistaDeezer(BU.n).catch(() => null); if (!vale()) return; if (x) { BU.dz = BU.dz || x.dz; BU.img = x.dz === BU.dz ? x.img : ""; const im = $("#bu-img"); if (im && BU.img) { im.innerHTML = tapa(BU.img); im.hidden = false; } } }
  await F.ubicarArtista({ dz: mbid ? 0 : BU.dz, nombre: BU.n, mbid }, (info) => {
    if (!vale()) return;
    if (mbid) info.candidatos = BU.info.candidatos;
    BU.info = info;
    if (ruta().n !== "buscar") return;
    $("#bu-sub").innerHTML = subFicha(info.mb, info); $("#bu-links").innerHTML = linksFicha(info);
    if (!BU.tocoP && !info.buscando) { const p = PANELES.find((x) => info.links.some((l) => l.p === x)); if (p && p !== BU.p && !pagDe(BU.p).items.length) { BU.p = p; pintar(); return; } }
    cargarPanel();
  });
}
const pagDe = (p) => BU.pag[p] || (BU.pag[p] = { est: "", items: [], sig: "", msg: "", hecho: "", turno: 0 });
const oficial = (p) => BU.info.links.find((l) => l.p === p && (p !== "yt" || /^UC/.test(l.id))) || BU.info.links.find((l) => l.p === p);   // en YouTube, mejor el canal con su id
const deQuien = () => (BU.modo ? "" : BU.n);

function panel() {
  const p = BU.p, g = pagDe(p), o = oficial(p), con = F.hayAyudante();
  const pegar = `<form class="entrada" data-s="pegarAca"><textarea rows="1" name="t" placeholder="Pegá links de ${esc(PLAT[p].n)}" aria-label="Pegar links de ${esc(PLAT[p].n)}"></textarea><button class="btn">Leer</button></form>`;
  const afuera = `<a class="btn" href="${esc(o ? o.u : F.buscarAfuera[p](BU.q || BU.n))}" target="_blank" rel="noopener">${ic("afuera")}${o ? "Abrir su página" : "Buscar"} en ${PLAT[p].n}</a>`;
  let arriba = "";
  if (p === "yt" && con) arriba = `<form class="entrada" data-s="buscarYT"><input name="q" type="search" value="${esc(BU.q)}" aria-label="Buscar en YouTube"><button class="btn pri">Buscar</button></form>${o ? `<p class="nota">${g.hecho === "canal" ? "Son los videos de su canal oficial." : `<button type="button" class="enlace" data-a="canal">Ver los videos de su canal oficial</button>`}</p>` : ""}`;
  else if (p === "yt" && (g.msg || !(o && /^UC/.test(o.id)))) arriba = `<p class="nota">Para buscar en YouTube desde acá hace falta el <a href="#/ajustes">ayudante</a>. Mientras tanto, buscá allá, copiá los links y pegalos abajo.</p>${afuera}`;
  else if (p === "sc" && !o) arriba = `<p class="nota">No encontré su perfil oficial. Buscalo en SoundCloud y pegá el link del perfil o de los temas.</p>${afuera}`;
  else if (p === "bc" && !(o && con)) arriba = `<p class="nota">${con ? "No encontré su página oficial." : `Para ver sus temas desde acá hace falta el <a href="#/ajustes">ayudante</a>.`} También podés pegar links, o el código de «Share / Embed» de Bandcamp, que hace que el tema suene acá.</p>${afuera}`;
  else if (p === "sp") arriba = `<p class="nota">Spotify no permite listar sus temas en otras apps. Abrilo allá, en cada tema o disco tocá Compartir, copiá el enlace y pegalo acá. Podés pegar varios juntos.</p>${afuera}`;
  return [arriba, `${g.est === "carga" ? '<p class="nota">Buscando temas…</p>' : g.msg ? `<p class="nota mal">${esc(g.msg)}</p>` : ""}
    ${g.items.length ? `<ul class="filas cands">${g.items.map((x, i) => filaCand(x, i)).join("")}</ul>` : g.est === "ok" && !g.msg ? '<p class="nota">No hay temas para mostrar.</p>' : ""}${g.sig ? `<p>${boton("masCand", "", "Ver más")}</p>` : ""}${pegar}`];
}
function pintarPanel() {   // #lec queda quieto: ahí está el reproductor oficial del que se leen los temas
  if (!$("#pan")) return;
  const [a, b] = panel(), A0 = $("#pan-a"), t = ($("#pan-b textarea") || {}).value;
  if (A0.html !== a) { A0.innerHTML = a; A0.html = a; }
  $("#pan-b").innerHTML = b;
  if (t) $("#pan-b textarea").value = t;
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
  else if (p === "yt" && o && /^UC/.test(o.id)) hacer = async () => {
    if (!g.ids) g.ids = await idsDeLista("UULF" + o.id.slice(2), $("#lec")).catch(() => idsDeLista("UU" + o.id.slice(2), $("#lec")));   // UULF: sin videos cortos
    const n = g.items.filter((x) => !x.pegado).length + (g.salto || 0), lote = g.ids.slice(n, n + 24), items = await F.titulosDeYouTube(lote, deQuien());
    g.salto = (g.salto || 0) + lote.length - items.length; g.hecho = "canal";
    return { items, sig: n + 24 < g.ids.length ? "si" : "" };
  };
  else if (p === "sc" && o) hacer = async () => ({ items: await temasSC(o, deQuien(), $("#lec")), sig: "" });
  else if (p === "bc" && o && con) hacer = async () => ({ items: (await F.temasDeBandcamp(o, deQuien())).items, sig: "" });
  if (!hacer) return;
  const t = ++g.turno;
  g.est = "carga"; g.msg = ""; if (!/^mas/.test(pedido || "")) g.items = g.items.filter((x) => x.pegado);
  pintarPanel();
  try { const r = await hacer(); if (BU.k !== k || g.turno !== t) return; g.items.push(...r.items.filter((x) => !g.items.some((y) => F.mismoLink(x.l, y.l)))); g.sig = r.sig; }
  catch (e) { if (g.turno !== t) return; g.msg = e.message || "No se pudo leer la lista."; g.sig = ""; }
  g.est = "ok";
  if (BU.k === k && BU.p === p && ruta().n === "buscar") pintarPanel();
}

/* ====================== Ajustes ====================== */

function ajustes() {
  const estado = { no: "", sinred: "", conectando: "Conectando…", bien: "Tu biblioteca está sincronizada.", reglas: "Firebase todavía no acepta los datos de Fonoteca: faltan publicar sus reglas." }[D.nube];
  const sel = (k, ops) => `<select data-c="${k}">${ops.map(([v, n]) => `<option value="${v}"${AJ[k] === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
  return `<div class="cabv"><div><h1>Cuenta y ajustes</h1></div></div>
  <section class="aj"><h2>Cuenta</h2>${D.usuario ? `<p>Entraste como <b>${esc(D.usuario.mail)}</b>. ${estado}</p>${boton("salir", "", "Salir de la cuenta")}` : `<p>Sin cuenta, la biblioteca queda en este dispositivo. Con cuenta, se ve igual en el celular y en la PC. Sirve la misma que usás en ANote y Listas.</p>${D.nube === "conectando" ? "<p>Conectando…</p>" : D.nube === "sinred" ? `<p>No se pudo conectar con tu cuenta. ${boton("reconectar", "", "Reintentar", "chico")}</p>` : ""}
    <div class="bots">${boton("google", "", "Entrar con Google", "pri")}${boton("mail", "", "Entrar con mail")}</div>`}</section>
  <section class="aj"><h2>Ayudante</h2><p>Permite buscar en YouTube y leer las páginas de Bandcamp desde Fonoteca. Es un script gratuito en tu cuenta de Google. <a href="https://github.com/luchorcompartidos/fonoteca#ayudante" target="_blank" rel="noopener">Ver cómo se crea</a>.</p>
    <form class="entrada" data-s="ayudante"><input name="u" value="${esc(AJ.ayudante)}" placeholder="https://script.google.com/macros/s/…/exec" aria-label="Dirección del ayudante" inputmode="url" autocomplete="off"><button class="btn">Guardar y probar</button></form><p class="nota" id="ayu-msg">${F.hayAyudante() ? "Configurado." : ""}</p></section>
  <section class="aj"><h2>Qué link suena</h2><p>Cuando un tema está en más de una plataforma, se usa la primera de este orden. En cada tema podés elegir otra.</p>
    <ol class="ordenp">${AJ.orden.map((p, i) => `<li><i class="p-${p}"></i><span>${PLAT[p].n}</span><small>${{ dentro: "Suena acá", toque: "Suena acá, tocando su play", afuera: "Se abre en su sitio" }[PLAT[p].modo]}</small>${i ? `<button type="button" class="ico" data-a="subirP" data-v="${p}" aria-label="Subir ${PLAT[p].n}">${ic("arriba")}</button>` : ""}</li>`).join("")}</ol>
    <label class="si"><input type="checkbox" data-c="saltear"${AJ.saltear ? " checked" : ""}> Al reproducir una lista, saltear lo que no suena solo (Bandcamp, Spotify y otros)</label></section>
  <section class="aj"><h2>Aspecto</h2><label class="orden">Tema ${sel("tema", [["auto", "El del dispositivo"], ["claro", "Claro"], ["oscuro", "Oscuro"]])}</label></section>
  <section class="aj"><h2>Respaldo</h2><p>Un archivo con toda la biblioteca y las listas. Al importarlo se suma a lo que ya tenés.</p><div class="bots">${boton("exportar", "", "Exportar")}${boton("importar", "", "Importar")}</div></section>
  ${matchMedia("(display-mode: standalone)").matches ? "" : `<section class="aj"><h2>Instalar</h2><p>Instalada, Fonoteca aparece en el menú Compartir del celular.</p>${boton("instalar", "", "Instalar la app")}</section>`}
  <p class="nota">Los datos de artistas y discos salen de Deezer, MusicBrainz y Wikidata. La música suena siempre en el reproductor oficial de cada plataforma. Fonoteca ${esc(APP_VERSION)}.</p>`;
}

/* ====================== Dibujar ====================== */

const VISTAS = { "": biblioteca, artista, disco, etiqueta, listas, lista, agregar, buscar, favoritos, recientes, ajustes };
const NAV = [["", "bib", "Biblioteca", ["", "artista", "disco", "etiqueta"]], ["listas", "listas", "Listas", ["listas", "lista"]], ["agregar", "sumar", "Agregar", ["agregar", "buscar"]], ["favoritos", "estrella", "Favoritos", ["favoritos"]], ["recientes", "reloj", "Recientes", ["recientes"]]];
let hash = null;
function pintar() {
  const r = ruta(), f = VISTAS[r.n] || biblioteca, v = $("#vista"), misma = hash === location.hash;
  if (!misma) { V.hasta = TANDA; if (V.sel) V.sel = null; }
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
const repintar = () => { const n = ruta().n; if (n === "agregar") return; if (n === "buscar") { if (!$("#pan").contains(document.activeElement) || document.activeElement.tagName === "BUTTON") pintarPanel(); pintarAcc(); return; } if (n === "ajustes" && $("#vista").contains(document.activeElement) && document.activeElement.tagName === "INPUT") return; pintar(); };
let tRe = 0;
alCambiar(() => { cancelAnimationFrame(tRe); tRe = requestAnimationFrame(() => { repintar(); pintarSon(); }); });

function pintarAcc() {   // barra de lo elegido
  const a = $("#acc"), n = ruta().n, b = n === "buscar" ? BU.sel.size : V.sel ? V.sel.size : 0;
  a.hidden = !(V.sel || (n === "buscar" && b));
  if (a.hidden) { a.innerHTML = ""; return; }
  if (n === "buscar") { a.innerHTML = `<b>${b} ${b === 1 ? "elegido" : "elegidos"}</b>${boton("candBib", "sumar", "A Biblioteca", "pri")}${boton("candLista", "listas", "A una lista")}<button type="button" class="ico" data-a="candNada" aria-label="Quitar la selección">${ic("x")}</button>`; return; }
  const d = b ? "" : "disabled";
  a.innerHTML = `<button type="button" class="ico" data-a="selFin" aria-label="Terminar la selección">${ic("x")}</button><b>${b} ${b === 1 ? "elegido" : "elegidos"}</b>${boton("selTodo", "", b === V.lista.ids.length ? "Ninguno" : "Todos")}${boton("selTocar", "play", "Reproducir", "", d)}${boton("selCola", "cola", "A la cola", "", d)}${boton("selLista", "listas", "A una lista", "", d)}${boton("selFav", "estrella", "Favoritos", "", d)}${boton("selEti", "editar", "Etiquetar", "", d)}
    ${n === "lista" ? boton("selSacar", "x", "Quitar de la lista", "", d) : n === "recientes" ? boton("selOlvidar", "x", "Quitar de Recientes", "", d) : ""}${boton("selBorrar", "tacho", "Eliminar", "peligro", d)}`;
}

/* ---- Reproductor ---- */
$("#son-cab").innerHTML = `<button type="button" class="ico" data-a="achicar" aria-label="Achicar el reproductor">${ic("abajo")}</button><b id="son-de"></b>`;
$("#ctl").innerHTML = `<div class="prog"><input type="range" id="pos" min="0" max="0" value="0" step="1" aria-label="Avance del tema"><span id="t1"></span><span id="t2"></span></div>
  <div class="ctl-f"><button type="button" class="ct" data-a="agrandar"></button><div class="bs"><button type="button" class="ico" data-a="azar" aria-label="Aleatorio">${ic("azar")}</button><button type="button" class="ico" data-a="anterior" aria-label="Anterior">${ic("ant")}</button><button type="button" class="ico toca" data-a="alternar"></button><button type="button" class="ico" data-a="siguiente" aria-label="Siguiente">${ic("sig")}</button><button type="button" class="ico" data-a="rep" aria-label="Repetir"></button></div></div>
  <p id="son-msg"></p><div class="ctl-m"></div>`;
let firmaCola = "", moviendo = false;
const nombreOrigen = () => { const [t, k] = R.origen.split(/:(.*)/s); return t === "lista" ? (D.l.get(k) || {}).n || "Lista" : { todas: "Canciones", favoritos: "Favoritos", recientes: "Recientes", artista: (actual() || {}).a, disco: (actual() || {}).d, etiqueta: k, busca: "Búsqueda" }[t] || "Cola"; };
function pintarSon() {
  const c = actual(), s = $("#son"), hay = !!c && R.estado !== "vacio";
  s.hidden = !hay; document.body.classList.toggle("con-son", hay); document.body.classList.toggle("grande", hay && V.grande && !ANCHA.matches);
  document.title = hay && /sonando|espera|afuera/.test(R.estado) ? `${c.t}${c.a ? ", " + c.a : ""}` : "Fonoteca";
  if (!hay) { firmaCola = ""; marcarSuena(); return; }
  const l = R.link || elegir(c), modo = modoDe(l), activo = R.estado !== "listo";
  s.dataset.v = !activo ? "" : modo === "afuera" ? "af" : l.p;
  $("#son-de").textContent = R.prueba ? "Prueba: todavía no está en tu biblioteca" : nombreOrigen();
  $(".ct", s).innerHTML = `${lomos(R.link ? { ...c, l: c.l } : c)}<span class="tapa">${tapa(c.img, l.p)}</span><span class="txt"><span class="t">${esc(c.t)}</span><span class="s"><b>${esc(c.a || "Sin artista")}</b><span>${PLAT[l.p].n}</span></span></span>`;
  $(".ct", s).setAttribute("aria-label", `${c.t}, de ${c.a}. Ver el reproductor`);
  const t = $(".toca", s), suena = R.estado === "sonando" || R.estado === "cargando", manual = activo && modo !== "dentro";
  t.innerHTML = ic(suena ? "pausa" : "play"); t.setAttribute("aria-label", suena ? "Pausar" : "Reproducir"); t.disabled = manual; t.classList.toggle("carga", R.estado === "cargando");
  $('[data-a="azar"]', s).setAttribute("aria-pressed", R.azar);
  const rp = $('[data-a="rep"]', s); rp.innerHTML = ic("rep") + (R.rep === 2 ? "<b>1</b>" : ""); rp.setAttribute("aria-pressed", R.rep > 0); rp.title = ["No repetir", "Repetir la lista", "Repetir el tema"][R.rep];
  $("#son-msg").textContent = R.estado === "espera" ? `Tocá play en el recuadro de Bandcamp.${R.dur && R.cola.length > 1 ? " Al terminar, la lista sigue sola." : ""}` : modo === "toque" && activo && R.estado === "pausa" ? "Cuenta en pausa. Si seguís escuchando, tocá Siguiente al terminar." : "";
  if (s.dataset.v === "af") $("#v-af").innerHTML = `<span class="tapa gr">${tapa(c.img, l.p)}</span><div><p>Este tema está en ${PLAT[l.p].n}.${R.cola.length > 1 ? " Cuando termine, volvé y tocá Siguiente." : ""}</p><a class="btn pri" href="${esc(web(l.u))}" target="_blank" rel="noopener" data-a="abrioAfuera">${ic("afuera")}Abrir en ${PLAT[l.p].n}</a>${R.prueba ? "" : `<a class="enlace" href="#/buscar/0/${E(c.a + " " + c.t)}/tema" data-a="cerrarGrande">Buscarlo en otra plataforma</a>`}</div>`;
  const otros = c.l.filter((x) => F.claveLink(x) !== F.claveLink(l));
  $(".ctl-m", s).innerHTML = R.prueba ? boton("probGuardar", "sumar", "Agregar a Biblioteca", "pri") : `<button type="button" class="ico" data-a="favActual" aria-pressed="${!!c.f}" aria-label="Favorita">${ic(c.f ? "estrellaL" : "estrella")}</button><button type="button" class="ico" data-a="listaActual" aria-label="Agregar a una lista">${ic("listas")}</button><button type="button" class="ico" data-a="detalleActual" aria-label="Opciones del tema">${ic("mas")}</button>${otros.map((x) => `<button type="button" class="chip p-${x.p}" data-a="usarLink" data-k="${esc(F.claveLink(x))}">Pasar a ${PLAT[x.p].n}</button>`).join("")}`;
  pintarTiempo();
  const f = R.cola.join() + "|" + R.i + "|" + D.v;
  if (f !== firmaCola && (V.grande || ANCHA.matches)) {
    firmaCola = f;
    const d = Math.max(0, R.i - 40), h = R.i + 160;
    $("#cola").innerHTML = R.prueba ? "" : `<div class="cola-c"><h2>En cola</h2><span>${temas(R.cola.length)}</span><button type="button" class="enlace" data-a="vaciar">Vaciar</button></div><ol class="filas" id="colaL" data-d="${d}">${R.cola.slice(d, h).map((id, j) => { const x = D.c.get(id); return x ? `<li class="fila${d + j === R.i ? " suena" : ""}" data-id="${id}" data-q="${d + j}"><button type="button" class="cuerpo" data-a="saltarA">${lomos(x)}<span class="txt"><span class="t">${esc(x.t)}</span><span class="s"><b>${esc(x.a)}</b></span></span><span class="dur">${x.dur ? hms(x.dur) : ""}</span></button><button type="button" class="ico" data-a="quitarCola" aria-label="Quitar de la cola">${ic("x")}</button><span class="asa">${ic("asa")}</span></li>` : ""; }).join("")}</ol>`;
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

/* ====================== Hojas (diálogos) ====================== */

const hoja = $("#hoja");
function abrirHoja(h, clase = "") { hoja.className = clase; hoja.innerHTML = h; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0; }
const cerrarHoja = () => { if (hoja.open) hoja.close(); };
hoja.addEventListener("click", (e) => { if (e.target === hoja) cerrarHoja(); });
hoja.addEventListener("close", () => { if (hoja.alCerrar) { const f = hoja.alCerrar; hoja.alCerrar = null; f(); } });
const cabH = (t) => `<div class="hc"><h2>${esc(t)}</h2><button type="button" class="ico" data-a="cerrarHoja" aria-label="Cerrar">${ic("x")}</button></div>`;
function confirmar(t, texto, ok) { return new Promise((r) => { let v = false; abrirHoja(`${cabH(t)}<p>${esc(texto)}</p><div class="bots">${boton("confirmarSi", "", ok, "peligro")}${boton("cerrarHoja", "", "Cancelar")}</div>`); confirmar.si = () => { v = true; cerrarHoja(); }; hoja.alCerrar = () => r(v); }); }
function pedir(t, etiqueta, valor = "", ok = "Guardar") { return new Promise((r) => { let v = null; abrirHoja(`${cabH(t)}<form data-s="pedir"><label>${esc(etiqueta)}<input name="v" value="${esc(valor)}" required maxlength="120" autocomplete="off"></label><div class="bots"><button class="btn pri">${esc(ok)}</button></div></form>`); const i = $("input", hoja); i.focus(); i.select(); pedir.va = (x) => { v = x.trim(); cerrarHoja(); }; hoja.alCerrar = () => r(v); }); }
async function elegirLista(ids) {
  const { fav, resto } = listasOrdenadas();
  abrirHoja(`${cabH("Agregar a una lista")}<ul class="opc"><li><button type="button" data-a="aListaNueva">${ic("sumar")}Nueva lista</button></li>${[...fav, ...resto].map((l) => `<li><button type="button" data-a="aLista" data-v="${l.id}">${ic(l.f ? "estrellaL" : "listas")}<span>${esc(l.n)}</span><small>${ids.length && ids.every((i) => l.s.includes(i)) ? "Ya está" : temas(l.s.length)}</small></button></li>`).join("")}</ul>`);
  elegirLista.ids = ids;
}
function ponerEnLista(idL, ids) { const n = sumarALista(idL, ids), l = D.l.get(idL); aviso(n ? `${n === 1 ? "Agregado" : `${n} temas agregados`} a «${l.n}».` : `Ya ${ids.length === 1 ? "estaba" : "estaban"} en «${l.n}».`, { n: "Ver", f: () => ir("#/lista/" + idL) }); }

function detalle(id) {
  const c = D.c.get(id), r = ruta(), u = elegir(c);
  if (!c) return;
  const op = (a, i, t, cl = "") => `<li><button type="button" class="${cl}" data-a="${a}">${ic(i)}<span>${esc(t)}</span></button></li>`;
  abrirHoja(`<div data-id="${id}"><div class="hc"><span class="tapa gr">${tapa(c.img, u.p)}</span><div><h2>${esc(c.t)}</h2><p>${c.a ? `<a href="#/artista/${E(c.a)}" data-a="irDeHoja">${esc(c.a)}</a>` : "Sin artista"}</p>${c.d && c.k !== "d" ? `<p><a href="#/disco/${E(c.a)}/${E(c.d)}" data-a="irDeHoja">${esc(c.d)}</a>${c.y ? " (" + esc(c.y) + ")" : ""}</p>` : ""}${c.g.length ? `<p class="nota">${esc(c.g.join(", "))}</p>` : ""}</div><button type="button" class="ico" data-a="cerrarHoja" aria-label="Cerrar">${ic("x")}</button></div>
    <ul class="links">${c.l.map((l) => { const k = esc(F.claveLink(l)), usa = l === u; return `<li data-k="${k}"><i class="p-${l.p}"></i><button type="button" class="ln" data-a="preferir" aria-pressed="${usa}"><b>${PLAT[l.p].n}</b><small>${l.x ? "No funcionó la última vez" : usa ? "Es el que suena" : "Tocá para que suene este"}</small></button><a class="ico" href="${esc(web(l.u))}" target="_blank" rel="noopener" aria-label="Abrir en ${PLAT[l.p].n}">${ic("afuera")}</a><button type="button" class="ico" data-a="copiarLink" aria-label="Copiar el link">${ic("copiar")}</button>${c.l.length > 1 ? `<button type="button" class="ico" data-a="quitarLink" aria-label="Quitar este link">${ic("x")}</button>` : ""}</li>`; }).join("")}</ul>
    <form class="entrada" data-s="otroLink"><input name="u" placeholder="Pegá otro link de este tema" aria-label="Otro link de este tema" autocomplete="off"><button class="btn">Sumar</button></form>
    <ul class="opc">${op("dTocar", "play", "Reproducir")}${op("dSigue", "sig", "Reproducir a continuación")}${op("dCola", "cola", "Agregar a la cola")}${op("dFav", c.f ? "estrellaL" : "estrella", c.f ? "Quitar de Favoritos" : "Agregar a Favoritos")}${op("dLista", "listas", "Agregar a una lista")}${op("dEditar", "editar", "Editar título, artista, disco y etiquetas")}
    <li><a href="#/buscar/0/${E(c.a + " " + c.t)}/tema" data-a="irDeHoja">${ic("lupa")}<span>Buscarlo en otras plataformas</span></a></li>${op("dElegir", "ok", "Seleccionar varios")}
    ${r.n === "lista" ? op("dSacar", "x", "Quitar de esta lista") : r.n === "recientes" ? op("dOlvidar", "x", "Quitar de Recientes") : ""}${op("dBorrar", "tacho", "Eliminar de la biblioteca", "peligro")}</ul></div>`, "alta");
}
function editar(id) {
  const c = D.c.get(id), campo = (n, t, v, x = "") => `<label>${t}<input name="${n}" value="${esc(v)}" autocomplete="off" ${x}></label>`;
  abrirHoja(`${cabH("Editar")}<form data-s="editar" data-id="${id}">${campo("t", "Título", c.t, "required")}${campo("a", "Artista", c.a, 'list="arts2"')}<datalist id="arts2">${[...indices().art.values()].map((g) => `<option value="${esc(g.n)}">`).join("")}</datalist>${campo("d", "Disco", c.d)}<div class="dos">${campo("n", "Número de tema", c.n || "", 'inputmode="numeric" pattern="[0-9]*"')}${campo("y", "Año", c.y, 'inputmode="numeric" pattern="[0-9]{4}"')}</div>${campo("g", "Etiquetas, separadas por coma", c.g.join(", "), 'list="etis"')}${listaEtis()}<div class="bots"><button class="btn pri">Guardar</button>${boton("cerrarHoja", "", "Cancelar")}</div></form>`);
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
const elegidas = () => V.lista.ids.filter((id) => V.sel && V.sel.has(id));
const marcarFav = (ids, si) => { const t = Date.now(); guardar(ids.map((id, i) => ({ ...D.c.get(id), f: si ? t - i : 0 }))); };
const alternarSel = (id) => { if (V.sel.has(id)) V.sel.delete(id); else V.sel.add(id); const f = $(`#filas [data-id="${id}"]`); if (f) f.outerHTML = fila(id, +f.dataset.i, V.lista.o); pintarAcc(); };
const terminarSel = () => { V.sel = null; pintar(); };
const candDe = (b) => pagDe(BU.p).items[+b.closest("[data-i]").dataset.i];
const textoLista = (l) => `${l.n}\n\n` + l.s.map((id) => D.c.get(id)).filter(Boolean).map((c, i) => `${i + 1}. ${c.a ? c.a + " - " : ""}${c.t}\n${elegir(c).u}`).join("\n");
function guardarCands(xs) {
  const r = sumar(xs.map((x) => ({ ...x, a: x.a || deQuien() })));
  BU.sel.clear(); completarNuevas(r.ids); contarAgregado(r); pintarPanel(); pintarAcc();
  return r;
}
const contarAgregado = (r, enL = "") => aviso([r.nuevas && `${temas(r.nuevas)} ${r.nuevas === 1 ? "agregado" : "agregados"}`, r.sumadas && `${r.sumadas === 1 ? "un link sumado a un tema que ya tenías" : `${r.sumadas} links sumados a temas que ya tenías`}`, r.repetidas && `${r.repetidas === 1 ? "uno ya estaba" : `${r.repetidas} ya estaban`}`].filter(Boolean).join(", ").replace(/^./, (x) => x.toUpperCase()) + (enL ? `, en «${enL}»` : "") + ".", { n: "Ver", f: () => { const c = D.c.get(r.ids[0]); ir(c && c.a ? "#/artista/" + E(c.a) : "#/"); } });
async function completarNuevas(ids) {   // disco, portada y duración desde el catálogo de consulta, sin frenar nada
  const faltan = ids.map((id) => D.c.get(id)).filter((c) => c && c.k === "c" && c.a && !c.d), listos = [];
  for (let i = 0; i < faltan.length; i += 3) await Promise.all(faltan.slice(i, i + 3).map(async (c) => { const m = await F.completar(c).catch(() => null), x = D.c.get(c.id); if (m && x && !x.d) listos.push({ ...x, d: m.d, y: x.y || m.y, n: x.n || m.n, dur: x.dur || m.dur, img: x.l[0].p === "yt" || !x.img ? m.img || x.img : x.img }); }));
  if (listos.length) guardar(listos);
}

const A = {
  avisoAccion: () => { $("#aviso").classList.remove("ver"); if (aviso.f) aviso.f(); },
  sub: (b) => { V.sub = b.dataset.v; V.hasta = TANDA; pintar(); },
  plat: (b) => { const p = b.dataset.v; if (V.plat.has(p)) V.plat.delete(p); else V.plat.add(p); V.hasta = TANDA; pintar(); },
  buscarFuera: () => { AG.items = []; agCambio(V.q); },
  tocar: (b) => { const id = idDe(b); if (V.sel) return alternarSel(id); P.tocar(V.lista.ids, +b.closest("[data-i]").dataset.i, V.lista.origen); },
  todo: () => P.tocar(V.lista.ids, 0, V.lista.origen, false), aleatorio: () => P.tocar(V.lista.ids, 0, V.lista.origen, true),
  detalle: (b) => detalle(idDe(b)), grupoLista: () => elegirLista(V.lista.ids.slice()),

  // reproductor
  agrandar: () => { if (ANCHA.matches) return; if (V.grande) return; V.grande = true; history.pushState({ son: 1 }, ""); firmaCola = ""; pintarSon(); },
  achicar: () => (history.state && history.state.son ? history.back() : (V.grande = false, pintarSon())), cerrarGrande: () => { V.grande = false; pintarSon(); },
  alternar: () => P.alternar(), siguiente: () => P.siguiente(), anterior: () => P.anterior(), azar: () => P.ponerAzar(!R.azar), rep: () => P.ponerRep((R.rep + 1) % 3),
  saltarA: (b) => P.saltarA(+b.closest("[data-q]").dataset.q), quitarCola: (b) => P.quitarDeCola(+b.closest("[data-q]").dataset.q), vaciar: () => { V.grande = false; P.vaciar(); },
  favActual: () => { const c = actual(); marcarFav([c.id], !c.f); }, listaActual: () => elegirLista([actual().id]), detalleActual: () => detalle(actual().id),
  usarLink: (b) => P.usarLink(actual().l.find((l) => F.claveLink(l) === b.dataset.k)), abrioAfuera: () => P.reciente(),
  probGuardar: () => { const x = R.prueba, r = sumar([{ ...x, l: x.l[0] }]); completarNuevas(r.ids); contarAgregado(r); P.vaciar(); },

  // hojas y detalle de un tema
  cerrarHoja, confirmarSi: () => confirmar.si(), irDeHoja: () => { cerrarHoja(); V.grande = false; },
  dTocar: (b) => { const id = idDe(b), i = V.lista.ids.indexOf(id); cerrarHoja(); if (i >= 0) P.tocar(V.lista.ids, i, V.lista.origen); else P.tocar([id]); },
  dSigue: (b) => { P.aLaCola([idDe(b)], true); cerrarHoja(); aviso("Suena a continuación."); }, dCola: (b) => { P.aLaCola([idDe(b)]); cerrarHoja(); aviso("Agregado a la cola."); },
  dFav: (b) => { const c = D.c.get(idDe(b)); marcarFav([c.id], !c.f); cerrarHoja(); }, dLista: (b) => elegirLista([idDe(b)]), dEditar: (b) => editar(idDe(b)),
  dElegir: (b) => { const id = idDe(b); cerrarHoja(); if (V.lista.ids.includes(id) && $("#filas")) { V.sel = new Set([id]); pintar(); } },
  dSacar: (b) => { const id = idDe(b), l = D.l.get(ruta().a[0]); guardarLista({ ...l, s: l.s.filter((x) => x !== id) }); cerrarHoja(); aviso("Quitado de la lista.", { n: "Deshacer", f: () => guardarLista(l) }); },
  dOlvidar: (b) => { P.quitarReciente(idDe(b)); cerrarHoja(); pintar(); }, dBorrar: (b) => eliminar([idDe(b)]),
  preferir: (b) => { const c = D.c.get(idDe(b)), k = b.closest("[data-k]").dataset.k; guardar({ ...c, pref: k, l: c.l.map((l) => (F.claveLink(l) === k ? { ...l, x: undefined } : l)) }); detalle(c.id); },
  copiarLink: (b) => { const c = D.c.get(idDe(b)), k = b.closest("[data-k]").dataset.k; copiar(c.l.find((l) => F.claveLink(l) === k).u, "Link copiado."); },
  quitarLink: (b) => { const c = D.c.get(idDe(b)), k = b.closest("[data-k]").dataset.k; guardar({ ...c, pref: c.pref === k ? "" : c.pref, l: c.l.filter((l) => F.claveLink(l) !== k) }); detalle(c.id); aviso("Link quitado.", { n: "Deshacer", f: () => { guardar(c); cerrarHoja(); } }); },
  aLista: (b) => { const ids = elegirLista.ids; cerrarHoja(); ponerEnLista(b.dataset.v, typeof ids === "function" ? ids() : ids); }, aListaNueva: async () => { const ids = elegirLista.ids, n = await pedir("Nueva lista", "Nombre", "", "Crear"); if (n) { const x = typeof ids === "function" ? ids() : ids, id = crearLista(n, [...new Set(x)]); aviso(`«${n}» creada con ${temas(x.length)}.`, { n: "Ver", f: () => ir("#/lista/" + id) }); } },

  // selección
  selFin: terminarSel, selTodo: () => { V.sel = new Set(V.sel.size === V.lista.ids.length ? [] : V.lista.ids); pintar(); }, selTocar: () => { const x = elegidas(); terminarSel(); P.tocar(x, 0, ""); }, selCola: () => { const x = elegidas(); terminarSel(); P.aLaCola(x); aviso(`${temas(x.length)} a la cola.`); },
  selLista: () => { const x = elegidas(); terminarSel(); elegirLista(x); }, selFav: () => { const x = elegidas(); terminarSel(); marcarFav(x, true); aviso("Agregados a Favoritos."); },
  selEti: async () => { const x = elegidas(), t = await pedir("Etiquetar", `Etiquetas para ${temas(x.length)}, separadas por coma`); if (t) { const g = separar(t); terminarSel(); guardar(x.map((id) => { const c = D.c.get(id); return { ...c, g: separar([...c.g, ...g].join(",")) }; })); aviso("Etiquetas guardadas."); } },
  selSacar: () => { const x = new Set(elegidas()), l = D.l.get(ruta().a[0]); terminarSel(); guardarLista({ ...l, s: l.s.filter((i) => !x.has(i)) }); aviso("Quitados de la lista.", { n: "Deshacer", f: () => guardarLista(l) }); }, selOlvidar: () => { const x = elegidas(); V.sel = null; P.quitarReciente(x); pintar(); }, selBorrar: () => eliminar(elegidas()),

  // listas
  nuevaLista: async () => { const n = await pedir("Nueva lista", "Nombre", "", "Crear"); if (n) ir("#/lista/" + crearLista(n)); },
  favLista: (b) => { const l = listaDe(b); guardarLista({ ...l, f: l.f ? 0 : Date.now(), quieta: true }); },
  menuLista: (b) => { const l = listaDe(b), op = (a, i, t, c = "") => `<li><button type="button" class="${c}" data-a="${a}">${ic(i)}<span>${t}</span></button></li>`; abrirHoja(`<div data-l="${l.id}">${cabH(l.n)}<ul class="opc">${op("lTocar", "play", "Reproducir")}${op("lCola", "cola", "Agregar a la cola")}${op("lNombre", "editar", "Cambiar el nombre")}${op("lDuplicar", "sumar", "Duplicar")}${op("lCopiar", "copiar", "Copiar como texto con los links")}${op("lBorrar", "tacho", "Eliminar la lista", "peligro")}</ul></div>`); },
  lTocar: (b) => { const l = listaDe(b); cerrarHoja(); P.tocar(l.s, 0, "lista:" + l.id); }, lCola: (b) => { const l = listaDe(b); cerrarHoja(); P.aLaCola(l.s); aviso(`${temas(l.s.length)} a la cola.`); },
  lNombre: async (b) => { const l = listaDe(b), n = await pedir("Cambiar el nombre", "Nombre", l.n); if (n) guardarLista({ ...D.l.get(l.id), n }); }, lDuplicar: (b) => { const l = listaDe(b); cerrarHoja(); crearLista(l.n + " (copia)", l.s.slice()); aviso("Lista duplicada."); },
  lCopiar: (b) => { const l = listaDe(b); copiar(textoLista(l), "Lista copiada, con un link por tema."); cerrarHoja(); }, lBorrar: async (b) => { const l = listaDe(b); if (await confirmar("Eliminar la lista", `«${l.n}» se elimina. Sus temas siguen en la biblioteca.`, "Eliminar")) { borrarLista(l.id); if (ruta().n === "lista") ir("#/listas"); aviso("Lista eliminada.", { n: "Deshacer", f: () => guardarLista(l) }); } },

  // agregar
  pegar: async () => { try { const t = await navigator.clipboard.readText(); if (t.trim()) { const x = $("#ag"); x.value = F.extraerLinks(t).length && F.extraerLinks(AG.texto).length ? AG.texto.trim() + "\n" + t : t; crecer(x); agCambio(x.value); } else aviso("No hay nada copiado."); } catch { $("#ag").focus(); aviso("El navegador no deja leer lo copiado: pegalo en el recuadro."); } },
  agQuitar: (b) => { const id = b.closest("[data-r]").dataset.r; AG.items = AG.items.filter((x) => x.id !== id); if (!AG.items.length) { AG.texto = ""; $("#ag").value = ""; } pintarAg(); },
  agQuien: (b) => { const x = AG.items.find((y) => y.id === b.closest("[data-r]").dataset.r); x.a = b.dataset.v; x.toc.a = 1; b.blur(); pintarRev(x); ubicarEnDisco(x); },
  agTraer: async (b) => { const x = AG.items.find((y) => y.id === b.closest("[data-r]").dataset.r); b.disabled = true; b.textContent = "Trayendo los temas…"; try { const l = await temasDe(x.l, ""); if (!l.length) throw new Error("No informó temas."); const i = AG.items.indexOf(x); AG.items.splice(i, 1, ...l.map((y) => ({ id: "r" + ++AG.n, l0: { ...y.l }, est: "ok", toc: {}, va: 1, ...y, d: y.d || (x.l.p === "yt" ? "" : x.t) }))); pintarAg(); } catch (e) { x.aviso = "No pude traer los temas: " + e.message; pintarAg(); } },
  agPagina: async (b) => { const x = AG.items.find((y) => y.id === b.closest("[data-r]").dataset.r); b.disabled = true; const d = await F.datosDeLink({ ...x.l }).catch(() => null); const n = (d && !d.aviso && (d.a || d.t)) || decodeURIComponent(x.l.u.replace(/\/$/, "").split(/[/.]+/).filter((y) => !/^(https?:|www|com|bandcamp|channel|artist)$/.test(y)).pop() || "Artista"); Object.assign(BU, { k: ["0", n, ""].join("|"), dz: 0, n, modo: "", img: "", info: { links: [x.l], candidatos: [], buscando: false }, p: PANELES.includes(x.l.p) ? x.l.p : "yt", tocoP: true, sel: new Map(), pag: {}, q: n }); ir(`#/buscar/0/${E(n)}`); },
  agGuardar: async () => {
    const xs = AG.items.filter((x) => x.est === "ok" && x.l.k !== "a" && x.t.trim()).map((x) => ({ ...x, t: x.t.trim(), a: x.a.trim() })), idL = AG.lista;
    if (!xs.length) return;
    const r = sumar(xs, { etiquetas: separar(AG.eti) });
    if (idL && D.l.has(idL)) sumarALista(idL, r.ids);
    Object.assign(AG, { texto: "", items: [], eti: "" }); $("#ag").value = ""; crecer($("#ag")); pintarAg(); contarAgregado(r, idL && (D.l.get(idL) || {}).n); completarNuevas(r.ids);
  },

  // buscar
  panel: (b) => { BU.p = b.dataset.v; BU.tocoP = true; cortarLecturas(); const l = $("#lec"); if (l) l.replaceChildren(); document.querySelectorAll('.subs [data-a="panel"]').forEach((x) => x.setAttribute("aria-selected", x === b)); pintarPanel(); cargarPanel(); },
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
  candBib: () => guardarCands([...BU.sel.values()]), candLista: () => { const xs = [...BU.sel.values()]; elegirLista([]); elegirLista.ids = () => guardarCands(xs).ids; }, candNada: () => { BU.sel.clear(); pintarPanel(); pintarAcc(); },
  otroArtista: () => abrirHoja(`${cabH("¿Cuál es?")}<ul class="opc">${BU.info.candidatos.map((c) => `<li><button type="button" data-a="esteArtista" data-v="${c.mbid}"><span>${esc(c.n)}</span><small>${esc([c.pais, c.nota].filter(Boolean).join(", ") || "Sin más datos")}</small></button></li>`).join("")}</ul>`),
  esteArtista: (b) => { cerrarHoja(); BU.pag = {}; BU.tocoP = false; BU.info = { ...BU.info, links: [], mb: null, buscando: true }; pintar(); ubicar(b.dataset.v); },

  // ajustes
  google: async () => { try { await entrarConGoogle(); } catch (e) { const m = errorCuenta(e); if (m) aviso(m); } }, mail: () => hojaMail(), mailModo: (b) => hojaMail(!!b.dataset.v),
  mailOlvide: async () => { const m = $('[name="m"]', hoja).value.trim(); if (!m) { $("#mail-e").textContent = "Escribí tu mail y volvé a tocar «Olvidé mi contraseña»."; return; } try { await olvide(m); cerrarHoja(); aviso("Te mandamos un mail para elegir otra contraseña."); } catch (e) { $("#mail-e").textContent = errorCuenta(e); } },
  reconectar: () => reconectar(), salir: async () => { if (await confirmar("Salir de la cuenta", "La biblioteca queda guardada en tu cuenta y deja de verse en este dispositivo.", "Salir")) { P.vaciar(); await salir().catch(() => aviso("No se pudo salir. Probá de nuevo.")); } },
  subirP: (b) => { const o = AJ.orden.slice(), i = o.indexOf(b.dataset.v); [o[i - 1], o[i]] = [o[i], o[i - 1]]; ajustar({ orden: o }); },
  exportar: () => { const f = new Date(), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(respaldo())], { type: "application/json" })); a.download = `Fonoteca_${f.getFullYear()}${String(f.getMonth() + 1).padStart(2, "0")}${String(f.getDate()).padStart(2, "0")}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); aviso(`Respaldo con ${temas(D.c.size)}.`); },
  importar: () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { try { const x = JSON.parse(await i.files[0].text()); if (x.app !== "fonoteca") throw 0; const r = mezclar(x); aviso(`Respaldo sumado: ${temas(r.canciones)} y ${r.listas} ${r.listas === 1 ? "lista" : "listas"}.`); } catch { aviso("Ese archivo no es un respaldo de Fonoteca."); } }; i.click(); },
  instalar: async () => { if (V.instalar) { V.instalar.prompt(); V.instalar = null; } else abrirHoja(`${cabH("Instalar Fonoteca")}<p>En Chrome o Edge, abrí el menú ⋮ del navegador y elegí «Instalar app» o «Agregar a la pantalla principal».</p><p>En iPhone, con Safari: Compartir y «Agregar a inicio».</p>`); },
};
async function eliminar(ids) {
  const xs = ids.map((id) => D.c.get(id)), en = [...D.l.values()].filter((l) => l.s.some((i) => ids.includes(i)));
  if (!(await confirmar(ids.length === 1 ? "Eliminar el tema" : `Eliminar ${temas(ids.length)}`, `${ids.length === 1 ? `«${xs[0].t}» se elimina` : "Se eliminan"} de tu biblioteca${en.length ? " y de " + (en.length === 1 ? `la lista «${en[0].n}»` : `${en.length} listas`) : ""}. En la plataforma no cambia nada.`, "Eliminar"))) return;
  V.sel = null; borrar(ids); aviso(ids.length === 1 ? "Tema eliminado." : `${temas(ids.length)} eliminados.`, { n: "Deshacer", f: () => { guardar(xs); guardarLista(en); } });
}

const ENVIAR = {
  pedir: (f) => pedir.va(f.v.value),
  editar: (f) => { const c = D.c.get(f.dataset.id); guardar({ ...c, t: f.t.value.trim() || c.t, a: f.a.value.trim(), d: f.d.value.trim(), n: +f.n.value || 0, y: f.y.value.trim(), g: separar(f.g.value) }); cerrarHoja(); aviso("Cambios guardados."); },
  otroLink: async (f) => {
    const id = idDe(f), l = F.extraerLinks(f.u.value)[0];
    if (!l || l.k === "a") return aviso("Pegá el link de un tema o de un disco.");
    const ya = tieneLink(l);
    if (ya) return aviso(ya === id ? "Ese link ya está." : `Ese link ya es de «${D.c.get(ya).t}».`);
    f.querySelector("button").disabled = true;
    try { const d = await F.datosDeLink(l, D.c.get(id).a), c = D.c.get(id), n = { p: d.l.p, k: d.l.k, u: d.l.u }; if (d.l.id) n.id = d.l.id; if (d.l.fuera) n.fuera = 1; guardar({ ...c, l: [...c.l, n], dur: c.dur || d.dur, img: c.img || d.img }); aviso(`Link de ${PLAT[n.p].n} sumado.`); } catch (e) { aviso(e.message); }
    if (hoja.open) detalle(id);
  },
  buscarYT: (f) => { BU.q = f.q.value.trim() || BU.n; cargarPanel("texto"); },
  pegarAca: async (f) => {
    const ls = F.extraerLinks(f.t.value), g = pagDe(BU.p), k = BU.k, b = f.querySelector("button");
    if (!ls.length) return aviso("No reconocí ningún link.");
    const pag = ls.find((l) => l.k === "a" && PANELES.includes(l.p));
    if (pag) { BU.info.links = [pag, ...BU.info.links.filter((l) => l.p !== pag.p)]; BU.pag[pag.p] = undefined; BU.p = pag.p; BU.tocoP = true; return pintar(); }
    b.disabled = true; b.textContent = "Leyendo…";
    const r = await Promise.all(ls.map((l) => F.datosDeLink(l, deQuien()).then((x) => ({ ...x, pegado: 1 }), (e) => ({ error: e.message }))));
    if (BU.k !== k) return;
    const bien = r.filter((x) => !x.error && x.l.k !== "a"), mal = r.filter((x) => x.error);
    bien.forEach((x) => { if (!g.items.some((y) => F.mismoLink(x.l, y.l))) g.items.unshift(x); if (!tieneLink(x.l)) BU.sel.set(F.claveLink(x.l), x); });
    if (mal.length) aviso(mal[0].error);
    pintarPanel(); pintarAcc();
  },
  ayudante: async (f) => {
    const u = f.u.value.trim(), m = $("#ayu-msg");
    if (!u) { F.ponerAyudante(""); ajustar({ ayudante: "" }); return; }
    if (!F.ponerAyudante(u)) { m.textContent = "La dirección tiene que empezar con https://script.google.com/macros/s/ y terminar en /exec."; return; }
    m.textContent = "Probando…";
    try { const d = await F.ayudante(""); document.activeElement.blur(); ajustar({ ayudante: u }); BU.k = ""; aviso(d.yt ? "El ayudante funciona." : "Responde, pero le falta el servicio YouTube Data API v3."); } catch (e) { m.textContent = e.message; F.ponerAyudante(AJ.ayudante); }
  },
  mail: async (f) => { const b = f.querySelector("button"); b.disabled = true; try { await entrarConMail(f.m.value.trim(), f.p.value, !!f.dataset.n); cerrarHoja(); } catch (e) { $("#mail-e").textContent = errorCuenta(e); } b.disabled = false; },
};
const CAMBIOS = {
  ordenCanciones: (v) => { ajustar({ ordenCanciones: v }); }, ordenListas: (v) => ajustar({ ordenListas: v }), saltear: (v, x) => ajustar({ saltear: x.checked }), tema: (v) => { ajustar({ tema: v }); aplicarTema(); },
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
document.addEventListener("submit", (e) => { const f = e.target; if (ENVIAR[f.dataset.s]) { e.preventDefault(); ENVIAR[f.dataset.s](f); } });
document.addEventListener("change", (e) => { const x = e.target, f = CAMBIOS[x.dataset && x.dataset.c]; if (f) f(x.value, x); if (x.id === "pos") { moviendo = false; P.irA(+x.value); } });
document.addEventListener("input", (e) => {
  const x = e.target;
  if (x.id === "bq") { V.q = x.value; V.hasta = TANDA; $("#bres").innerHTML = bibResultado(); verMas.disconnect(); if ($("#mas")) verMas.observe($("#mas")); marcarSuena(); }
  else if (x.id === "ag") { crecer(x); agCambio(x.value); }
  else if (x.id === "agEti") AG.eti = x.value;
  else if (x.id === "pos") { moviendo = true; pintarTiempo(); }
  else if (x.dataset.f && x.closest("[data-r]")) { const i = AG.items.find((y) => y.id === x.closest("[data-r]").dataset.r); i[x.dataset.f] = x.value; i.toc[x.dataset.f] = 1; }
});

// Mantener apretado: opciones del tema (en una lista de temas, la cola o el reproductor de abajo)
let tLargo = 0, x0 = 0, y0 = 0;
const abrirDe = (el) => { const f = el.closest(".fila[data-id]"), l = el.closest(".fila[data-l]"); if (el.closest(".cand")) return false; if (f) detalle(f.dataset.id); else if (l) A.menuLista(l); else if (el.closest(".ct") && !R.prueba && actual()) detalle(actual().id); else return false; return true; };
document.addEventListener("pointerdown", (e) => { larga = false; clearTimeout(tLargo); if (e.button || V.sel || !e.target.closest(".cuerpo, .ct")) return; x0 = e.clientX; y0 = e.clientY; const el = e.target; if (e.pointerType !== "mouse") tLargo = setTimeout(() => { if (abrirDe(el)) { larga = true; if (navigator.vibrate) navigator.vibrate(12); } }, 480); });
document.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 9) clearTimeout(tLargo); });
["pointerup", "pointercancel"].forEach((n) => document.addEventListener(n, () => { clearTimeout(tLargo); if (larga) setTimeout(() => { larga = false; }, 350); }));
document.addEventListener("contextmenu", (e) => { const en = e.target.closest(".cuerpo, .ct"); if (en && (larga || abrirDe(en))) e.preventDefault(); });

// Arrastrar con ≡
document.addEventListener("pointerdown", (e) => {
  const asa = e.target.closest(".asa"), li = asa && asa.closest("li"), ol = li && li.parentNode;
  if (!li || e.button) return;
  e.preventDefault(); asa.setPointerCapture(e.pointerId); li.classList.add("lleva");
  const caja = ol.closest("#vista, #cola, #son") || document.scrollingElement; let y = e.clientY, vivo = true;
  const mitad = (x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
  const mover = () => {   // se mueven las vecinas: si se moviera la fila arrastrada, el navegador soltaría el puntero
    let v;
    while ((v = li.previousElementSibling) && y < mitad(v)) li.after(v);
    while ((v = li.nextElementSibling) && y > mitad(v)) li.before(v);
  };
  const paso = () => { if (!vivo) return; const r = caja.getBoundingClientRect(), v = y < r.top + 60 ? -9 : y > r.bottom - 60 ? 9 : 0; if (v) { caja.scrollTop += v; mover(); } requestAnimationFrame(paso); };
  const alMover = (ev) => { y = ev.clientY; mover(); };
  const fin = () => { vivo = false; asa.removeEventListener("pointermove", alMover); li.classList.remove("lleva"); soltar(ol); };
  asa.addEventListener("pointermove", alMover); asa.addEventListener("pointerup", fin, { once: true }); asa.addEventListener("pointercancel", fin, { once: true }); paso();
});
function soltar(ol) {
  if (ol.id === "colaL") { const d = +ol.dataset.d, m = [...ol.children].map((x) => x.dataset.id); firmaCola = ""; return P.ordenarCola([...R.cola.slice(0, d), ...m, ...R.cola.slice(d + m.length)]); }
  if (ol.dataset.orden) {
    const ls = [...ol.children].map((x) => D.l.get(x.dataset.l));
    if (ol.dataset.orden === "fav") { const fs = ls.map((l) => l.f).sort((a, b) => b - a); return guardarLista(ls.map((l, i) => ({ ...l, f: fs[i] - i, quieta: true }))); }
    if (AJ.ordenListas !== "manual") { ajustar({ ordenListas: "manual" }); aviso("El orden de las listas pasó a Manual."); }
    return guardarLista(ls.map((l, i) => ({ ...l, o: i + 1, quieta: true })));
  }
  const ids = [...ol.querySelectorAll(".fila")].map((x) => x.dataset.id), resto = V.lista.ids.slice(ids.length), r = ruta();
  if (r.n === "lista") { const l = D.l.get(r.a[0]), v = [...ids, ...resto]; guardarLista({ ...l, s: [...v, ...l.s.filter((i) => !v.includes(i))] }); }
  if (r.n === "favoritos") { const t = Date.now(); guardar([...ids, ...resto].map((id, i) => ({ ...D.c.get(id), f: t - i }))); }
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || hoja.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === " " && !/BUTTON|A/.test(e.target.tagName)) { e.preventDefault(); P.alternar(); }
  if (e.key === "/" && $("#bq")) { e.preventDefault(); $("#bq").focus(); }
  if (e.key === "Escape" && V.sel) terminarSel();
});
$("#vista").addEventListener("scroll", () => posicion.set(location.hash, $("#vista").scrollTop), { passive: true });
window.addEventListener("hashchange", () => { cerrarHoja(); $("#aviso").classList.remove("ver"); pintar(); pintarSon(); });
window.addEventListener("popstate", () => { const g = !!(history.state && history.state.son); if (g !== V.grande) { V.grande = g; firmaCola = ""; pintarSon(); } });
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
iniciar().then(P.retomar).then(() => { pintar(); if (compartido) pintarAg(); });
// Si ya estaba abierta, lo compartido llega sin recargar (así no se corta lo que suena)
if ("launchQueue" in window) window.launchQueue.setConsumer((x) => { if (x.targetURL && recibir(x.targetURL)) { ir("#/agregar"); setTimeout(() => { pintar(); agCambio(AG.texto); }, 60); } });
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js?v=" + E(APP_VERSION)).catch((e) => console.warn("Service worker:", e)));
window.FNT = { D, R, AJ, F, P };   // para las pruebas
