import { describe, expect, it } from 'vitest';
import { ejercicio } from '../catalogo';
import { constancia, duracion, epley, escala, evolucion, inicioDe, marcas, marcasCarrera, metricasDe, porDiaSemana, resume, resumenes, seriesPorGrupo, sumas } from '../progreso';
import type { Carrera, Fuerza, Serie } from '../tipos';
import { RUTINA } from './ejemplo';

const s = (kg: number, reps: number): Serie => ({ kg, reps });
let n = 0;
const f = (fecha: string, ej: Record<string, Serie[]>, entreno = 'pecho'): Fuerza => ({ id: `f${n++}`, tipo: 'fuerza', entreno, nombre: entreno, color: 0, fecha, inicio: 1, ultima: 1, nota: '', editado: 1, ejercicios: Object.entries(ej).map(([ejercicio, series]) => ({ ejercicio, series })) });
const c = (fecha: string, km: number, segundos: number): Carrera => ({ id: `c${n++}`, tipo: 'carrera', entreno: 'correr', nombre: 'Correr', color: 3, fecha, km, segundos, parciales: [], nota: '', editado: 1 });

describe('un ejercicio', () => {
  const r = [f('2027-02-01', { banca: [s(70, 8), s(75, 3)] }), f('2027-01-04', { banca: [s(60, 10), s(60, 8)] }), f('2027-02-01', { banca: [s(72.5, 5)] })];
  it('saca el peso, el 1RM y los kilos de cada día, en orden', () => {
    expect(evolucion(r, 'banca', 'peso', '2027-01-01')).toEqual([{ fecha: '2027-01-04', y: 60, serie: s(60, 10) }, { fecha: '2027-02-01', y: 75, serie: s(75, 3) }]);
    expect(evolucion(r, 'banca', 'rm', '2027-02-01')).toEqual([{ fecha: '2027-02-01', y: 88.5, serie: s(70, 8) }]);
    expect(evolucion(r, 'banca', 'kilos', '2027-01-01').map((p) => p.y)).toEqual([1080, 560 + 225 + 362.5]);
  });
  it('no estima el 1RM con series largas ni en el lastre', () => {
    expect(evolucion([f('2027-01-04', { banca: [s(40, 20)] })], 'banca', 'rm', '2027-01-01')).toEqual([]);
    expect(metricasDe(ejercicio('dominadas'))).not.toContain('rm');
    expect(epley(s(100, 1))).toBe(100);
  });
  it('las marcas quitan las series que otra ya supera', () => {
    expect(marcas(ejercicio('banca'), [s(80, 8), s(80, 5), s(82.5, 5), s(75, 8), s(70, 12)])).toEqual([s(82.5, 5), s(80, 8), s(70, 12)]);
    expect(marcas(ejercicio('plancha'), [s(0, 30), s(0, 60)])).toEqual([s(0, 60)]);
  });
  it('avisa de lo que lleva semanas sin mejorar, pero no si acabas de empezar', () => {
    const fechas = ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-08'];
    const igual = fechas.map((x, i) => f(x, { banca: [s(i ? 77.5 : 80, 8)], curl: [s(10 + i, 10)] }));
    const res = resumenes(igual, '2027-01-01', '2027-02-10');
    expect(res.map((x) => [x.e.id, x.parado, x.cambio])).toEqual([['banca', 5, 0], ['curl', null, 40]]);
    expect(resumenes(igual.slice(0, 2), '2027-01-01', '2027-02-10')[0]!.parado).toBeNull();
  });
  it('cuenta las series por músculo', () => {
    expect(seriesPorGrupo([...r, f('2026-01-01', { remo: [s(1, 1)] })], '2027-01-01')).toEqual([{ grupo: 'Pecho', n: 5 }]);
  });
});

