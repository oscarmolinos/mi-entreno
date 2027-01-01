import { GRUPOS, ejercicio } from './catalogo';
import { MESES, deDia, lunes, num, ordena, planDe, redondea, ritmo, semana, sumaDias, textoSerie, volumenSerie, type FilaSemana } from './calculo';
import type { Carrera, Ejercicio, Fuerza, Grupo, Plan, Registro, Serie } from './tipos';

// ---------- periodos ----------

export const PERIODOS = [['mes', 'Mes', 30], ['3m', '3 meses', 91], ['6m', '6 meses', 182], ['anio', 'Año', 365], ['todo', 'Todo', 0]] as const;
export type Periodo = (typeof PERIODOS)[number][0];

/** Primer día que entra en el periodo. «Todo» empieza en el primer dato. */
export const inicioDe = (p: Periodo, dia: string, primero: string): string => {
  const d = PERIODOS.find(([id]) => id === p)![2];
  return d ? sumaDias(dia, -d) : primero;
};

const corto = (m: number) => MESES[m]!.slice(0, 3);
export const fechaCorta = (s: string) => `${deDia(s).getDate()} ${corto(deDia(s).getMonth())}`;
export const fechaConAnio = (s: string) => `${fechaCorta(s)} ${s.slice(2, 4)}`;
export const mesCorto = (s: string) => `${corto(deDia(s).getMonth())} ${String(deDia(s).getFullYear()).slice(2)}`;

// ---------- un ejercicio ----------

export type Metrica = 'peso' | 'rm' | 'kilos' | 'reps' | 'total';

/** Qué se puede medir en cada ejercicio. El 1RM no vale en el lastre, porque falta el peso del cuerpo. */
export const metricasDe = (e: Ejercicio): Metrica[] =>
  e.modo === 'sinpeso' || e.modo === 'tiempo' ? ['reps', 'total'] : e.modo === 'lastre' ? ['peso', 'reps'] : ['peso', 'rm', 'kilos'];

export const nombreMetrica = (e: Ejercicio, m: Metrica) =>
  ({ peso: e.modo === 'lastre' ? 'Lastre' : 'Peso máximo', rm: '1RM estimado', kilos: 'Kilos movidos', reps: e.modo === 'tiempo' ? 'Mejor tiempo' : 'Repeticiones', total: 'Total' })[m];
export const unidadMetrica = (e: Ejercicio, m: Metrica) => (m === 'reps' || m === 'total' ? (e.modo === 'tiempo' ? 's' : 'rep.') : 'kg');

/** Lo que podrías levantar una sola vez (fórmula de Epley). */
export const epley = (s: Serie) => (s.reps <= 1 ? s.kg : s.kg * (1 + s.reps / 30));
/** Por encima de 12 repeticiones la estimación deja de ser fiable. */
const MAX_REPS_RM = 12;

const medida = (e: Ejercicio, m: Metrica, series: Serie[]): { y: number; serie?: Serie } | null => {
  const mejor = (l: Serie[], f: (s: Serie) => number) => l.reduce<Serie | undefined>((a, b) => (!a || f(b) > f(a) || (f(b) === f(a) && b.reps > a.reps) ? b : a), undefined);
  const con = (s: Serie | undefined, y: (s: Serie) => number) => (s ? { y: y(s), serie: s } : null);
  switch (m) {
    case 'peso': return con(mejor(series, (s) => s.kg), (s) => s.kg);
    case 'rm': return con(mejor(series.filter((s) => s.reps <= MAX_REPS_RM && s.kg > 0), epley), (s) => Math.round(epley(s) * 2) / 2);
    case 'reps': return con(mejor(series, (s) => s.reps), (s) => s.reps);
    case 'kilos': return series.length ? { y: redondea(series.reduce((t, s) => t + volumenSerie(e, s), 0)) } : null;
    case 'total': return series.length ? { y: series.reduce((t, s) => t + s.reps, 0) } : null;
  }
};

export interface Punto {
  fecha: string;
  y: number;
  /** La serie que da el valor, si es una sola. */
  serie?: Serie;
}

export const esFuerza = (r: Registro): r is Fuerza => r.tipo === 'fuerza';
export const esCarrera = (r: Registro): r is Carrera => r.tipo === 'carrera';

/** Cada día que se hizo un ejercicio, con todas sus series. */
export const diasDe = (registros: Registro[], id: string): { fecha: string; series: Serie[] }[] => {
  const m = new Map<string, Serie[]>();
  for (const r of ordena(registros)) if (esFuerza(r)) for (const h of r.ejercicios) if (h.ejercicio === id && h.series.length) m.set(r.fecha, [...(m.get(r.fecha) ?? []), ...h.series]);
  return [...m].map(([fecha, series]) => ({ fecha, series }));
};

export const evolucion = (registros: Registro[], id: string, m: Metrica, desde: string): Punto[] =>
  diasDe(registros, id).filter((d) => d.fecha >= desde).flatMap((d) => { const v = medida(ejercicio(id), m, d.series); return v ? [{ fecha: d.fecha, ...v }] : []; });

