import { useState } from 'react';
import { borrarRegistro, useEstado } from '../almacen';
import { color, ejercicio } from '../catalogo';
import { MESES, aDia, cumplidos, deDia, fechaLarga, hoy, lunes, mayus, mitades, num, objetivo, ordena, planDe, ritmo, sumaDias, textoSeries, tiempo, volumen } from '../calculo';
import { cambia, ir } from '../ruta';
import type { Carrera, Fuerza, Registro } from '../tipos';
import { Confirmar, Dialogo, Figura, Nav } from '../ui';

const Flecha = ({ d, nombre, clic, off }: { d: string; nombre: string; clic: () => void; off?: boolean }) => (
  <button type="button" aria-label={nombre} onClick={clic} disabled={off} style={{ width: 44, height: 44 }}><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="3" /></svg></button>
);

export const Historial = ({ fecha }: { fecha?: string | undefined }) => {
  const { registros, planes, rutina } = useEstado();
  const dia = hoy(), todos = ordena(registros);
  const sel = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : todos[todos.length - 1]?.fecha ?? dia;
  const [mes, ponMes] = useState(sel.slice(0, 7));
  const [anade, ponAnade] = useState(false);
  const [borra, ponBorra] = useState<Registro | null>(null);

  const d1 = deDia(`${mes}-01`);
  const mueve = (n: number) => ponMes(aDia(new Date(d1.getFullYear(), d1.getMonth() + n, 1, 12)).slice(0, 7));
  const porDia = agrupa(todos);
  const delMes = todos.filter((r) => r.fecha.startsWith(mes)).length;
  const ini = lunes(`${mes}-01`), primera = todos[0] ? lunes(todos[0].fecha) : null;
  const semanas: string[] = [];
  for (let l = ini; l.slice(0, 7) <= mes; l = sumaDias(l, 7)) semanas.push(l);
  /** Lo hecho y lo previsto cada semana, según el plan que había entonces. */
  const cuenta = (l: string) => {
    const plan = planDe(planes, l)?.entrenos;
    if (!plan || !objetivo(plan) || l > dia || !primera || l < primera) return null;
    const meta = objetivo(plan), hechos = cumplidos(plan, registros, l);
    return { texto: `${hechos}/${meta}`, entera: hechos >= meta };
  };
  const enteras = semanas.filter((l) => l.startsWith(mes) && cuenta(l)?.entera).length;
  const paraEseDia = planDe(planes, sel)?.entrenos ?? rutina;
  const elegidos = porDia.get(sel) ?? [];

  return (
    <main className="pantalla">
      <div className="fila entre">
        <h1 style={{ fontSize: 33 }}>{mayus(MESES[d1.getMonth()]!)} {d1.getFullYear()}</h1>
        <div style={{ display: 'flex', flex: 'none' }}><Flecha d="M14 3L6 11L14 19" nombre="Mes anterior" clic={() => mueve(-1)} /><Flecha d="M8 3L16 11L8 19" nombre="Mes siguiente" clic={() => mueve(1)} off={mes >= dia.slice(0, 7)} /></div>
      </div>
      <p style={{ marginTop: 4 }}><b>{delMes === 1 ? '1 entrenamiento' : `${delMes} entrenamientos`}</b>{enteras ? `, ${enteras === 1 ? '1 semana completa' : `${enteras} semanas completas`}` : ''}.</p>

      <div className="mes" style={{ marginTop: 14 }}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D', ''].map((x, i) => <span key={i} className="suave" style={{ fontSize: 14 }}>{x}</span>)}
        {semanas.flatMap((l) => [
          ...Array.from({ length: 7 }, (_, i) => {
            const f = sumaDias(l, i), r = porDia.get(f) ?? [];
            if (!f.startsWith(mes)) return <span key={f} />;
            const a = r[0] && color(r[0].color), b = r[1] && color(r[1].color);
            return (
              <button key={f} type="button" disabled={f > dia} aria-pressed={f === sel} aria-label={`${fechaLarga(f)}${r.length ? `: ${r.map((x) => x.nombre).join(' y ')}` : ''}`} className={`${r.length ? '' : 'vacio'} ${f === dia ? 'hoy' : ''}`}
                style={a ? { color: a.tinta, background: b ? `linear-gradient(135deg, ${a.fondo} 50%, ${b.fondo} 50%)` : a.fondo } : undefined}
                onClick={() => cambia(`/historial/${f}`)}>
                {deDia(f).getDate()}{a && <small>{r.length > 1 ? `${r.length} veces` : r[0]!.nombre.split(' ')[0]}</small>}
              </button>
            );
          }),
          <span key={`${l}t`} className="cuenta" style={cuenta(l)?.entera ? { color: 'var(--tinta)', fontWeight: 800 } : undefined}>{cuenta(l)?.texto}</span>,
        ])}
      </div>
      <p className="suave chico" style={{ marginTop: 10 }}>A la derecha, cuántos entrenamientos de tu rutina hiciste cada semana.</p>

      {elegidos.map((r) => (
        <section key={r.id} style={{ marginTop: 22, borderTop: `8px solid ${color(r.color).fondo}`, paddingTop: 14 }}>
          <p className="suave">{fechaLarga(r.fecha)}</p>
          <h2 style={{ fontSize: 28 }}>{r.nombre}</h2>
          {r.tipo === 'fuerza' ? <DetalleFuerza r={r} /> : <DetalleCarrera r={r} />}
          <div className="fila entre">
            <button type="button" className="enlace" onClick={() => ir(r.tipo === 'fuerza' ? `/editar/${r.id}` : `/carrera/${r.id}`)}>Corregir</button>
            <button type="button" className="enlace" onClick={() => ponBorra(r)}>Borrar</button>
          </div>
        </section>
      ))}
      {!elegidos.length && (
        <section style={{ marginTop: 22, borderTop: '8px solid var(--linea)', paddingTop: 14 }}>
          <p className="suave">{fechaLarga(sel)}</p>
          <h2 style={{ fontSize: 28 }}>{todos.length ? 'Sin entrenamiento' : 'Aún no hay nada'}</h2>
          <p style={{ marginTop: 6 }}>{todos.length ? 'Si entrenaste y no lo apuntaste, puedes añadirlo ahora.' : 'Cuando termines tu primer entrenamiento, aparecerá aquí.'}</p>
        </section>
      )}
      <button type="button" className="boton hueco" style={{ marginTop: 14 }} onClick={() => ponAnade(true)}>Añadir {elegidos.length ? 'otro' : 'un entrenamiento'} este día</button>
      <Nav en="historial" />

      {anade && (
        <Dialogo titulo={fechaLarga(sel)} cerrar={() => ponAnade(false)}>
          <p style={{ margin: '6px 0 12px' }}>¿Qué hiciste?</p>
          <div style={{ display: 'grid', gap: 8 }}>
            {paraEseDia.map((e) => <button key={e.id} type="button" className="boton" style={{ background: color(e.color).fondo, borderColor: color(e.color).fondo, color: color(e.color).tinta }} onClick={() => { ponAnade(false); ir(e.tipo === 'fuerza' ? `/editar/nuevo/${encodeURIComponent(e.id)}/${sel}` : `/carrera/nueva/${sel}/${encodeURIComponent(e.id)}`); }}>{e.nombre}</button>)}
            <button type="button" className="boton" onClick={() => ponAnade(false)}>Cancelar</button>
          </div>
        </Dialogo>
      )}
      {borra && <Confirmar titulo="¿Borrar este entrenamiento?" texto={`${borra.nombre}, ${fechaLarga(borra.fecha).toLowerCase()}. No se puede deshacer.`} accion="Borrar" no={() => ponBorra(null)} si={() => { void borrarRegistro(borra.id); ponBorra(null); }} />}
    </main>
  );
};

