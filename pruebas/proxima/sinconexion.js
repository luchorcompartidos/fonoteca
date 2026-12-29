// Fonoteca — sin conexión: archivos de audio propios, guardados en este dispositivo.
// No se baja nada de las plataformas: la persona elige un archivo que ya tiene (comprado o bajado de Bandcamp, una descarga
// que el autor habilitó en SoundCloud, una grabación suya) y queda unido a su tema. No va a la nube ni al respaldo.

import { kv, audios } from "./bd.js";
import { norm } from "./fuentes.js";

const G = new Map();   // id del tema → { nombre, tam, tipo, dur, f cuándo, usar (false = se eligió otro link), borrar }
export const guardados = G;
export const tiene = (id) => G.has(id) && !G.get(id).borrar;
export const usa = (id) => tiene(id) && (G.get(id).usar !== false || navigator.onLine === false);
export const leerAudio = (id) => audios.leer(id);
export const total = (cuales = () => true) => [...G].filter(([id, x]) => !x.borrar && cuales(id)).map((x) => x[1]).reduce((s, x) => ({ n: s.n + 1, tam: s.tam + x.tam }), { n: 0, tam: 0 });

const anotar = () => kv.poner("audios", Object.fromEntries(G)).catch(() => {});

export async function iniciarAudios() {
  const x = (await kv.leer("audios").catch(() => null)) || {};
  for (const id in x) G.set(id, x[id]);
  const fuera = [...G].filter(([, y]) => y.borrar).map(([id]) => id);   // los de temas eliminados que ya no se pueden deshacer
  if (fuera.length) await quitarAudios(fuera);
}

// Comprueba que el navegador pueda reproducirlo y devuelve su duración
function probar(blob) {
  return new Promise((ok, no) => {
    const a = new Audio(), u = URL.createObjectURL(blob);
    const fin = (f, v) => { clearTimeout(t); a.removeAttribute("src"); URL.revokeObjectURL(u); f(v); };
    const mal = () => fin(no, new Error("Este navegador no puede reproducir ese archivo. Probá con MP3, M4A, OGG, WAV o FLAC."));
    const t = setTimeout(mal, 12000);
    a.preload = "metadata"; a.onerror = mal;
    a.onloadedmetadata = () => fin(ok, Number.isFinite(a.duration) ? Math.round(a.duration) : 0);
    a.src = u;
  });
}

export async function guardarAudio(id, archivo) {
  const blob = new Blob([await archivo.arrayBuffer()], { type: archivo.type || "audio/mpeg" });
  const dur = await probar(blob);
  try { await audios.poner(id, blob); }
  catch (e) { throw new Error(/quota/i.test((e && e.name) || "") ? "No queda lugar en este dispositivo para guardar el archivo." : "No se pudo guardar el archivo en este dispositivo."); }
  G.set(id, { nombre: archivo.name, tam: blob.size, tipo: blob.type, dur, f: Date.now() });
  await anotar();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // que el navegador no lo borre para hacer lugar
  return dur;
}
export async function quitarAudios(ids) {
  for (const id of ids) { G.delete(id); await audios.borrar(id).catch(() => {}); }
  await anotar();
}
// Al eliminar un tema, su archivo se marca y se borra al volver a abrir la app: así «Deshacer» lo recupera
export function marcarBorrado(ids, si) { ids.forEach((id) => { if (G.has(id)) G.get(id).borrar = si; }); anotar(); }
export function preferirArchivo(id, si) { if (G.has(id)) { G.get(id).usar = si; anotar(); } }

// ¿De qué tema es un archivo? Por el nombre: en «Artista - Disco - 03 Título.mp3» el título va al final
export function emparejar(nombre, temas) {
  const n = norm(nombre.replace(/\.\w{2,4}$/, ""));
  const bien = temas.filter((c) => norm(c.t) && (" " + n + " ").includes(" " + norm(c.t) + " "));
  const peso = (c) => (n.endsWith(norm(c.t)) ? 1000 : 0) + norm(c.t).length;
  return bien.sort((a, b) => peso(b) - peso(a))[0] || null;
}
