import { useEffect, useState } from 'react';
import { ponEncurso, useEstado } from '../almacen';
import { color, ejercicio } from '../catalogo';
import { textoSeries, totalSeries } from '../calculo';
import { cambia, ir } from '../ruta';
import { Confirmar, Figura, Volver } from '../ui';

/** Todos los ejercicios del entrenamiento en curso. */
export const Lista = () => {
  const { encurso: s } = useEstado();
  const [descarta, pon] = useState(false);
  useEffect(() => { if (!s) cambia('/'); }, [s]);
  if (!s) return null;
  const c = color(s.color), hay = totalSeries(s.ejercicios) > 0;
  return (
    <main className="pantalla" style={{ borderTop: `calc(var(--arriba) + 10px) solid ${c.fondo}`, paddingTop: 14 }}>
      <Volver />
      <h1>{s.nombre}</h1>
      <p style={{ margin: '6px 0 14px' }}>Hazlos en el orden que quieras.</p>
      <div className="caja">
        {s.ejercicios.map((h, i) => {
          const e = ejercicio(h.ejercicio);
          return (
            <a key={i} href={`#/apuntar/${i}`} className="fila" style={{ minHeight: 70, gap: 12, textDecoration: 'none' }}>
              <Figura id={e.id} ancho={66} />
              <span className="crece"><b style={{ fontSize: 17, display: 'block' }}>{e.nombre}</b><span className="suave chico">{h.series.length ? textoSeries(e, h.series) : 'Sin empezar'}</span></span>
              {h.series.length > 0 && <svg width="24" height="24" viewBox="0 0 28 28" role="img" aria-label="Con series"><path d="M5 14L12 21L24 7" fill="none" stroke={c.fondo} strokeWidth="5" /></svg>}
            </a>
          );
        })}
      </div>
      <button type="button" className="boton hueco" style={{ marginTop: 14 }} onClick={() => ir('/biblioteca/sesion')}>Añadir ejercicio</button>
      <button type="button" className="enlace" style={{ alignSelf: 'center', marginTop: 8 }} onClick={() => pon(true)}>Descartar entrenamiento</button>
      <div className="hueco-pie" />
      <div className="pie"><button type="button" className="boton lleno" disabled={!hay} onClick={() => ir('/resumen')}>Terminar</button></div>
      {descarta && <Confirmar titulo="¿Descartar este entrenamiento?" texto={hay ? 'Se borrarán las series que has apuntado hoy. No se puede deshacer.' : 'No has apuntado ninguna serie.'} accion="Descartar" no={() => pon(false)} si={() => { void ponEncurso(null); cambia('/'); }} />}
    </main>
  );
};
