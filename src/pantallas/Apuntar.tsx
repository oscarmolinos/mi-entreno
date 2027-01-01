import { useEffect, useRef, useState } from 'react';
import { ponAjustes, ponEncurso, useEstado } from '../almacen';
import { DISCO, color, ejercicio } from '../catalogo';
import { discosDe, listaPlacas, num, pesoBarra, pesoDiscos, placaCercana, placasDe, textoSerie, textoSeries, ultimaVez } from '../calculo';
import { cambia, ir } from '../ruta';
import { cambiaReps, conPeso, escalon, serieInicial } from '../series';
import type { Ajustes, Ejercicio, Fuerza, Serie } from '../tipos';
import { Barra, Dialogo, Discos, Figura, Paso, unidad } from '../ui';

interface PropsPeso { e: Ejercicio; a: Ajustes; s: Serie; pon: (s: Serie) => void; tono: string }

const PesoDiscos = ({ e, a, s, pon }: PropsPeso) => {
  const d = discosDe(s, e, a);
  const con = (x: number[]) => pon({ ...s, discos: x, kg: pesoDiscos(e, a, x) });
  const barra = pesoBarra(e, a);
  const quitar = <button type="button" className="enlace" disabled={!d.length} onClick={() => con(d.slice(0, -1))}>Quitar disco</button>;
  const anade = (x: number) => { if (d.length < 8) con([...d, x].sort((m, n) => n - m)); };

  if (e.modo === 'lastre') {
    const grande = e.id === 'dominadas';
    return (
      <>
        <div style={{ position: 'relative', height: 270, margin: '8px -20px 0', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', right: grande ? -76 : 4, top: grande ? 0 : 40 }}><Figura id={grande ? 'colgado' : e.id} ancho={grande ? 324 : 200} /></div>
          <svg width="130" height="130" viewBox="-65 -65 130 130" aria-hidden="true" style={{ position: 'absolute', right: grande ? 21 : 200, top: grande ? 143 : 140 }}>
            {d.map((x, i) => <circle key={i} cx={i * 4} cy={i * 2} r={(DISCO[x]?.radio ?? 30) * 0.9} fill={DISCO[x]?.color} stroke="#DEE3E7" strokeWidth="2" />)}
            {d.length > 0 && <circle cx={(d.length - 1) * 4} cy={(d.length - 1) * 2} r="5" fill="#DEE3E7" />}
          </svg>
          <div style={{ position: 'absolute', left: 20, top: grande ? 48 : 0 }}>
            <p className="gigante" style={{ fontSize: 54, fontStretch: '90%' }}>+{num(s.kg)}</p>
            <p style={{ fontSize: 18, fontWeight: 600 }}>{unidad(e)}</p>
            {quitar}
          </div>
        </div>
        <Discos hay={a.discos} pon={anade} />
      </>
    );
  }
  return (
    <>
      <div className="fila entre" style={{ marginTop: 14, alignItems: 'baseline' }}><p className="gigante">{num(s.kg)}<small> kg</small></p>{quitar}</div>
      <Barra discos={d.map((x) => DISCO[x] ?? DISCO[5]!)} />
      <p className="suave chico">{barra ? `Barra de ${num(barra)} kg. Toca los discos de cada lado` : 'Solo cuentan los discos. Toca los de cada lado'}</p>
      <Discos hay={a.discos} pon={anade} />
    </>
  );
};

const PesoPlacas = ({ e, a, s, pon, tono, reps }: PropsPeso & { reps: React.ReactNode }) => {
  const [edita, ponEdita] = useState(false);
  const p = placasDe(e.id, a), l = listaPlacas(p), i = placaCercana(l, s.kg);
  const r = useRef<HTMLDivElement>(null);
  // Si la máquina no tiene esa placa (se ha cambiado su lista), se coge la más cercana.
  useEffect(() => { if (l[i] !== undefined && l[i] !== s.kg) pon({ ...s, kg: l[i]! }); });
  useEffect(() => {
    const c = r.current, b = c?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (c && b && (b.offsetTop - c.offsetTop < c.scrollTop || b.offsetTop - c.offsetTop + b.offsetHeight > c.scrollTop + c.clientHeight)) c.scrollTop = b.offsetTop - c.offsetTop - c.clientHeight / 2;
  }, [i]);
  const maq = (x: Partial<typeof p>) => void ponAjustes({ maquinas: { ...a.maquinas, [e.id]: { ...p, ...x } } });
  return (
    <div style={{ display: 'flex', gap: 14, marginTop: 16 }}>
      <div className="placas" ref={r}>
        {l.map((k, j) => <button key={k} type="button" aria-pressed={j === i} aria-label={`${num(k)} kilos`} onClick={() => pon({ ...s, kg: k })} style={{ background: j <= i ? tono : undefined }}>{num(k)}</button>)}
      </div>
      <div className="crece">
        <p className="gigante" style={num(s.kg).length > 3 ? { fontSize: 46, fontStretch: '80%' } : { fontSize: 60, fontStretch: '95%' }}>{num(s.kg)}<small> kg</small></p>
        <div className="fila" style={{ margin: '10px 0 2px' }}>
          <button type="button" className="boton" style={{ minHeight: 52, fontSize: 26 }} disabled={i <= 0} aria-label="Una placa menos" onClick={() => pon(escalon(e, a, s, -1))}>−</button>
          <button type="button" className="boton" style={{ minHeight: 52, fontSize: 26 }} disabled={i >= l.length - 1} aria-label="Una placa más" onClick={() => pon(escalon(e, a, s, 1))}>+</button>
        </div>
        <button type="button" className="enlace chico" onClick={() => ponEdita(true)}>Placas de esta máquina</button>
        <div style={{ borderTop: '2px solid', marginTop: 6, paddingTop: 12 }}>{reps}</div>
      </div>
      {edita && (
        <Dialogo titulo="Placas de esta máquina" cerrar={() => ponEdita(false)}>
          <p style={{ margin: '6px 0 10px' }}>Mira los números de la máquina. Solo cambia {e.nombre.toLowerCase()}.</p>
          <div className="caja">
            <Paso clase="menor" nombre="Primera placa" valor={num(p.primera)} menos={() => maq({ primera: Math.max(1.25, p.primera - 1.25) })} mas={() => maq({ primera: Math.min(p.ultima, p.primera + 1.25) })} />
            <Paso clase="menor" nombre="Última placa" valor={num(p.ultima)} menos={() => maq({ ultima: Math.max(p.primera, p.ultima - 2.5) })} mas={() => maq({ ultima: Math.min(250, p.ultima + 2.5) })} />
            <Paso clase="menor" nombre="Suben de" valor={num(p.salto)} menos={() => maq({ salto: Math.max(1.25, p.salto - 1.25) })} mas={() => maq({ salto: Math.min(20, p.salto + 1.25) })} />
          </div>
          <button type="button" className="boton lleno" style={{ marginTop: 16 }} onClick={() => ponEdita(false)}>Listo</button>
        </Dialogo>
      )}
    </div>
  );
};

export const Apuntar = ({ i }: { i: number }) => {
  const { encurso } = useEstado();
  const h = encurso?.ejercicios[i];
  useEffect(() => { if (!encurso) cambia('/'); else if (!h) cambia('/lista'); }, [encurso, h]);
  return encurso && h ? <Ejercitar key={`${encurso.id}-${i}-${h.ejercicio}`} sesion={encurso} i={i} /> : null;
};

const Ejercitar = ({ sesion, i }: { sesion: Fuerza; i: number }) => {
  const { registros, ajustes: a } = useEstado();
  const h = sesion.ejercicios[i]!, e = ejercicio(h.ejercicio), c = color(sesion.color), n = sesion.ejercicios.length;
  const antes = ultimaVez(registros, e.id, sesion);
  const [s, pon] = useState<Serie>(() => h.series[h.series.length - 1] ?? antes?.series[0] ?? serieInicial(e, a));
  const [ed, edita] = useState<number | null>(null);

  const guarda = (series: Serie[]) =>
    void ponEncurso({ ...sesion, ultima: Date.now(), ejercicios: sesion.ejercicios.map((x, j) => (j === i ? { ...x, series } : x)) });
  const guardar = () => {
    guarda(ed === null ? [...h.series, s] : h.series.map((x, j) => (j === ed ? s : x)));
    edita(null);
  };
  const borrar = () => { guarda(h.series.filter((_, j) => j !== ed)); edita(null); };

  const tono = c.fondo === '#F2B705' ? '#B58600' : c.fondo;
  const p: PropsPeso = { e, a, s, pon, tono };
  const reps = (clase: string) => (
    <Paso clase={clase} nombre={e.modo === 'tiempo' ? 'Segundos' : 'Repeticiones'} valor={s.reps} tope={s.reps <= 1 ? 'min' : undefined} menos={() => pon(cambiaReps(e, s, -1))} mas={() => pon(cambiaReps(e, s, 1))} />
  );

  return (
    <main className="pantalla" style={{ borderTop: `calc(var(--arriba) + 10px) solid ${c.fondo}`, paddingTop: 10 }}>
      <div className="fila entre" style={{ alignItems: 'flex-start' }}>
        <div className="crece">
          <a href="#/lista" className="enlace chico" style={{ fontWeight: 500 }}>Ejercicio {i + 1} de {n}</a>
          <h1 style={{ fontSize: 31 }}>{e.nombre}</h1>
          <p style={{ marginTop: 5 }}>{antes ? <>La última vez: <b>{textoSeries(e, antes.series)}</b></> : 'Es la primera vez que lo apuntas'}</p>
        </div>
        {!(e.modo === 'lastre') && <Figura id={e.id} ancho={116} />}
      </div>

      {(e.modo === 'discos' || e.modo === 'lastre') && <PesoDiscos {...p} />}
      {e.modo === 'placas' && <PesoPlacas {...p} reps={reps('alto')} />}
      {e.modo === 'mancuernas' && (
        <>
          <p className="gigante" style={{ marginTop: 18 }}>{num(s.kg)}<small> kg por mano</small></p>
          <Mancuerna kg={s.kg} tono={tono} />
        </>
      )}
      {!conPeso(e) && <div style={{ display: 'flex', justifyContent: 'center', padding: '24px 0' }}><Figura id={e.id} ancho={260} /></div>}

      {e.modo !== 'placas' && (
        <div className="caja" style={{ marginTop: 14 }}>
          {e.modo === 'mancuernas' && <Paso nombre="Peso" valor={num(s.kg)} tope={s.kg <= 0 ? 'min' : undefined} menos={() => pon(escalon(e, a, s, -1))} mas={() => pon(escalon(e, a, s, 1))} />}
          {reps('')}
        </div>
      )}

      <div className="series">
        {h.series.map((x, j) => (
          <button key={j} type="button" className="serie" aria-pressed={j === ed} aria-label={`Corregir la serie ${j + 1}: ${textoSerie(e, x)}`} onClick={() => { if (j === ed) edita(null); else { edita(j); pon(x); } }}>
            <small>{j + 1}.ª</small> {textoSerie(e, x)}
          </button>
        ))}
        {!h.series.length && <p className="suave" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>Aún no hay series</p>}
      </div>

      <div className="pie">
        <div className="fila">
          {ed !== null && <button type="button" className="boton" style={{ width: 104, minHeight: 58, flex: 'none' }} onClick={borrar}>Borrar</button>}
          <button type="button" className="boton lleno" onClick={guardar}>{ed !== null ? `Cambiar serie ${ed + 1}` : `Guardar serie ${h.series.length + 1}`}</button>
        </div>
        <div className="fila entre">
          <button type="button" className="enlace" onClick={() => ir(`/biblioteca/cambio/${i}`)}>Hacer otro</button>
          <button type="button" className="enlace" onClick={() => ir('/resumen')}>Terminar</button>
          {i < n - 1 ? <button type="button" className="enlace" onClick={() => { cambia(`/apuntar/${i + 1}`); scrollTo(0, 0); }}>Siguiente</button> : <a className="enlace" href="#/lista">Ver todos</a>}
        </div>
      </div>
    </main>
  );
};

const Mancuerna = ({ kg, tono }: { kg: number; tono: string }) => {
  const t = Math.min(40, kg), g = (x: number, y: number, c: string) => <i style={{ width: x, height: y, background: c, borderRadius: 4, flex: 'none' }} />;
  return (
    <div aria-hidden="true" style={{ height: 124, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      {g(12 + t * 0.35, 40 + t * 1.2, 'var(--gris)')}{g(16 + t * 0.5, 56 + t * 1.5, tono)}{g(104, 15, 'var(--linea)')}{g(16 + t * 0.5, 56 + t * 1.5, tono)}{g(12 + t * 0.35, 40 + t * 1.2, 'var(--gris)')}
    </div>
  );
};