export type Cada = 'dia' | 'semana' | 'mes' | 'trimestre';
const inicioMes = (s: string) => `${s.slice(0, 7)}-01`;
const inicioTrimestre = (s: string) => `${s.slice(0, 4)}-${String(Math.floor((Number(s.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, '0')}-01`;
const tramo = (s: string, c: Cada) => (c === 'dia' ? s : c === 'semana' ? lunes(s) : c === 'mes' ? inicioMes(s) : inicioTrimestre(s));

/** Si no caben todos, deja el mejor de cada semana, mes o trimestre. El punto conserva su fecha real. */
export const resume = (p: Punto[], max: number): { puntos: Punto[]; cada: Cada } => {
  for (const cada of ['dia', 'semana', 'mes', 'trimestre'] as const) {
    const m = new Map<string, Punto>();
    for (const x of p) { const k = tramo(x.fecha, cada), a = m.get(k); if (!a || x.y >= a.y) m.set(k, x); }
    if (m.size <= max || cada === 'trimestre') return { puntos: [...m.values()], cada };
  }
  return { puntos: p, cada: 'dia' };
};

/** Suma por semanas, meses o trimestres seguidos. Los que no tienen nada cuentan como cero. */
export const sumas = (p: Punto[], desde: string, hasta: string): { puntos: Punto[]; cada: Cada } => {
  const sigue = (s: string, c: Cada) => (c === 'semana' ? sumaDias(s, 7) : tramo(sumaDias(s, c === 'mes' ? 31 : 92), c));
  for (const cada of ['semana', 'mes', 'trimestre'] as const) {
    const m = new Map<string, number>();
    for (let t = tramo(desde, cada); t <= hasta; t = sigue(t, cada)) m.set(t, 0);
    if (m.size > 27 && cada !== 'trimestre') continue;
    for (const x of p) { const k = tramo(x.fecha, cada); if (m.has(k)) m.set(k, m.get(k)! + x.y); }
    return { puntos: [...m].map(([fecha, y]) => ({ fecha, y: redondea(y) })), cada };
  }
  return { puntos: [], cada: 'semana' };
};

/** Orden entre series: primero la que demuestra más fuerza. */
const puntua = (e: Ejercicio, s: Serie): number => (e.modo === 'sinpeso' || e.modo === 'tiempo' ? s.reps : e.modo === 'lastre' ? s.kg * 1000 + s.reps : epley(s));
export const mejorSerie = (e: Ejercicio, l: Serie[]) => l.reduce((a, b) => (puntua(e, b) > puntua(e, a) ? b : a));

/** Las mejores marcas que no tapa ninguna otra: más peso con esas repeticiones o más. */
export const marcas = (e: Ejercicio, l: Serie[]): Serie[] => {
  if (e.modo === 'sinpeso' || e.modo === 'tiempo') return l.length ? [mejorSerie(e, l)] : [];
  const r: Serie[] = [];
  for (const s of [...l].sort((a, b) => b.kg - a.kg || b.reps - a.reps)) if (!r.length || s.reps > r[r.length - 1]!.reps) r.push(s);
  return r;
};

export interface Resumen {
  e: Ejercicio;
  primera: Serie;
  mejor: Serie;
  dias: number;
  /** Mejora en tanto por ciento; null si no se puede comparar así. */
  cambio: number | null;
  /** Semanas sin superar la mejor marca de siempre, si ya son muchas. */
  parado: number | null;
}

/** Cómo va cada ejercicio en el periodo, del que más se hace al que menos; si empatan, en el orden en que se hacen. */
export const resumenes = (registros: Registro[], desde: string, dia: string): Resumen[] => {
  const ids = new Set(ordena(registros).filter(esFuerza).flatMap((r) => r.ejercicios.map((h) => h.ejercicio)));
  return [...ids].flatMap((id) => {
    const e = ejercicio(id), todos = diasDe(registros, id), l = todos.filter((d) => d.fecha >= desde);
    if (!l.length) return [];
    const primera = mejorSerie(e, l[0]!.series), mejor = mejorSerie(e, l.flatMap((d) => d.series)), a = puntua(e, primera), b = puntua(e, mejor);
    const tope = Math.max(...todos.flatMap((d) => d.series.map((s) => puntua(e, s))));
    const i = todos.findIndex((d) => d.series.some((s) => puntua(e, s) === tope));
    const semanas = Math.floor((deDia(dia).getTime() - deDia(todos[i]!.fecha).getTime()) / (7 * 86400000));
    return [{ e, primera, mejor, dias: l.length, cambio: e.modo === 'lastre' || !a ? null : Math.round((b / a - 1) * 100), parado: semanas >= 4 && todos.length - 1 - i >= 3 ? semanas : null }];
  }).sort((x, y) => y.dias - x.dias);
};

