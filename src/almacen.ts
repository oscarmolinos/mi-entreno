import { useSyncExternalStore } from 'react';
import { AJUSTES_INICIALES } from './catalogo';
import { conRutina, hoy, juntarPlanes, ordena, rutinaDe, totalSeries } from './calculo';
import { juntar, planDesdeRutina, type Copia } from './copia';
import { escribir, leerTodo, type Cambio } from './datos';
import type { Ajustes, Entreno, Fuerza, Plan, Registro } from './tipos';

/** Lo que se lleva hecho en los primeros pasos, por si se cierra la app a la mitad. */
export interface Borrador { paso: number; entrenos: Entreno[] }

export interface Estado {
  fase: 'cargando' | 'listo' | 'error';
  /** El último guardado falló: se avisa en pantalla hasta que uno funcione. */
  sinGuardar: boolean;
  registros: Registro[];
  /** Vacío hasta terminar los primeros pasos. */
  planes: Plan[];
  /** La del último plan. */
  rutina: Entreno[];
  borrador: Borrador | null;
  /** Hay entrenamientos de la versión de prueba y falta decidir qué hacer con ellos. */
  antiguo: boolean;
  ajustes: Ajustes;
  /** Entrenamiento a medias. Se guarda en cada serie, por si se cierra la app. */
  encurso: Fuerza | null;
}

let estado: Estado = { fase: 'cargando', sinGuardar: false, registros: [], planes: [], rutina: [], borrador: null, antiguo: false, ajustes: AJUSTES_INICIALES, encurso: null };
const oyentes = new Set<() => void>();
const pon = (x: Partial<Omit<Estado, 'rutina'>>) => { estado = { ...estado, ...x, ...(x.planes ? { rutina: rutinaDe(x.planes) } : {}) }; oyentes.forEach((f) => f()); };

export const lee = () => estado;
export const useEstado = () => useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, lee);

/** La rutina de la primera versión, que se guardaba sin fecha. */
let rutinaAntigua: Entreno[] | null = null;

export const cargar = async () => {
  try {
    const { registros, ajustes } = await leerTodo();
    rutinaAntigua = (ajustes.rutina as Entreno[] | undefined) ?? null;
    const planes = (ajustes.planes as Plan[] | undefined) ?? [];
    pon({
      fase: 'listo',
      registros: registros as Registro[],
      planes,
      borrador: (ajustes.borrador as Borrador | undefined) ?? null,
      antiguo: !planes.length && (registros.length > 0 || !!ajustes.encurso),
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

const ponPlanes = (planes: Plan[]) => { pon({ planes }); return guarda([{ en: 'ajustes', clave: 'planes', valor: planes }]); };
export const ponRutina = (entrenos: Entreno[]) => ponPlanes(conRutina(estado.planes, entrenos, hoy()));

export const ponBorrador = (borrador: Borrador) => { conserva(); pon({ borrador }); return guarda([{ en: 'ajustes', clave: 'borrador', valor: borrador }]); };
/** Termina los primeros pasos. */
export const estrenar = (entrenos: Entreno[]) => {
  const planes = conRutina([], entrenos, hoy());
  pon({ planes, borrador: null });
  return guarda([{ en: 'ajustes', clave: 'planes', valor: planes }, { en: 'ajustes', clave: 'borrador', valor: null }]);
};

/** Durante los primeros pasos se edita el borrador; después, la rutina. */
export const rutinaEditable = (e: Estado) => (e.planes.length ? e.planes[e.planes.length - 1]!.entrenos : e.borrador?.entrenos ?? []);
export const ponEditable = (entrenos: Entreno[]) => (estado.planes.length ? ponRutina(entrenos) : ponBorrador({ paso: estado.borrador?.paso ?? 1, entrenos }));

/** Deja la app como recién instalada. */
export const empezarDeCero = () => {
  rutinaAntigua = null;
  pon({ registros: [], planes: [], borrador: null, antiguo: false, ajustes: AJUSTES_INICIALES, encurso: null });
  return guarda([{ en: 'registros', vacia: true }, ...['planes', 'rutina', 'borrador', 'ajustes', 'encurso'].map((clave) => ({ en: 'ajustes' as const, clave, valor: null }))]);
};

/** Conserva los entrenamientos de la primera versión. Si no consta la rutina, se deduce de lo que se hizo. */
export const conservarAntiguo = () => {
  const todos = [...ordena(estado.registros), ...(estado.encurso ? [estado.encurso] : [])];
  const vistos = new Map<string, Entreno>();
  for (const x of todos) vistos.set(x.entreno, { id: x.entreno, nombre: x.nombre, color: x.color, tipo: x.tipo, veces: 1, ejercicios: x.tipo === 'fuerza' ? [...new Set(x.ejercicios.map((h) => h.ejercicio))] : [] });
  const planes = planDesdeRutina(rutinaAntigua?.length ? rutinaAntigua : [...vistos.values()], todos, hoy());
  pon({ planes, antiguo: false });
  return guarda([{ en: 'ajustes', clave: 'planes', valor: planes }, { en: 'ajustes', clave: 'rutina', valor: null }]);
};

export const ponAjustes = (x: Partial<Ajustes>) => {
  const ajustes = { ...estado.ajustes, ...x };
  pon({ ajustes });
  return guarda([{ en: 'ajustes', clave: 'ajustes', valor: ajustes }]);
};

export const recuperar = (c: Copia, como: 'juntar' | 'sustituir') => {
  conserva();
  const registros = como === 'juntar' ? juntar(estado.registros, c.registros) : c.registros;
  // Al juntar se respeta la rutina de este móvil, salvo que esté recién instalado.
  const usaSuya = como === 'sustituir' || !estado.planes.length;
  const planes = como === 'sustituir' ? c.planes : juntarPlanes(estado.planes, c.planes), ajustes = usaSuya ? c.ajustes : estado.ajustes;
  pon({ registros, planes, ajustes, antiguo: false, ...(planes.length ? { borrador: null } : {}) });
  return guarda([
    { en: 'registros', vacia: true },
    ...registros.map((pon) => ({ en: 'registros' as const, pon })),
    { en: 'ajustes', clave: 'planes', valor: planes },
    { en: 'ajustes', clave: 'rutina', valor: null },
    ...(planes.length ? [{ en: 'ajustes' as const, clave: 'borrador', valor: null }] : []),
    { en: 'ajustes', clave: 'ajustes', valor: ajustes },
  ]);
};
