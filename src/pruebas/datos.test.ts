import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { AJUSTES_INICIALES } from '../catalogo';
import { RUTINA } from './ejemplo';
import * as al from '../almacen';
import { crearCopia, crearTabla, juntar, leerCopia } from '../copia';
import { escribir, leerTodo } from '../datos';
import type { Carrera, Fuerza } from '../tipos';

const run = (id: string, x: Partial<Carrera> = {}): Carrera => ({ id, tipo: 'carrera', entreno: 'correr', nombre: 'Correr', color: 3, fecha: '2027-01-02', km: 5, segundos: 1580, parciales: [302, 311], nota: '', editado: 1, ...x });
const pecho = RUTINA[0]!;
const PLANES = [{ desde: '2026-12-28', entrenos: RUTINA }, { desde: '2027-01-04', entrenos: RUTINA.slice(1) }];
const conSeries = (): Fuerza => {
  const s = al.nuevaSesion(pecho, '2027-01-04', 1000);
  s.ejercicios[0]!.series.push({ kg: 80, reps: 8, discos: [25, 5] });
  return { ...s, ultima: 1000 + 64 * 60000 };
};

beforeEach(async () => {
  await al.empezarDeCero();
  await al.cargar();
});

describe('primeros pasos', () => {
  it('se empieza sin nada', () => {
    expect(al.lee()).toMatchObject({ registros: [], planes: [], rutina: [], borrador: null, antiguo: false, encurso: null });
  });
  it('lo que se lleva hecho sobrevive a cerrar la app, y al terminar queda el plan', async () => {
    await al.ponBorrador({ paso: 2, entrenos: RUTINA });
    await al.ponEditable(RUTINA.slice(0, 2));
    await al.cargar();
    expect(al.lee().borrador).toEqual({ paso: 2, entrenos: RUTINA.slice(0, 2) });
    await al.estrenar(RUTINA);
    await al.cargar();
    expect(al.lee().borrador).toBeNull();
    expect(al.lee().rutina).toEqual(RUTINA);
    await al.ponEditable(RUTINA.slice(1));
    expect(al.lee().planes).toHaveLength(1);
  });
  it('empezar de cero lo borra todo, también en la base de datos', async () => {
    await al.estrenar(RUTINA);
    await al.guardarRegistro(run('a'));
    await al.ponAjustes({ barra: 15 });
    await al.ponEncurso(conSeries());
    await al.empezarDeCero();
    expect(await leerTodo()).toEqual({ registros: [], ajustes: {} });
  });
});

describe('datos de la primera versión', () => {
  const viejos = (x: { clave: string; valor: unknown }[] = []) => escribir([{ en: 'registros', pon: conSeries() }, { en: 'registros', pon: run('a') }, ...x.map((y) => ({ en: 'ajustes' as const, ...y }))]);
  it('pregunta antes de borrar nada', async () => {
    await viejos();
    await al.cargar();
    expect(al.lee().antiguo).toBe(true);
    expect((await leerTodo()).registros).toHaveLength(2);
  });
  it('se pueden conservar, con la rutina que hubiera guardada', async () => {
    await viejos([{ clave: 'rutina', valor: RUTINA }]);
    await al.cargar();
    await al.conservarAntiguo();
    await al.cargar();
    expect(al.lee().antiguo).toBe(false);
    expect(al.lee().registros).toHaveLength(2);
    expect(al.lee().planes).toEqual([{ desde: '2026-12-28', entrenos: RUTINA }]);
  });
  it('si no consta la rutina, se deduce de lo que se hizo', async () => {
    await viejos();
    await al.cargar();
    await al.conservarAntiguo();
    expect(al.lee().rutina.map((e) => [e.id, e.tipo])).toEqual([['correr', 'carrera'], ['pecho', 'fuerza']]);
  });
  it('si solo estaba la rutina de fábrica, se empieza de cero sin preguntar', async () => {
    await escribir([{ en: 'ajustes', clave: 'rutina', valor: RUTINA }]);
    await al.cargar();
    expect(al.lee()).toMatchObject({ antiguo: false, planes: [] });
  });
});