export const textoCambio = (r: Resumen) => { const a = textoSerie(r.e, r.primera), b = textoSerie(r.e, r.mejor); return a === b ? b : `${a} → ${b}`; };

export const seriesPorGrupo = (registros: Registro[], desde: string): { grupo: Grupo; n: number }[] => {
  const m = new Map<Grupo, number>(GRUPOS.map((g) => [g, 0]));
  for (const r of registros) if (esFuerza(r) && r.fecha >= desde) for (const h of r.ejercicios) { const g = ejercicio(h.ejercicio).grupo; m.set(g, m.get(g)! + h.series.length); }
  return [...m].map(([grupo, n]) => ({ grupo, n })).filter((x) => x.n).sort((a, b) => b.n - a.n);
};

// ---------- carrera ----------

export const marcasCarrera = (c: Carrera[]) => {
  const rapida = (min: number) => c.filter((x) => x.km >= min).sort((a, b) => ritmo(a) - ritmo(b))[0] ?? null;
  return { larga: [...c].sort((a, b) => b.km - a.km)[0] ?? null, cinco: rapida(5), diez: rapida(10), rapida: rapida(0) };
};

// ---------- constancia ----------

export interface Semana {
  lunes: string;
  filas: FilaSemana[];
  hechos: number;
  meta: number;
  estado: 'completa' | 'incompleta' | 'curso' | 'inicio';
}

export const constancia = (planes: Plan[], registros: Registro[], desde: string, dia: string) => {
  const porSemana = new Map<string, Registro[]>();
  for (const r of registros) { const l = lunes(r.fecha); porSemana.set(l, [...(porSemana.get(l) ?? []), r]); }
  const esta = lunes(dia), primera = planes[0]?.desde, semanas: Semana[] = [];
  if (primera) for (let l = lunes(desde) > primera ? lunes(desde) : primera; l <= esta; l = sumaDias(l, 7)) {
    const plan = planDe(planes, l)?.entrenos ?? [], filas = semana(plan, porSemana.get(l) ?? [], l).filter((f) => f.vez <= f.entreno.veces);
    if (!filas.length) continue;
    const hechos = filas.filter((f) => f.hecho).length, entera = hechos === filas.length;
    // La semana en la que se empieza a usar la app puede estar a medias: no cuenta como fallo.
    semanas.push({ lunes: l, filas, hechos, meta: filas.length, estado: entera ? 'completa' : l === esta ? 'curso' : l === primera ? 'inicio' : 'incompleta' });
  }
  let racha = 0, mejor = 0;
  for (const s of semanas) { if (s.estado === 'completa') racha++; else if (s.estado === 'incompleta') racha = 0; mejor = Math.max(mejor, racha); }
  const cuentan = semanas.filter((s) => s.estado === 'completa' || s.estado === 'incompleta');
  const faltas = new Map<string, { nombre: string; color: number; hechos: number; previstos: number }>();
  for (const s of cuentan) for (const f of s.filas) {
    // El nombre y el color, los más recientes.
    const x = faltas.get(f.entreno.id) ?? { nombre: '', color: 0, hechos: 0, previstos: 0 };
    faltas.set(f.entreno.id, { nombre: f.entreno.nombre || 'Sin nombre', color: f.entreno.color, hechos: x.hechos + (f.hecho ? 1 : 0), previstos: x.previstos + 1 });
  }
  return {
    semanas, racha, mejor, completas: cuentan.filter((s) => s.estado === 'completa').length, cerradas: cuentan.length,
    porEntreno: [...faltas.values()].sort((a, b) => a.hechos / a.previstos - b.hechos / b.previstos),
  };
};

/** Cuántos entrenamientos caen en cada día, de lunes a domingo. */
export const porDiaSemana = (registros: Registro[], desde: string): number[] => {
  const r = Array.from({ length: 7 }, () => 0);
  for (const x of registros) if (x.fecha >= desde) { const i = (deDia(x.fecha).getDay() + 6) % 7; r[i] = r[i]! + 1; }
  return r;
};

/** 5400 → «1 h 30 min». */
export const duracion = (seg: number) => { const m = Math.round(seg / 60), h = Math.floor(m / 60); return h ? `${num(h)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };

/** Tres o cuatro marcas redondas que cubren los datos. */
export const escala = (min: number, max: number, desdeCero: boolean, pasos = [1, 2, 2.5, 5, 10]): number[] => {
  const a = desdeCero ? 0 : min, rango = Math.max(max - a, desdeCero ? 1 : Math.max(1, max * 0.05)), base = 10 ** Math.floor(Math.log10(rango / 3));
  const p = pasos.map((x) => x * base).find((x) => rango / x <= 3.5) ?? 10 * base, ini = Math.floor(a / p + 1e-9) * p, r: number[] = [];
  for (let v = ini; r.length < 8; v += p) { r.push(redondea(v)); if (v >= max - 1e-9 && r.length > 1) break; }
  return r;
};
