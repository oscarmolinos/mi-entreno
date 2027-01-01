import { AJUSTES_INICIALES, ejercicio } from './catalogo';
import { aDia, lunes, num, ordena, ritmo, tiempo } from './calculo';
import type { Ajustes, Entreno, Plan, Registro } from './tipos';

/** 1: una sola rutina. 2: los planes, cada uno con su fecha. */
export const VERSION = 2;

export interface Copia {
  app: 'mi-entreno';
  version: number;
  creada: string;
  registros: Registro[];
  planes: Plan[];
  ajustes: Ajustes;
}

export const crearCopia = (registros: Registro[], planes: Plan[], ajustes: Ajustes, ahora = new Date()): string =>
  JSON.stringify({ app: 'mi-entreno', version: VERSION, creada: ahora.toISOString(), registros: ordena(registros), planes, ajustes } satisfies Copia, null, 1);

const danada = () => new Error('La copia está dañada y no se puede recuperar. No se ha cambiado nada.');

const obj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const txt = (x: unknown): x is string => typeof x === 'string';
const pos = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const lista = (x: unknown, f: (y: unknown) => boolean) => Array.isArray(x) && x.every(f);

const serieOk = (s: unknown) => obj(s) && pos(s.kg) && pos(s.reps) && (s.discos === undefined || lista(s.discos, pos));
const registroOk = (r: unknown): r is Registro => {
  if (!obj(r) || !txt(r.id) || !r.id || !txt(r.entreno) || !txt(r.nombre) || !pos(r.color) || !txt(r.nota) || !pos(r.editado)) return false;
  if (!txt(r.fecha) || !/^\d{4}-\d{2}-\d{2}$/.test(r.fecha)) return false;
  if (r.tipo === 'carrera') return pos(r.km) && r.km > 0 && pos(r.segundos) && r.segundos > 0 && lista(r.parciales, pos) && (r.pulsaciones === undefined || pos(r.pulsaciones));
  return r.tipo === 'fuerza' && pos(r.inicio) && pos(r.ultima) && (r.minutos === undefined || pos(r.minutos)) && lista(r.ejercicios, (h) => obj(h) && txt(h.ejercicio) && lista(h.series, serieOk));
};
const entrenoOk = (e: unknown) =>
  obj(e) && txt(e.id) && txt(e.nombre) && pos(e.color) && (e.tipo === 'fuerza' || e.tipo === 'carrera') && pos(e.veces) && lista(e.ejercicios, txt);
const planesOk = (x: unknown) =>
  lista(x, (p) => obj(p) && txt(p.desde) && /^\d{4}-\d{2}-\d{2}$/.test(p.desde) && lista(p.entrenos, entrenoOk)) && (x as Plan[]).every((p, i, l) => !i || l[i - 1]!.desde < p.desde);
const placasOk = (p: unknown) => obj(p) && pos(p.primera) && pos(p.ultima) && pos(p.salto) && p.salto > 0;
const ajustesOk = (a: unknown) =>
  obj(a) && pos(a.barra) && pos(a.multipower) && lista(a.discos, pos) && pos(a.saltoMancuernas) && a.saltoMancuernas > 0 && placasOk(a.placas) && obj(a.maquinas) && Object.values(a.maquinas).every(placasOk) && pos(a.avisoCopia) && (a.ultimaCopia === null || pos(a.ultimaCopia));

/** De una rutina sin fecha a un plan que vale desde el primer entrenamiento. */
export const planDesdeRutina = (entrenos: Entreno[], registros: Registro[], dia: string): Plan[] =>
  entrenos.length ? [{ desde: lunes(ordena(registros)[0]?.fecha ?? dia), entrenos }] : [];

/** Lee una copia comprobándola entera: o es válida del todo o no se toca nada. */
export const leerCopia = (texto: string): Copia => {
  let c: unknown;
  try { c = JSON.parse(texto); } catch { throw new Error('Este archivo no es una copia de Mi Entreno.'); }
  if (!obj(c) || c.app !== 'mi-entreno') throw new Error('Este archivo no es una copia de Mi Entreno.');
  if (!pos(c.version) || c.version > VERSION) throw new Error('La copia es de una versión más nueva. Actualiza la app y vuelve a probar.');
  if (obj(c.ajustes)) c.ajustes = { ...AJUSTES_INICIALES, ...c.ajustes };
  if (!Array.isArray(c.registros) || !c.registros.every(registroOk) || !ajustesOk(c.ajustes)) throw danada();
  if (c.version < 2) {
    if (!lista(c.rutina, entrenoOk)) throw danada();
    const { rutina, ...resto } = c;
    c = { ...resto, version: VERSION, planes: planDesdeRutina(rutina as Entreno[], c.registros as Registro[], aDia(txt(c.creada) && !Number.isNaN(Date.parse(c.creada)) ? new Date(c.creada) : new Date())) };
  }
  if (!obj(c) || !planesOk(c.planes)) throw danada();
  return c as unknown as Copia;
};

/** Junta dos historiales. Si un entrenamiento está en los dos, gana el editado más tarde. */
export const juntar = (a: Registro[], b: Registro[]): Registro[] => {
  const m = new Map(a.map((r) => [r.id, r]));
  for (const r of b) { const x = m.get(r.id); if (!x || r.editado > x.editado) m.set(r.id, r); }
  return ordena([...m.values()]);
};

/** Una celda que empieza por =, +, - o @ la ejecutaría Excel como fórmula. */
const celda = (x: string) => `"${(/^[=+\-@\t\r]/.test(x) ? `'${x}` : x).replaceAll('"', '""')}"`;
const plano = (n: number) => num(n).replaceAll('.', '');

/** Con punto y coma y coma decimal, que es lo que espera Excel en español. */
export const crearTabla = (registros: Registro[]): string => {
  const f: string[][] = [['Fecha', 'Entrenamiento', 'Ejercicio', 'Serie', 'Kilos', 'Repeticiones', 'Segundos', 'Kilómetros', 'Tiempo', 'Ritmo por km', 'Pulsaciones', 'Nota']];
  for (const r of ordena(registros)) {
    if (r.tipo === 'carrera') {
      f.push([r.fecha, r.nombre, '', '', '', '', '', plano(r.km), tiempo(r.segundos), tiempo(ritmo(r)), r.pulsaciones ? String(r.pulsaciones) : '', r.nota]);
      continue;
    }
    for (const h of r.ejercicios) {
      const e = ejercicio(h.ejercicio), t = e.modo === 'tiempo';
      h.series.forEach((s, i) => f.push([r.fecha, r.nombre, e.nombre, String(i + 1), t || e.modo === 'sinpeso' ? '' : plano(s.kg), t ? '' : String(s.reps), t ? String(s.reps) : '', '', '', '', '', r.nota]));
    }
  }
  return '\uFEFF' + f.map((x) => x.map(celda).join(';')).join('\r\n') + '\r\n';
};