const agrupa = (l: Registro[]) => {
  const m = new Map<string, Registro[]>();
  for (const r of l) m.set(r.fecha, [...(m.get(r.fecha) ?? []), r]);
  return m;
};

const DetalleFuerza = ({ r }: { r: Fuerza }) => (
  <>
    <p style={{ margin: '6px 0 12px' }}>{r.minutos ? `${r.minutos} minutos y ` : ''}{num(Math.round(volumen(r.ejercicios)))} kg en total.{r.nota && <><br />Nota: {r.nota}</>}</p>
    {r.ejercicios.map((h, i) => {
      const e = ejercicio(h.ejercicio);
      return <a key={i} href={`#/progreso/fuerza/${e.id}`} className="fila" style={{ gap: 12, minHeight: 66, borderTop: '1px solid var(--linea)', textDecoration: 'none' }}><Figura id={e.id} ancho={62} /><div className="crece"><b style={{ fontSize: 17 }}>{e.nombre}</b><p className="suave chico">{textoSeries(e, h.series)}</p></div></a>;
    })}
  </>
);

const DetalleCarrera = ({ r }: { r: Carrera }) => {
  const media = ritmo(r), m = mitades(r.parciales), min = Math.min(...r.parciales), rango = Math.max(...r.parciales) - min || 1;
  return (
    <>
      <div className="fila entre" style={{ alignItems: 'flex-end', margin: '8px 0 12px' }}>
        <p className="gigante" style={{ fontSize: 60, fontStretch: '100%' }}>{tiempo(media)}<small> /km</small></p>
        <p style={{ textAlign: 'right' }}><b>{num(r.km)} km</b> en <b>{tiempo(r.segundos)}</b>{r.pulsaciones ? <><br /><b>{r.pulsaciones}</b> pulsaciones</> : null}</p>
      </div>
      {r.parciales.map((s, i) => <div key={i} className="km"><span>km {i + 1}</span><i style={{ width: `${66 - (30 * (s - min)) / rango}%`, background: s <= media ? 'var(--azul)' : 'var(--linea)' }} /><b>{tiempo(s)}</b></div>)}
      {m && <p style={{ marginTop: 8 }}>Primera mitad a <b>{tiempo(m[0])}</b>, segunda a <b>{tiempo(m[1])}</b>.</p>}
      {r.nota && <p style={{ marginTop: 8 }}>Nota: {r.nota}</p>}
    </>
  );
};
