import { useState } from 'react';
import { lee, ponEditable, ponEncurso, rutinaEditable, useEstado } from '../almacen';
import { COLOR_GRUPO, EJERCICIOS, GRUPOS, NOMBRE_MODO, color, ejercicio } from '../catalogo';
import { cambia, volver } from '../ruta';
import type { Grupo } from '../tipos';
import { Figura, Volver } from '../ui';

const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const Biblioteca = ({ para, arg }: { para: string; arg?: string | undefined }) => {
  const estado = useEstado(), { encurso } = estado, rutina = rutinaEditable(estado);
  const varios = para === 'rutina', destino = rutina.find((e) => e.id === arg);
  const [marcados, marca] = useState<string[]>([]);
  const actual = para === 'cambio' ? encurso?.ejercicios[Number(arg)]?.ejercicio : undefined;
  const [grupo, pon] = useState<Grupo | null>(() => (actual ? ejercicio(actual).grupo : null));
  const [q, busca] = useState('');
  const puestos = new Set(varios ? destino?.ejercicios : encurso?.ejercicios.map((h) => h.ejercicio));

  const elige = (id: string) => {
    if (varios) return marca(marcados.includes(id) ? marcados.filter((x) => x !== id) : [...marcados, id]);
    const { encurso: s } = lee();
    if (!s) return cambia('/');
    const i = Number(arg), nuevo = { ejercicio: id, series: [] };
    // Cambiar uno que ya tiene series no las borra: el nuevo va justo después.
    const pos = para === 'cambio' ? (s.ejercicios[i]?.series.length ? i + 1 : i) : s.ejercicios.length;
    const quita = para === 'cambio' && pos === i ? 1 : 0;
    void ponEncurso({ ...s, ejercicios: [...s.ejercicios.slice(0, pos), nuevo, ...s.ejercicios.slice(pos + quita)] });
    cambia(`/apuntar/${pos}`);
  };

  const anadir = () => {
    void ponEditable(rutina.map((e) => (e.id === arg ? { ...e, ejercicios: [...e.ejercicios, ...marcados] } : e)));
    volver('/rutina');
  };

  const b = llano(q.trim());
  const grupos = GRUPOS.filter((g) => !grupo || g === grupo)
    .map((g) => ({ g, l: EJERCICIOS.filter((e) => e.grupo === g && !puestos.has(e.id) && llano(`${g} ${e.nombre} ${NOMBRE_MODO[e.modo]}`).includes(b)) }))
    .filter((x) => x.l.length);
  return (
    <main className="pantalla">
      <Volver />
      <h1>{para === 'cambio' ? 'Hacer otro ejercicio' : varios ? 'Añadir ejercicios' : 'Añadir ejercicio'}</h1>
      {varios && <p style={{ marginTop: 6 }}>Toca los que haces en {destino?.nombre ? `«${destino.nombre}»` : 'este entrenamiento'}, en el orden en que los haces.</p>}
      {actual && <p style={{ marginTop: 6 }}>En lugar de {ejercicio(actual).nombre.toLowerCase()}, solo por hoy.</p>}
      <label className="campo" style={{ margin: '14px 0 12px' }}><small>Buscar ejercicio o músculo</small><input type="search" value={q} onChange={(e) => { busca(e.target.value); if (e.target.value) pon(null); }} /></label>
      <div className="grupos">
        <button type="button" aria-pressed={!grupo} onClick={() => pon(null)} style={{ borderColor: 'var(--tinta)', background: grupo ? 'none' : 'var(--tinta)', color: grupo ? undefined : '#fff' }}>Todo</button>
        {GRUPOS.map((g) => { const c = color(COLOR_GRUPO[g]), on = g === grupo; return <button key={g} type="button" aria-pressed={on} onClick={() => pon(g)} style={{ borderColor: c.fondo, background: on ? c.fondo : 'none', color: on ? c.tinta : undefined }}>{g}</button>; })}
      </div>
      {grupos.map(({ g, l }) => (
        <section key={g} className="seccion">
          <h2 style={{ paddingBottom: 6, borderBottom: `6px solid ${color(COLOR_GRUPO[g]).fondo}` }}>{g}</h2>
          <div className="biblio">
            {l.map((e) => <button key={e.id} type="button" aria-pressed={varios ? marcados.includes(e.id) : undefined} onClick={() => elige(e.id)}>{marcados.includes(e.id) && <span className="orden">{marcados.indexOf(e.id) + 1}</span>}<Figura id={e.id} ancho={104} /><b>{e.nombre}</b><span className="suave" style={{ fontSize: 14 }}>{NOMBRE_MODO[e.modo]}</span></button>)}
          </div>
        </section>
      ))}
      {!grupos.length && <p style={{ marginTop: 20 }}>No hay ningún ejercicio que coincida.</p>}
      <div style={{ height: 'calc(var(--abajo) + 30px)', flex: 'none' }} />
      {varios && <div className="pie"><button type="button" className="boton lleno" disabled={!marcados.length} onClick={anadir}>{marcados.length ? `Añadir ${marcados.length === 1 ? '1 ejercicio' : `${marcados.length} ejercicios`}` : 'Añadir'}</button></div>}
    </main>
  );
};