describe('guardado', () => {
  it('un entrenamiento a medias sobrevive a cerrar la app', async () => {
    const s = conSeries();
    await al.ponEncurso(s);
    await al.cargar();
    expect(al.lee().encurso).toEqual(s);
    expect(al.lee().registros).toEqual([]);
  });
  it('al terminar pasa al historial, sin ejercicios vacíos y con los minutos', async () => {
    const s = conSeries();
    await al.ponEncurso(s);
    await al.terminar(s);
    await al.cargar();
    expect(al.lee().encurso).toBeNull();
    const [r] = al.lee().registros as Fuerza[];
    expect(r!.ejercicios.map((h) => h.ejercicio)).toEqual(['banca']);
    expect(r!.minutos).toBe(64);
  });
  it('corregir no duplica y borrar quita solo ese', async () => {
    await al.guardarRegistro(run('a'));
    await al.guardarRegistro(run('b'));
    await al.guardarRegistro(run('a', { km: 10 }));
    await al.borrarRegistro('b');
    await al.cargar();
    expect(al.lee().registros.map((r) => [r.id, (r as Carrera).km])).toEqual([['a', 10]]);
  });
  it('si falla una escritura avisa, no pierde el cambio y lo guarda al reintentar', async () => {
    const abrir = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = () => { throw new DOMException('sin espacio', 'QuotaExceededError'); };
    expect(await al.guardarRegistro(run('x'))).toBe(false);
    expect(al.lee().sinGuardar).toBe(true);
    IDBDatabase.prototype.transaction = abrir;
    expect(await al.reintentar()).toBe(true);
    expect(al.lee().sinGuardar).toBe(false);
    expect((await leerTodo()).registros).toHaveLength(1);
  });
  it('una transacción que falla a medias no deja nada escrito', async () => {
    await al.guardarRegistro(run('a'));
    await expect(escribir([{ en: 'registros', vacia: true }, { en: 'registros', pon: { id: undefined as unknown as string } }])).rejects.toBeTruthy();
    expect((await leerTodo()).registros).toHaveLength(1);
  });
});

describe('copia de seguridad', () => {
  it('ida y vuelta: recuperarla deja todo igual', async () => {
    const r = [{ ...conSeries(), nota: 'Dormí «mal»; hombro\nmolesto' }, run('a')];
    const c = leerCopia(crearCopia(r, PLANES, { ...AJUSTES_INICIALES, barra: 15 }));
    await al.recuperar(c, 'sustituir');
    await al.cargar();
    expect([...al.lee().registros].sort((a, b) => a.fecha.localeCompare(b.fecha))).toEqual([r[1], r[0]]);
    expect(al.lee().ajustes.barra).toBe(15);
    expect(al.lee().planes).toEqual(PLANES);
  });
  it('al juntar gana la edición más reciente y no se pierde nada', () => {
    const j = juntar([run('a', { editado: 5, km: 5 }), run('b')], [run('a', { editado: 9, km: 10 }), run('c')]) as Carrera[];
    expect(j.map((r) => [r.id, r.km])).toEqual([['b', 5], ['c', 5], ['a', 10]]);
    expect((juntar([run('a', { editado: 9, km: 10 })], [run('a', { editado: 5 })]) as Carrera[])[0]!.km).toBe(10);
  });
  it('lee las copias de la primera versión', () => {
    const { planes: _, ...c } = JSON.parse(crearCopia([run('a')], PLANES, AJUSTES_INICIALES));
    const v1 = { ...c, version: 1, rutina: RUTINA };
    expect(leerCopia(JSON.stringify(v1)).planes).toEqual([{ desde: '2026-12-28', entrenos: RUTINA }]);
    expect(() => leerCopia(JSON.stringify({ ...v1, rutina: undefined }))).toThrow('dañada');
  });
  it('rechaza planes desordenados', () => {
    const c = JSON.parse(crearCopia([], PLANES, AJUSTES_INICIALES));
    expect(() => leerCopia(JSON.stringify({ ...c, planes: [...PLANES].reverse() }))).toThrow('dañada');
  });
  it('rechaza archivos ajenos, dañados o de una versión futura', () => {
    expect(() => leerCopia('hola')).toThrow('no es una copia');
    expect(() => leerCopia('{"app":"otra"}')).toThrow('no es una copia');
    const buena = JSON.parse(crearCopia([run('a')], PLANES, AJUSTES_INICIALES));
    expect(() => leerCopia(JSON.stringify({ ...buena, version: 99 }))).toThrow('más nueva');
    for (const mala of [{ km: 'cinco' }, { km: 0 }, { fecha: '2/1/27' }, { parciales: [null] }, { id: 3 }])
      expect(() => leerCopia(JSON.stringify({ ...buena, registros: [{ ...run('a'), ...mala }] }))).toThrow('dañada');
  });
  it('la tabla se abre en Excel en español y no ejecuta fórmulas', () => {
    const t = crearTabla([{ ...conSeries(), nota: '=1+1' }, run('a', { km: 5.25, nota: 'con "viento"' })]);
    expect(t.charCodeAt(0)).toBe(0xfeff);
    const [, carrera, serie] = t.split('\r\n');
    expect(carrera).toBe('"2027-01-02";"Correr";"";"";"";"";"";"5,25";"26:20";"5:01";"";"con ""viento"""');
    expect(serie).toBe('"2027-01-04";"Pecho";"Press banca";"1";"80";"8";"";"";"";"";"";"\'=1+1"');
  });
});
