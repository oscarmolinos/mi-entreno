import { ejercicio } from './catalogo';
import type { Ajustes, Carrera, Ejercicio, Entreno, Fuerza, Hecho, Placas, Plan, Registro, Serie } from './tipos';

// ---------- fechas: siempre en día local, nunca en UTC ----------

const dos = (n: number) => String(n).padStart(2, '0');
export const aDia = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
/** A mediodía, para que los cambios de hora no muevan el día. */
export const deDia = (s: string) => {
  const [a = 1970, m = 1, d = 1] = s.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
};
export const hoy = () => aDia(new Date());
export const sumaDias = (s: string, n: number) => {
  const d = deDia(s);
  d.setDate(d.getDate() + n);
  return aDia(d);
};
/** El lunes de esa semana. */
export const lunes = (s: string) => sumaDias(s, -((deDia(s).getDay() + 6) % 7));
export const diasEntre = (a: string, b: string) => Math.round((deDia(b).getTime() - deDia(a).getTime()) / 86400000);

export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const diaSemana = (s: string) => DIAS[deDia(s).getDay()]!;
export const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const fechaLarga = (s: string) => `${mayus(diaSemana(s))} ${deDia(s).getDate()} de ${MESES[deDia(s).getMonth()]}`;

// ---------- números ----------

export const redondea = (n: number) => Math.round(n * 100) / 100;
/** 82.5 → «82,5»; 9740 → «9.740». */
export const num = (n: number) => {
  const [e = '0', d] = String(redondea(Math.abs(n))).split('.');
  return (n < 0 ? '−' : '') + e.replace(/\B(?=(\d{3})+$)/g, '.') + (d ? ',' + d : '');
};
/** Acepta coma o punto. Devuelve null si no es un número positivo. */
export const leerNumero = (s: string): number | null => {
  const t = s.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** 1910 → «31:50»; 3930 → «1:05:30». */
export const tiempo = (seg: number) => {
  const t = Math.round(seg), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h ? `${h}:${dos(m)}:${dos(s)}` : `${m}:${dos(s)}`;
};
/** Va poniendo los dos puntos mientras se teclean cifras: «2620» → «26:20». */
export const formatoTiempo = (s: string) => {
  const c = s.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6);
  if (c.length <= 2) return c;
  if (c.length <= 4) return `${c.slice(0, -2)}:${c.slice(-2)}`;
  return `${c.slice(0, -4)}:${c.slice(-4, -2)}:${c.slice(-2)}`;
};
export const leerTiempo = (s: string): number | null => {
  const p = s.split(':');
  if (p.length < 2 || p.length > 3 || p.some((x) => !/^\d+$/.test(x))) return null;
  const n = p.map(Number);
  if (n.slice(1).some((x) => x > 59)) return null;
  const t = n.reduce((a, b) => a * 60 + b, 0);
  return t > 0 ? t : null;
};

// ---------- pesos ----------

export const pesoBarra = (e: Ejercicio, a: Ajustes) => (e.barra === 'multipower' ? a.multipower : e.barra === 'ninguna' ? 0 : a.barra);
export const sumaDiscos = (d: number[]) => redondea(d.reduce((x, y) => x + y, 0));
export const pesoDiscos = (e: Ejercicio, a: Ajustes, d: number[]) =>
  e.modo === 'lastre' ? sumaDiscos(d) : redondea(pesoBarra(e, a) + 2 * sumaDiscos(d));

/** Reparte unos kilos en discos, de mayor a menor. null si no cuadra con los discos que hay. */
export const repartir = (kg: number, disponibles: number[]): number[] | null => {
  const r: number[] = [];
  let q = redondea(kg);
  for (const d of [...disponibles].sort((a, b) => b - a)) while (q >= d) { r.push(d); q = redondea(q - d); }
  return q === 0 ? r : null;
};

/** Los discos de una serie: los que se pusieron o, si no constan, un reparto posible. */
export const discosDe = (s: Serie, e: Ejercicio, a: Ajustes): number[] => {
  if (s.discos && pesoDiscos(e, a, s.discos) === s.kg) return s.discos;
  const lado = e.modo === 'lastre' ? s.kg : (s.kg - pesoBarra(e, a)) / 2;
  return lado > 0 ? repartir(lado, a.discos) ?? [] : [];
};

