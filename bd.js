// Fonoteca — base local (IndexedDB): «kv» guarda la biblioteca y la cola; «cache», las consultas a las fuentes.

const abrir = new Promise((ok, no) => {
  const r = indexedDB.open("fonoteca", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("cache"); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
abrir.catch(() => {});
const op = (almacen, modo, f) => abrir.then((bd) => new Promise((ok, no) => {
  const tx = bd.transaction(almacen, modo), p = f(tx.objectStore(almacen));
  tx.oncomplete = () => ok(p.result);
  tx.onerror = tx.onabort = () => no(tx.error);
}));
export const kv = {
  leer: (k, a = "kv") => op(a, "readonly", (s) => s.get(k)),
  poner: (k, v, a = "kv") => op(a, "readwrite", (s) => s.put(v, k)),
  borrar: (k, a = "kv") => op(a, "readwrite", (s) => s.delete(k)),
};

