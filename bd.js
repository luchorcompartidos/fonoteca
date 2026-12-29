// Fonoteca — bases locales (IndexedDB). «kv» guarda la biblioteca y la cola; «cache», las consultas a las fuentes.
// Los archivos de audio van en una base aparte: sumarlos no obliga a cerrar las ventanas que ya tenían abierta la primera.

function base(nombre, almacenes) {
  let abierta = null;
  const abrir = () => abierta || (abierta = new Promise((ok, no) => {
    const r = indexedDB.open(nombre, 1);
    r.onupgradeneeded = () => almacenes.forEach((a) => r.result.createObjectStore(a));
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); abierta = null; }; ok(r.result); };
    r.onerror = () => { abierta = null; no(r.error); };
  }));
  const op = (almacen, modo, f) => abrir().then((bd) => new Promise((ok, no) => {
    const tx = bd.transaction(almacen, modo), p = f(tx.objectStore(almacen));
    tx.oncomplete = () => ok(p.result);
    tx.onerror = tx.onabort = () => no(tx.error || p.error);
  }));
  return {
    leer: (k, a = almacenes[0]) => op(a, "readonly", (s) => s.get(k)),
    poner: (k, v, a = almacenes[0]) => op(a, "readwrite", (s) => s.put(v, k)),
    borrar: (k, a = almacenes[0]) => op(a, "readwrite", (s) => s.delete(k)),
  };
}
export const kv = base("fonoteca", ["kv", "cache"]);
export const audios = base("fonoteca_audio", ["audio"]);