describe('agrupar en el tiempo', () => {
  const dias = (k: number) => Array.from({ length: k }, (_, i) => { const d = new Date(2026, 0, 1 + i * 7, 12); return { fecha: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, y: i }; });
  it('solo agrupa si no caben y se queda con el mejor', () => {
    expect(resume(dias(10), 12).cada).toBe('dia');
    const m = resume(dias(52), 12);
    expect([m.cada, m.puntos.length, m.puntos[0]]).toEqual(['mes', 12, { fecha: '2026-01-29', y: 4 }]);
  });
  it('las semanas sin nada cuentan como cero y los bordes entran', () => {
    const x = sumas([{ fecha: '2027-01-04', y: 5 }, { fecha: '2027-01-10', y: 5.2 }, { fecha: '2027-01-24', y: 10 }], '2027-01-01', '2027-01-24');
    expect(x).toEqual({ cada: 'semana', puntos: [{ fecha: '2026-12-28', y: 0 }, { fecha: '2027-01-04', y: 10.2 }, { fecha: '2027-01-11', y: 0 }, { fecha: '2027-01-18', y: 10 }] });
  });
  it('un año va por meses sin saltarse ninguno, y varios por trimestres', () => {
    const a = sumas([], '2026-01-31', '2027-01-31');
    expect([a.cada, a.puntos.map((p) => p.fecha.slice(0, 7)).join()]).toEqual(['mes', '2026-01,2026-02,2026-03,2026-04,2026-05,2026-06,2026-07,2026-08,2026-09,2026-10,2026-11,2026-12,2027-01']);
    const t = sumas([], '2024-01-01', '2027-01-31');
    expect([t.cada, t.puntos.length, t.puntos[1]!.fecha]).toEqual(['trimestre', 13, '2024-04-01']);
  });
  it('los periodos', () => {
    expect(inicioDe('mes', '2027-01-31', '2026-03-03')).toBe('2027-01-01');
    expect(inicioDe('todo', '2027-01-31', '2026-03-03')).toBe('2026-03-03');
  });
  it('la escala cubre los datos con marcas redondas', () => {
    for (const [a, b, z] of [[60, 82.5, false], [80, 80, false], [0, 9740, true], [0, 5.2, true], [0, 0, true], [2.5, 3, false]] as const) {
      const e = escala(a, b, z);
      expect(e[0]!).toBeLessThanOrEqual(a); expect(e[e.length - 1]!).toBeGreaterThanOrEqual(b);
      expect(e.length).toBeGreaterThan(1); expect(e.length).toBeLessThanOrEqual(6);
    }
    expect(escala(60, 82.5, false)).toEqual([60, 70, 80, 90]);
  });
});

describe('carrera y constancia', () => {
  it('mejores marcas por distancia', () => {
    const m = marcasCarrera([c('2027-01-02', 5, 1580), c('2027-01-09', 10, 3300), c('2027-01-16', 3, 840)]);
    expect([m.larga?.km, m.cinco?.km, m.diez?.km, m.rapida?.km]).toEqual([10, 5, 10, 3]);
    expect(marcasCarrera([]).larga).toBeNull();
    expect([duracion(1580), duracion(5400), duracion(7200)]).toEqual(['26 min', '1 h 30 min', '2 h']);
  });
  const entera = (l: number) => [f(`2027-01-${String(l).padStart(2, '0')}`, {}), f(`2027-01-${String(l + 1).padStart(2, '0')}`, {}, 'espalda'), f(`2027-01-${String(l + 2).padStart(2, '0')}`, {}, 'pierna'), c(`2027-01-${String(l + 3).padStart(2, '0')}`, 5, 1500), c(`2027-01-${String(l + 4).padStart(2, '0')}`, 5, 1500)];
  const planes = [{ desde: '2026-12-28', entrenos: RUTINA }];
  it('la semana en curso no rompe la racha y la de empezar no cuenta como fallo', () => {
    const k = constancia(planes, [...entera(4), ...entera(11), f('2027-01-18', {})], '2026-01-01', '2027-01-20');
    expect(k.semanas.map((x) => x.estado)).toEqual(['inicio', 'completa', 'completa', 'curso']);
    expect([k.racha, k.mejor, k.completas, k.cerradas]).toEqual([2, 2, 2, 2]);
  });
  it('una semana incompleta corta la racha y se sabe qué faltó', () => {
    const k = constancia(planes, [...entera(4), ...entera(11).filter((r) => r.entreno !== 'pierna'), ...entera(18)], '2026-01-01', '2027-01-27');
    expect([k.racha, k.mejor, k.completas, k.cerradas]).toEqual([1, 1, 2, 3]);
    expect(k.porEntreno[0]).toMatchObject({ nombre: 'Pierna', hechos: 2, previstos: 3 });
  });
  it('sin plan no inventa nada', () => {
    expect(constancia([], entera(4), '2026-01-01', '2027-01-20')).toMatchObject({ semanas: [], racha: 0, cerradas: 0 });
    expect(porDiaSemana(entera(4), '2027-01-01')).toEqual([1, 1, 1, 1, 1, 0, 0]);
  });
});
