import { describe, expect, it } from 'vitest';
import { AJUSTES_INICIALES as A, EJERCICIOS, ejercicio } from '../catalogo';
import { RUTINA } from './ejemplo';
import { anterior, conRutina, juntarPlanes, planDe, rutinaDe, cumplidos, discosDe, formatoTiempo, leerNumero, leerTiempo, listaPlacas, lunes, mitades, num, objetivo, pesoDiscos, placaCercana, records, repartir, semana, sugerida, sumaDias, tiempo, ultimaVez, volumen } from '../calculo';
import type { Carrera, Fuerza, Serie } from '../tipos';

const fuerza = (id: string, fecha: string, ej: Record<string, Serie[]>, x: Partial<Fuerza> = {}): Fuerza => ({
  id, tipo: 'fuerza', entreno: 'pecho', nombre: 'Pecho y bíceps', color: 0, fecha, inicio: 1, ultima: 1, nota: '', editado: 1,
  ejercicios: Object.entries(ej).map(([ejercicio, series]) => ({ ejercicio, series })), ...x,
});
const carrera = (id: string, fecha: string): Carrera => ({ id, tipo: 'carrera', entreno: 'correr', nombre: 'Correr', color: 3, fecha, km: 5, segundos: 1580, parciales: [], nota: '', editado: 1 });
const s = (kg: number, reps: number): Serie => ({ kg, reps });

describe('catálogo', () => {
  it('tiene 54 ejercicios sin repetir', () => {
    expect(new Set(EJERCICIOS.map((e) => e.id)).size).toBe(54);
  });
});

describe('pesos', () => {
  it('suma la barra de 20 y los discos de los dos lados', () => {
    expect(pesoDiscos(ejercicio('banca'), A, [25, 5])).toBe(80);
    expect(pesoDiscos(ejercicio('banca'), A, [])).toBe(20);
  });
  it('en la prensa solo cuentan los discos y en el lastre no se duplican', () => {
    expect(pesoDiscos(ejercicio('prensa'), A, [20, 20])).toBe(80);
    expect(pesoDiscos(ejercicio('dominadas'), A, [10, 2.5])).toBe(12.5);
  });
  it('reparte los kilos en discos o dice que no se puede', () => {
    expect(repartir(31.25, A.discos)).toEqual([25, 5, 1.25]);
    expect(repartir(1, A.discos)).toBeNull();
    expect(repartir(40, [10])).toEqual([10, 10, 10, 10]);
  });
  it('vuelve a poner los discos que usaste, no otros equivalentes', () => {
    expect(discosDe({ kg: 60, reps: 8, discos: [10, 10] }, ejercicio('banca'), A)).toEqual([10, 10]);
    expect(discosDe({ kg: 60, reps: 8 }, ejercicio('banca'), A)).toEqual([20]);
    expect(discosDe({ kg: 20, reps: 8 }, ejercicio('banca'), A)).toEqual([]);
  });
  it('las placas salen exactas aunque suban de 2,5', () => {
    expect(listaPlacas({ primera: 2.5, ultima: 12.5, salto: 2.5 })).toEqual([2.5, 5, 7.5, 10, 12.5]);
    expect(placaCercana([5, 10, 15], 11)).toBe(1);
  });
  it('cuenta las dos mancuernas y deja fuera lo que no tiene peso', () => {
    const h = fuerza('a', '2027-01-04', { banca: [s(80, 8)], curl: [s(14, 10)], dominadas: [s(10, 8)], plancha: [s(0, 60)] });
    expect(volumen(h.ejercicios)).toBe(640 + 280 + 80);
  });
});

describe('fechas y semana', () => {
  it('la semana empieza en lunes, también al cambiar de año y de hora', () => {
    expect(lunes('2027-01-01')).toBe('2026-12-28');
    expect(lunes('2027-01-03')).toBe('2026-12-28');
    expect(lunes('2027-01-04')).toBe('2027-01-04');
    expect(sumaDias('2027-03-27', 2)).toBe('2027-03-29');
    expect(sumaDias('2026-10-24', 2)).toBe('2026-10-26');
  });
  it('no ata los entrenamientos a un día y repetir uno no tapa otro', () => {
    const r = [fuerza('a', '2026-12-28', {}), fuerza('b', '2026-12-30', {}), carrera('c', '2027-01-02')];
    expect(objetivo(RUTINA)).toBe(5);
    expect(cumplidos(RUTINA, r, '2027-01-01')).toBe(2);
    expect(semana(RUTINA, r, '2027-01-01').map((f) => [f.entreno.id, !!f.hecho])).toEqual([['pecho', true], ['pecho', true], ['espalda', false], ['pierna', false], ['correr', true], ['correr', false]]);
  });
  it('sugiere lo que lleva más días esperando', () => {
    const r = [fuerza('a', '2026-12-20', {}, { entreno: 'espalda' }), fuerza('b', '2026-12-10', {}, { entreno: 'pierna' }), fuerza('c', '2026-12-22', {}), carrera('d', '2026-12-23')];
    const f = semana(RUTINA, r, '2027-01-01');
    expect(f[sugerida(f, r)]!.entreno.id).toBe('pierna');
  });
});