export const placasDe = (id: string, a: Ajustes): Placas => a.maquinas[id] ?? a.placas;
export const listaPlacas = ({ primera, ultima, salto }: Placas): number[] => {
  const r: number[] = [];
  for (let k = primera; k <= ultima + 0.001 && r.length < 60; k = redondea(k + salto)) r.push(redondea(k));
  return r;
};
export const placaCercana = (lista: number[], kg: number) =>
  lista.reduce((m, k, i) => (Math.abs(k - kg) < Math.abs(lista[m]! - kg) ? i : m), 0);

/** Kilos que mueve una serie. Las mancuernas cuentan dos manos; el lastre, solo lo añadido. */
export const volumenSerie = (e: Ejercicio, s: Serie) =>
  e.modo === 'sinpeso' || e.modo === 'tiempo' ? 0 : s.kg * s.reps * (e.modo === 'mancuernas' ? 2 : 1);
export const volumen = (hechos: Hecho[]) =>
  redondea(hechos.reduce((t, h) => t + h.series.reduce((x, s) => x + volumenSerie(ejercicio(h.ejercicio), s), 0), 0));
export const totalSeries = (hechos: Hecho[]) => hechos.reduce((t, h) => t + h.series.length, 0);

export const textoSerie = (e: Ejercicio, s: Serie) =>
  e.modo === 'tiempo' ? `${s.reps} s` : e.modo === 'sinpeso' ? `${s.reps} rep.` : `${e.modo === 'lastre' ? '+' : ''}${num(s.kg)} × ${s.reps}`;

/** «4 × (80 × 8)» si son iguales; si no, una por una. */
export const textoSeries = (e: Ejercicio, l: Serie[]) => {
  const t = l.map((s) => textoSerie(e, s));
  const unidad = e.modo === 'mancuernas' ? ' por mano' : '';
  return t.length > 1 && t.every((x) => x === t[0]) ? `${t.length} series de ${t[0]}${unidad}` : t.join(', ') + unidad;
};

// ---------- historial ----------

/** De más antiguo a más reciente. */
export const ordena = (r: Registro[]) =>
  [...r].sort((a, b) => a.fecha.localeCompare(b.fecha) || momento(a) - momento(b) || a.id.localeCompare(b.id));
const momento = (r: Registro) => (r.tipo === 'fuerza' ? r.inicio : r.editado);

/** Últimas series de un ejercicio, sin contar el entrenamiento indicado ni los posteriores. */
export const ultimaVez = (registros: Registro[], id: string, excepto?: Fuerza): Hecho | null => {
  const l = ordena(registros);
  for (let i = l.length - 1; i >= 0; i--) {
    const r = l[i]!;
    if (r.tipo !== 'fuerza' || r.id === excepto?.id || (excepto && r.fecha > excepto.fecha)) continue;
    const h = r.ejercicios.find((x) => x.ejercicio === id && x.series.length);
    if (h) return h;
  }
  return null;
};

export const anterior = (registros: Registro[], s: Fuerza): Fuerza | null => {
  const l = ordena(registros).filter((r): r is Fuerza =>
    r.tipo === 'fuerza' && r.entreno === s.entreno && r.id !== s.id && (r.fecha < s.fecha || (r.fecha === s.fecha && r.inicio < s.inicio)));
  return l[l.length - 1] ?? null;
};

export interface Record { ejercicio: Ejercicio; serie: Serie }

/** Series que superan todo lo anterior: más peso que nunca con esas repeticiones o más. */
export const records = (registros: Registro[], s: Fuerza): Record[] => {
  const previas = registros.filter((r): r is Fuerza => r.tipo === 'fuerza' && r.id !== s.id && r.fecha <= s.fecha);
  const r: Record[] = [];
  for (const h of s.ejercicios) {
    const e = ejercicio(h.ejercicio);
    const antes = previas.flatMap((p) => p.ejercicios.filter((x) => x.ejercicio === h.ejercicio).flatMap((x) => x.series));
    if (!antes.length) continue;
    const sinKg = e.modo === 'sinpeso' || e.modo === 'tiempo';
    const nuevas = h.series.filter((x) => (sinKg ? antes.every((y) => y.reps < x.reps) : x.kg > 0 && antes.every((y) => y.reps < x.reps || y.kg < x.kg)));
    const mejor = nuevas.sort((a, b) => b.kg - a.kg || b.reps - a.reps)[0];
    if (mejor) r.push({ ejercicio: e, serie: mejor });
  }
  return r;
};

