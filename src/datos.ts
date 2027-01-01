/** IndexedDB con lo justo: dos almacenes y escrituras que se hacen enteras o no se hacen. */

const NOMBRE = 'mi-entreno';
export type Almacen = 'registros' | 'ajustes';
export type Cambio =
  | { en: 'registros'; pon: { id: string } }
  | { en: 'registros'; quita: string }
  | { en: 'registros'; vacia: true }
  | { en: 'ajustes'; clave: string; valor: unknown };

let abierta: Promise<IDBDatabase> | null = null;

const abrir = () =>
  (abierta ??= new Promise<IDBDatabase>((ok, mal) => {
    const p = indexedDB.open(NOMBRE, 1);
    p.onupgradeneeded = () => {
      p.result.createObjectStore('registros', { keyPath: 'id' });
      p.result.createObjectStore('ajustes');
    };
    p.onsuccess = () => {
      const db = p.result;
      // iOS puede cerrar la conexión en segundo plano: se reabre en la siguiente operación.
      db.onclose = () => { abierta = null; };
      db.onversionchange = () => { db.close(); abierta = null; };
      ok(db);
    };
    p.onerror = () => { abierta = null; mal(p.error); };
  }));

const transaccion = async (modo: IDBTransactionMode): Promise<IDBTransaction> => {
  try {
    return (await abrir()).transaction(['registros', 'ajustes'], modo);
  } catch {
    abierta = null;
    return (await abrir()).transaction(['registros', 'ajustes'], modo);
  }
};

const pide = <T>(r: IDBRequest<T>) => new Promise<T>((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });

export const leerTodo = async () => {
  const t = await transaccion('readonly');
  const a = t.objectStore('ajustes');
  const [registros, claves, valores] = await Promise.all([pide(t.objectStore('registros').getAll()), pide(a.getAllKeys()), pide(a.getAll())]);
  return { registros: registros as unknown[], ajustes: Object.fromEntries(claves.map((k, i) => [String(k), valores[i]])) as Record<string, unknown> };
};

/** Todos los cambios van en una sola transacción. */
export const escribir = async (cambios: Cambio[]): Promise<void> => {
  const t = await transaccion('readwrite');
  return new Promise((ok, mal) => {
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => mal(t.error ?? new Error('No se pudo guardar'));
    const r = t.objectStore('registros'), a = t.objectStore('ajustes');
    try {
      for (const c of cambios) {
        if (c.en === 'ajustes') c.valor === null ? a.delete(c.clave) : a.put(c.valor, c.clave);
        else if ('pon' in c) r.put(c.pon);
        else if ('quita' in c) r.delete(c.quita);
        else r.clear();
      }
    } catch (e) {
      // Sin esto, lo hecho hasta aquí (por ejemplo, vaciar) se confirmaría igualmente.
      t.abort();
      mal(e);
    }
  });
};