describe('planes con fecha', () => {
  const cuatro = RUTINA.map((e) => ({ ...e, veces: 1 }));
  const planes = conRutina(conRutina([], RUTINA, '2027-01-06'), cuatro, '2027-03-03');
  it('cada semana se compara con el plan que había entonces', () => {
    expect(planes.map((p) => p.desde)).toEqual(['2027-01-04', '2027-03-01']);
    expect(objetivo(planDe(planes, '2027-01-20')!.entrenos)).toBe(5);
    expect(objetivo(planDe(planes, '2027-02-28')!.entrenos)).toBe(5);
    expect(objetivo(planDe(planes, '2027-03-01')!.entrenos)).toBe(4);
    expect(planDe(planes, '2027-01-03')).toBeNull();
  });
  it('varios cambios en la misma semana cuentan como uno, y deshacerlos no deja rastro', () => {
    const otra = conRutina(planes, cuatro.slice(1), '2027-03-07');
    expect(otra).toHaveLength(2);
    expect(objetivo(rutinaDe(otra))).toBe(3);
    expect(conRutina(planes, RUTINA, '2027-03-05')).toEqual(planes.slice(0, 1));
  });
  it('no cambia los planes anteriores', () => {
    expect(planes[0]!.entrenos).toEqual(RUTINA);
    expect(conRutina(planes, [], '2027-01-10').map((p) => p.desde)).toEqual(['2027-01-04', '2027-03-01']);
  });
  it('al juntar copias se conservan los planes más antiguos', () => {
    const viejo = [{ desde: '2026-10-05', entrenos: cuatro }, { desde: '2027-01-04', entrenos: [] }];
    expect(juntarPlanes(planes, viejo).map((p) => [p.desde, p.entrenos.length])).toEqual([['2026-10-05', 4], ['2027-01-04', 4], ['2027-03-01', 4]]);
    expect(juntarPlanes([], viejo)).toEqual(viejo);
  });
});

describe('historial', () => {
  const r = [fuerza('b', '2026-12-28', { banca: [s(77.5, 8), s(80, 5)] }), fuerza('a', '2026-12-21', { banca: [s(75, 10)] })];
  it('encuentra la última vez aunque estén desordenados', () => {
    expect(ultimaVez(r, 'banca')!.series[0]).toEqual(s(77.5, 8));
    expect(ultimaVez(r, 'remo')).toBeNull();
    expect(anterior(r, r[0] as Fuerza)!.id).toBe('a');
    expect(anterior(r, r[1] as Fuerza)).toBeNull();
  });
  it('solo es récord si supera todo lo anterior', () => {
    const rec = (x: Serie) => records(r, fuerza('n', '2027-01-04', { banca: [x] })).map((y) => y.serie);
    expect(rec(s(80, 8))).toEqual([s(80, 8)]);
    expect(rec(s(77.5, 8))).toEqual([]);
    expect(rec(s(80, 4))).toEqual([]);
    expect(rec(s(75, 11))).toEqual([s(75, 11)]);
    expect(records(r, fuerza('n', '2027-01-04', { remo: [s(50, 10)] }))).toEqual([]);
  });
});

describe('números y tiempos', () => {
  it('escribe en español', () => {
    expect([num(9740), num(82.5), num(1.25), num(-80), num(1234567.5), num(0.1 + 0.2)]).toEqual(['9.740', '82,5', '1,25', '−80', '1.234.567,5', '0,3']);
  });
  it('lee comas y puntos, y rechaza lo que no es un número', () => {
    expect([leerNumero('5,2'), leerNumero(' 10.5 '), leerNumero('0'), leerNumero('5km'), leerNumero('')]).toEqual([5.2, 10.5, null, null, null]);
  });
  it('va formando el tiempo al teclear', () => {
    expect(['5', '50', '505', '2620', '10530', '5:05', '0505'].map(formatoTiempo)).toEqual(['5', '50', '5:05', '26:20', '1:05:30', '5:05', '5:05']);
    expect([leerTiempo('26:20'), leerTiempo('1:05:30'), leerTiempo('26:75'), leerTiempo('26'), leerTiempo('')]).toEqual([1580, 3930, null, null, null]);
    expect([tiempo(1580), tiempo(3930), tiempo(59.6)]).toEqual(['26:20', '1:05:30', '1:00']);
  });
  it('reparte el kilómetro central entre las dos mitades', () => {
    expect(mitades([302, 311, 324, 335, 308])).toEqual([310, 322]);
    expect(mitades([300, 320])).toEqual([300, 320]);
    expect(mitades([300])).toBeNull();
  });
});
