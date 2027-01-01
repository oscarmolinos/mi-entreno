import { useState } from 'react';
import { lee, ponEncurso, ponRutina, useEstado } from '../almacen';
import { COLOR_GRUPO, EJERCICIOS, GRUPOS, NOMBRE_MODO, color, ejercicio } from '../catalogo';
import { cambia, volver } from '../ruta';
import type { Grupo } from '../tipos';
import { Figura, Volver } from '../ui';

const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const Biblioteca = ({ para, arg }: { para: string; arg?: string | undefined }) => {
  const { rutina, encurso } = useEstado();
  const actual = para === 'cambio' ? encurso?.ejercicios[Number(arg)]?.ejercicio : undefined;
  const [grupo, pon] = useState<Grupo | null>(() => (actual ? ejercicio(actual).grupo : null));
  const [q, busca] = useState('');
  const puestos = new Set(para === 'rutina' ? rutina.find((e) => e.id === arg)?.ejercicios : encurso?.ejercicios.map((h) => h.ejercicio));

  const elige = (id: string) => {
    const { encurso: s, rutina: r } = lee();
    if (para === 'rutina') {
      void ponRutina(r.map((e) => (e.id === arg ? { ...e, ejercicios: [...e.ejercicios, id] } : e)));
      return volver('/rutina');
    }
    if (!s) return cambia('/');
    const i = Number(arg), nuevo = { ejercicio: id, series: [] };
    // Cambiar uno que ya tiene series no las borra: el nuevo va justo después.
    const pos = para === 'cambio' ? (s.ejercicios[i]?.series.length ? i + 1 : i) : s.ejercicios.length;
    const quita = para === 'cambio' && pos === i ? 1 : 0;
    void ponEncurso({ ...s, ejercicios: [...s.ejercicios.slice(0, pos), nuevo, ...s.ejercicios.slice(pos + quita)] });
    cambia(`/apuntar/${pos}`);
  };

  const b = llano(q.trim());
  const grupos = GRUPOS.filter((g) => !grupo || g === grupo)
    .map((g) => ({ g, l: EJERCICIOS.filter((e) => e.grupo === g && !puestos.has(e.id) && llano(`${g} ${e.nombre} ${NOMBRE_MODO[e.modo]}`).includes(b)) }))
    .filter((x) => x.l.length);
  return (
    <main className="pantalla">
      <Volver />
      <h1>{para === 'cambio' ? 'Hacer otro ejercicio' : 'Añadir ejercicio'}</h1>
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
            {l.map((e) => <button key={e.id} type="button" onClick={() => elige(e.id)}><Figura id={e.id} ancho={104} /><b>{e.nombre}</b><span className="suave" style={{ fontSize: 14 }}>{NOMBRE_MODO[e.modo]}</span></button>)}
          </div>
        </section>
      ))}
      {!grupos.length && <p style={{ marginTop: 20 }}>No hay ningún ejercicio que coincida.</p>}
      <div style={{ height: 'calc(var(--abajo) + 30px)' }} />
    </main>
  );
};