// ---------- planes ----------

/** El plan que valía en la semana de ese día; null si aún no había ninguno. */
export const planDe = (planes: Plan[], dia: string): Plan | null => {
  const l = lunes(dia);
  return planes.filter((p) => p.desde <= l).sort((a, b) => a.desde.localeCompare(b.desde)).pop() ?? null;
};

/** La rutina actual es la del último plan. */
export const rutinaDe = (planes: Plan[]): Entreno[] => (planes[planes.length - 1]?.entrenos ?? []).map((e) => (e.nombre.trim() ? e : { ...e, nombre: 'Sin nombre' }));

/** Guarda un cambio de rutina. Todo lo que se toque en la misma semana cuenta como un solo cambio. */
export const conRutina = (planes: Plan[], entrenos: Entreno[], dia: string): Plan[] => {
  const ultimo = planes[planes.length - 1];
  // Si el reloj va hacia atrás, el último plan sigue siendo el último.
  const desde = ultimo && ultimo.desde > lunes(dia) ? ultimo.desde : lunes(dia);
  const previos = planes.filter((p) => p.desde < desde);
  const antes = previos[previos.length - 1];
  return antes && JSON.stringify(antes.entrenos) === JSON.stringify(entrenos) ? previos : [...previos, { desde, entrenos }];
};

/** Busca un entrenamiento en la rutina actual y, si ya no está, en las anteriores. */
export const buscaEntreno = (planes: Plan[], id: string | undefined): Entreno | undefined =>
  [...planes].reverse().flatMap((p) => p.entrenos).find((e) => e.id === id);

/** Une dos historias de planes: manda la primera y la segunda completa lo anterior. */
export const juntarPlanes = (a: Plan[], b: Plan[]): Plan[] => {
  const primero = a[0]?.desde;
  return primero === undefined ? b : [...b.filter((p) => p.desde < primero), ...a];
};

export interface FilaSemana { entreno: Entreno; vez: number; hecho: Registro | null }

/** Qué toca esta semana y qué está hecho, sin atarlo a ningún día. */
export const semana = (rutina: Entreno[], registros: Registro[], dia: string): FilaSemana[] => {
  const ini = lunes(dia), fin = sumaDias(ini, 6);
  const estos = ordena(registros).filter((r) => r.fecha >= ini && r.fecha <= fin);
  return rutina.flatMap((entreno) => {
    const hechos = estos.filter((r) => r.entreno === entreno.id);
    return Array.from({ length: Math.max(entreno.veces, hechos.length) }, (_, i) => ({ entreno, vez: i + 1, hecho: hechos[i] ?? null }));
  });
};

export const objetivo = (rutina: Entreno[]) => rutina.reduce((t, e) => t + e.veces, 0);
/** Entrenamientos de la rutina cumplidos esa semana: repetir uno no tapa otro que falta. */
export const cumplidos = (rutina: Entreno[], registros: Registro[], dia: string) =>
  semana(rutina, registros, dia).filter((f) => f.hecho && f.vez <= f.entreno.veces).length;

export const ultimoDia = (registros: Registro[], entreno: string): string | null =>
  registros.reduce<string | null>((m, r) => (r.entreno === entreno && (!m || r.fecha > m) ? r.fecha : m), null);

/** La fila pendiente que lleva más tiempo esperando (o la primera si no falta nada). */
export const sugerida = (filas: FilaSemana[], registros: Registro[]) => {
  let mejor = -1, dia = '';
  filas.forEach((f, i) => {
    if (f.hecho) return;
    const d = ultimoDia(registros, f.entreno.id) ?? '';
    if (mejor < 0 || d < dia) { mejor = i; dia = d; }
  });
  return Math.max(0, mejor);
};

// ---------- carrera ----------

export const ritmo = (c: Pick<Carrera, 'km' | 'segundos'>) => c.segundos / c.km;
/** Ritmo de cada mitad, con los kilómetros completos. El central cuenta en las dos si son impares. */
export const mitades = (p: number[]): [number, number] | null => {
  if (p.length < 2) return null;
  const m = p.length / 2, media = (d: number, h: number) => p.reduce((t, s, i) => t + s * Math.max(0, Math.min(h, i + 1) - Math.max(d, i)), 0) / (h - d);
  return [media(0, m), media(m, p.length)];
};
