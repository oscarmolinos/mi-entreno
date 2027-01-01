import { useEffect, useState } from 'react';
import { borrarRegistro, guardarRegistro, lee, nuevaSesion, ponEncurso, terminar, useEstado } from '../almacen';
import { color, ejercicio } from '../catalogo';
import { anterior, buscaEntreno, deDia, fechaLarga, num, records, textoSerie, totalSeries, ultimaVez, volumen } from '../calculo';
import { cambia, volver } from '../ruta';
import { cambiaReps, conPeso, escalon, serieInicial } from '../series';
import type { Fuerza, Serie } from '../tipos';
import { Confirmar, Figura, Paso, Volver, unidad } from '../ui';

/** Lista de ejercicios con sus series, que se tocan para corregirlas. */
const Series = ({ s, pon }: { s: Fuerza; pon: (s: Fuerza) => void }) => {
  const { registros, ajustes: a } = useEstado();
  const [ab, abre] = useState<[number, number] | null>(null);
  const con = (i: number, series: Serie[]) => pon({ ...s, ejercicios: s.ejercicios.map((h, j) => (j === i ? { ...h, series } : h)) });
  return (
    <div className="caja">
      {s.ejercicios.map((h, i) => {
        const e = ejercicio(h.ejercicio), abierta = ab?.[0] === i ? h.series[ab[1]] : undefined;
        const cam = (x: Serie) => con(i, h.series.map((y, j) => (j === ab![1] ? x : y)));
        return (
          <div key={i} style={{ display: 'flex', gap: 12, padding: '10px 0' }}>
            <Figura id={e.id} ancho={66} />
            <div className="crece">
              <b style={{ fontSize: 17 }}>{e.nombre}</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {h.series.map((x, j) => <button key={j} type="button" className="serie" style={{ fontStretch: '92%' }} aria-pressed={ab?.[0] === i && ab[1] === j} onClick={() => abre(ab?.[0] === i && ab[1] === j ? null : [i, j])}>{textoSerie(e, x)}</button>)}
                <button type="button" className="serie mas" aria-label={`Añadir serie a ${e.nombre}`} onClick={() => { con(i, [...h.series, h.series[h.series.length - 1] ?? ultimaVez(registros, e.id, s)?.series[0] ?? serieInicial(e, a)]); abre([i, h.series.length]); }}>+</button>
              </div>
              {abierta && (
                <div>
                  {conPeso(e) && <Paso clase="menor" nombre={unidad(e) === 'kg' ? 'Kilos' : unidad(e)} valor={num(abierta.kg)} menos={() => cam(escalon(e, a, abierta, -1))} mas={() => cam(escalon(e, a, abierta, 1))} />}
                  <Paso clase="menor" nombre={e.modo === 'tiempo' ? 'Segundos' : 'Repet.'} valor={abierta.reps} menos={() => cam(cambiaReps(e, abierta, -1))} mas={() => cam(cambiaReps(e, abierta, 1))} />
                  <div className="fila">
                    <button type="button" className="boton" style={{ minHeight: 48, fontSize: 16 }} onClick={() => { con(i, h.series.filter((_, j) => j !== ab![1])); abre(null); }}>Borrar serie</button>
                    <button type="button" className="boton" style={{ minHeight: 48, fontSize: 16, background: 'var(--tinta)', color: '#fff' }} onClick={() => abre(null)}>Listo</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Nota = ({ v, pon }: { v: string; pon: (s: string) => void }) => (
  <label className="campo" style={{ marginTop: 18 }}>Nota<textarea rows={2} value={v} maxLength={1000} placeholder="Cómo te has encontrado, molestias…" onChange={(x) => pon(x.target.value)} /></label>
);

export const Resumen = () => {
  const { encurso: s, registros } = useEstado();
  useEffect(() => { if (!s) cambia('/'); }, [s]);
  if (!s) return null;
  const c = color(s.color), total = volumen(s.ejercicios), n = totalSeries(s.ejercicios), previo = anterior(registros, s);
  const d = previo ? Math.round(total - volumen(previo.ejercicios)) : 0, min = Math.round((s.ultima - s.inicio) / 60000);
  const rec = records(registros, s).slice(0, 4);
  return (
    <main className="pantalla" style={{ borderTop: `calc(var(--arriba) + 10px) solid ${c.fondo}`, paddingTop: 14 }}>
      <Volver si="/lista" />
      <h1>{s.nombre}</h1>
      <p className="gigante" style={{ fontSize: 64, fontStretch: '104%', marginTop: 14 }}>{num(Math.round(total))}<small> kg movidos</small></p>
      <p style={{ margin: '8px 0 16px', fontSize: 17 }}>
        {previo ? <><b>{d === 0 ? 'Los mismos kilos' : `${num(Math.abs(d))} kg ${d > 0 ? 'más' : 'menos'}`}</b> que la última vez. </> : 'Es el primero: a partir del siguiente podrás comparar. '}
        {n === 1 ? '1 serie' : `${n} series`}{min > 0 ? ` en ${min} minutos` : ''}.
      </p>
      {rec.length > 0 && (
        <div style={{ padding: '12px 14px', marginBottom: 16, background: c.fondo, color: c.tinta, fontSize: 17 }}>
          <b>{rec.length === 1 ? 'Récord' : 'Récords'}</b>
          {rec.map((r) => <p key={r.ejercicio.id}>{r.ejercicio.nombre}: {textoSerie(r.ejercicio, r.serie)}</p>)}
        </div>
      )}
      <p className="suave chico" style={{ marginBottom: 8 }}>Toca una serie para corregirla o borrarla.</p>
      <Series s={s} pon={(x) => void ponEncurso(x)} />
      <Nota v={s.nota} pon={(nota) => void ponEncurso({ ...s, nota })} />
      <div className="hueco-pie" />
      <div className="pie">
        <button type="button" className="boton lleno" disabled={!n} style={{ background: c.fondo, borderColor: c.fondo, color: c.tinta }} onClick={() => { const f = s.fecha; void terminar(s); cambia(`/historial/${f}`); }}>Guardar entrenamiento</button>
      </div>
    </main>
  );
};

/** Corregir un entrenamiento del historial o añadir uno que no se apuntó en su día. */
export const Editar = ({ id, entreno, fecha }: { id: string; entreno?: string | undefined; fecha?: string | undefined }) => {
  const [s, pon] = useState<Fuerza | null>(() => {
    if (id !== 'nuevo') return lee().registros.find((r): r is Fuerza => r.id === id && r.tipo === 'fuerza') ?? null;
    const e = buscaEntreno(lee().planes, entreno);
    return e && fecha ? nuevaSesion(e, fecha, deDia(fecha).getTime()) : null;
  });
  const [borra, ponBorra] = useState(false);
  useEffect(() => { if (!s) cambia('/historial'); }, [s]);
  if (!s) return null;
  const c = color(s.color), n = totalSeries(s.ejercicios), atras = `/historial/${s.fecha}`;
  return (
    <main className="pantalla" style={{ borderTop: `calc(var(--arriba) + 10px) solid ${c.fondo}`, paddingTop: 14 }}>
      <Volver si={atras} />
      <p className="suave">{fechaLarga(s.fecha)}</p>
      <h1>{s.nombre}</h1>
      <p style={{ margin: '8px 0 14px' }}>{id === 'nuevo' ? 'Pulsa + en cada ejercicio que hiciste. Los que dejes vacíos no se guardan.' : 'Toca una serie para corregirla o borrarla.'}</p>
      <Series s={s} pon={pon} />
      <Nota v={s.nota} pon={(nota) => pon({ ...s, nota })} />
      {id !== 'nuevo' && <button type="button" className="enlace" style={{ alignSelf: 'center', marginTop: 10 }} onClick={() => ponBorra(true)}>Borrar entrenamiento</button>}
      <div className="hueco-pie" />
      <div className="pie"><button type="button" className="boton lleno" disabled={!n} onClick={() => { void guardarRegistro(s); volver(atras); }}>{id === 'nuevo' ? 'Guardar entrenamiento' : 'Guardar cambios'}</button></div>
      {borra && <Confirmar titulo="¿Borrar este entrenamiento?" texto={`${s.nombre}, ${fechaLarga(s.fecha).toLowerCase()}. No se puede deshacer.`} accion="Borrar" no={() => ponBorra(false)} si={() => { void borrarRegistro(s.id); volver(atras); }} />}
    </main>
  );
};
