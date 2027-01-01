import { useSyncExternalStore } from 'react';
import { AJUSTES_INICIALES, RUTINA_INICIAL } from './catalogo';
import { hoy, totalSeries } from './calculo';
import { juntar, type Copia } from './copia';
import { escribir, leerTodo, type Cambio } from './datos';
import type { Ajustes, Entreno, Fuerza, Registro } from './tipos';

export interface Estado {
  fase: 'cargando' | 'listo' | 'error';
  /** El último guardado falló: se avisa en pantalla hasta que uno funcione. */
  sinGuardar: boolean;
  registros: Registro[];
  rutina: Entreno[];
  ajustes: Ajustes;
  /** Entrenamiento a medias. Se guarda en cada serie, por si se cierra la app. */
  encurso: Fuerza | null;
}

let estado: Estado = { fase: 'cargando', sinGuardar: false, registros: [], rutina: RUTINA_INICIAL, ajustes: AJUSTES_INICIALES, encurso: null };
const oyentes = new Set<() => void>();
const pon = (x: Partial<Estado>) => { estado = { ...estado, ...x }; oyentes.forEach((f) => f()); };

export const lee = () => estado;
export const useEstado = () => useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, lee);

export const cargar = async () => {
  try {
    const { registros, ajustes } = await leerTodo();
    pon({
      fase: 'listo',
      registros: registros as Registro[],
      rutina: (ajustes.rutina as Entreno[] | undefined) ?? RUTINA_INICIAL,
      ajustes: { ...AJUSTES_INICIALES, ...(ajustes.ajustes as Partial<Ajustes> | undefined) },
      encurso: (ajustes.encurso as Fuerza | undefined) ?? null,
    });
  } catch {
    pon({ fase: 'error' });
  }
};

let cola: Promise<unknown> = Promise.resolve();
let fallidos: Cambio[] = [];

/** Guarda en orden. Si algo falla no se pierde: se reintenta con el siguiente cambio o a mano. */
const guarda = (cambios: Cambio[]): Promise<boolean> => {
  const p = cola.then(async () => {
    const todos = [...fallidos, ...cambios];
    try {
      await escribir(todos);
      fallidos = [];
      if (estado.sinGuardar) pon({ sinGuardar: false });
      return true;
    } catch {
      fallidos = todos;
      pon({ sinGuardar: true });
      return false;
    }
  });
  cola = p;
  return p;
};
export const reintentar = () => guarda([]);

/** Pide al sistema que no borre los datos si falta espacio. */
const conserva = () => { void navigator.storage?.persist?.().catch(() => false); };

export const nuevoId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// ---------- entrenamiento en curso ----------

export const nuevaSesion = (e: Entreno, fecha = hoy(), ahora = Date.now()): Fuerza => ({
  id: nuevoId(), tipo: 'fuerza', entreno: e.id, nombre: e.nombre, color: e.color, fecha, inicio: ahora, ultima: ahora,
  ejercicios: e.ejercicios.map((x) => ({ ejercicio: x, series: [] })), nota: '', editado: ahora,
});

export const ponEncurso = (s: Fuerza | null) => {
  pon({ encurso: s });
  return guarda([{ en: 'ajustes', clave: 'encurso', valor: s }]);
};
export const empezar = (e: Entreno) => { conserva(); return ponEncurso(nuevaSesion(e)); };

/** Quita los ejercicios sin series antes de pasar al historial. */
const limpia = (s: Fuerza): Fuerza => ({ ...s, ejercicios: s.ejercicios.filter((h) => h.series.length) });

export const terminar = (s: Fuerza, ahora = Date.now()) => {
  const minutos = Math.round((s.ultima - s.inicio) / 60000);
  const r: Fuerza = { ...limpia(s), editado: ahora, ...(minutos > 0 ? { minutos } : {}) };
  pon({ registros: [...estado.registros.filter((x) => x.id !== r.id), r], encurso: null });
  // Las dos cosas a la vez: o pasa al historial o sigue a medias, nunca se queda por el camino.
  return guarda([{ en: 'registros', pon: r }, { en: 'ajustes', clave: 'encurso', valor: null }]);
};

// ---------- historial ----------

export const guardarRegistro = (r: Registro) => {
  conserva();
  const x: Registro = { ...(r.tipo === 'fuerza' ? limpia(r) : r), editado: Date.now() };
  if (x.tipo === 'fuerza' && !totalSeries(x.ejercicios)) return borrarRegistro(x.id);
  pon({ registros: [...estado.registros.filter((y) => y.id !== x.id), x] });
  return guarda([{ en: 'registros', pon: x }]);
};
export const borrarRegistro = (id: string) => {
  pon({ registros: estado.registros.filter((r) => r.id !== id) });
  return guarda([{ en: 'registros', quita: id }]);
};

// ---------- rutina, ajustes y copias ----------

export const ponRutina = (rutina: Entreno[]) => { pon({ rutina }); return guarda([{ en: 'ajustes', clave: 'rutina', valor: rutina }]); };
export const ponAjustes = (x: Partial<Ajustes>) => {
  const ajustes = { ...estado.ajustes, ...x };
  pon({ ajustes });
  return guarda([{ en: 'ajustes', clave: 'ajustes', valor: ajustes }]);
};

export const recuperar = (c: Copia, como: 'juntar' | 'sustituir') => {
  conserva();
  const limpio = !estado.registros.length;
  const registros = como === 'juntar' ? juntar(estado.registros, c.registros) : c.registros;
  // Al juntar se respeta la rutina de este móvil, salvo que esté recién instalado.
  const usaSuya = como === 'sustituir' || limpio;
  const rutina = usaSuya ? c.rutina : estado.rutina, ajustes = usaSuya ? c.ajustes : estado.ajustes;
  pon({ registros, rutina, ajustes });
  return guarda([
    { en: 'registros', vacia: true },
    ...registros.map((pon) => ({ en: 'registros' as const, pon })),
    { en: 'ajustes', clave: 'rutina', valor: rutina },
    { en: 'ajustes', clave: 'ajustes', valor: ajustes },
  ]);
};
