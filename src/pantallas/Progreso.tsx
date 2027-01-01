import { useMemo, useState } from 'react';
import { useEstado } from '../almacen';
import { COLOR_GRUPO, color, ejercicio } from '../catalogo';
import { discosDe, fechaLarga, hoy, num, ordena, pesoBarra, redondea, ritmo, textoSerie, tiempo, volumen } from '../calculo';
import { Filas, Grafica } from '../Grafica';
import { PERIODOS, constancia, diasDe, duracion, esCarrera, esFuerza, evolucion, fechaConAnio, fechaCorta, inicioDe, marcas, marcasCarrera, mesCorto, metricasDe, nombreMetrica, porDiaSemana, resume, resumenes, seriesPorGrupo, sumas, textoCambio, unidadMetrica, type Cada, type Metrica, type Periodo, type Punto } from '../progreso';
import { cambia } from '../ruta';
import type { Carrera, Fuerza } from '../tipos';
import { Dialogo, Figura, Nav } from '../ui';

/** Tonos que se distinguen bien sobre el fondo; el amarillo de los discos es demasiado claro para una línea. */
const TONO = ['#C8202C', '#1E7A46', '#8A6500', '#1450A8', '#7A3E9D', '#14171A'];
const CADA: Record<Cada, string> = { dia: 'Cada marca es un día.', semana: 'Lo mejor de cada semana.', mes: 'Lo mejor de cada mes.', trimestre: 'Lo mejor de cada trimestre.' };
const cuando = (s: string, c: Cada) => (c === 'semana' ? `Semana del ${fechaCorta(s)}` : c === 'mes' ? mesCorto(s) : c === 'trimestre' ? `${mesCorto(s)} y 2 meses más` : fechaCorta(s));

// Se recuerdan mientras la app está abierta.
let periodoElegido: Periodo = '3m';
let metricaElegida: Metrica = 'peso';

const Tramo = <T extends string>({ de, en, pon, nombre }: { de: readonly (readonly [T, string, ...unknown[]])[]; en: T; pon: (x: T) => void; nombre: string }) => (
  <div className="tramo" role="group" aria-label={nombre}>{de.map(([id, n]) => <button key={id} type="button" aria-pressed={id === en} onClick={() => pon(id)}>{n}</button>)}</div>
);

const Nada = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => <div style={{ marginTop: 28 }}><h2>{titulo}</h2><p style={{ marginTop: 6, fontSize: 17, lineHeight: 1.45 }}>{children}</p></div>;

export const Progreso = ({ ver, id }: { ver?: string | undefined; id?: string | undefined }) => {
  const { registros } = useEstado();
  const [p, ponP] = useState(periodoElegido);
  const fuerza = useMemo(() => registros.filter(esFuerza), [registros]), carreras = useMemo(() => registros.filter(esCarrera), [registros]);
  const en = ver === 'correr' || ver === 'semanas' || ver === 'fuerza' ? ver : !fuerza.length && carreras.length ? 'correr' : 'fuerza';
  const dia = hoy();
  return (
    <main className="pantalla">
      <h1>Progreso</h1>
      <div style={{ display: 'grid', gap: 8, margin: '14px 0 0' }}>
        <Tramo nombre="Qué ver" de={[['fuerza', 'Fuerza'], ['correr', 'Correr'], ['semanas', 'Constancia']] as const} en={en} pon={(x) => cambia(`/progreso/${x}`)} />
        <Tramo nombre="Periodo" de={PERIODOS} en={p} pon={(x) => { periodoElegido = x; ponP(x); }} />
      </div>
      {en === 'fuerza' && <VerFuerza key={p} l={fuerza} p={p} dia={dia} id={id} />}
      {en === 'correr' && <VerCorrer key={p} l={carreras} p={p} dia={dia} />}
      {en === 'semanas' && <VerSemanas p={p} dia={dia} />}
      <Nav en="progreso" />
    </main>
  );
};

// ---------- fuerza ----------

const VerFuerza = ({ l, p, dia, id }: { l: Fuerza[]; p: Periodo; dia: string; id?: string | undefined }) => {
  const { ajustes } = useEstado();
  const [elige, ponElige] = useState(false);
  const [m, ponM] = useState(metricaElegida);
  const primero = useMemo(() => ordena(l)[0]?.fecha ?? dia, [l, dia]), desde = inicioDe(p, dia, primero);
  const todos = useMemo(() => resumenes(l, '', dia), [l, dia]), res = useMemo(() => resumenes(l, desde, dia), [l, desde, dia]);
  const kilos = useMemo(() => sumas(l.filter((r) => r.fecha >= desde).map((r) => ({ fecha: r.fecha, y: volumen(r.ejercicios) })), desde < primero ? primero : desde, dia), [l, desde, primero, dia]);
  if (!l.length) return <Nada titulo="Aún no hay nada que comparar">Cuando guardes tu primer entrenamiento de fuerza, aquí verás el peso, los kilos movidos y los récords de cada ejercicio.</Nada>;

  const e = ejercicio(id && todos.some((r) => r.e.id === id) ? id : res[0]?.e.id ?? todos[0]!.e.id);
  const hay = metricasDe(e), metrica = hay.includes(m) ? m : hay[0]!, u = unidadMetrica(e, metrica), tono = TONO[COLOR_GRUPO[e.grupo]]!;
  const puntos = evolucion(l, e.id, metrica, desde), deDiscos = e.modo === 'discos' && metrica === 'peso';
  const { puntos: vista, cada } = resume(puntos, deDiscos ? 16 : metrica === 'kilos' || metrica === 'total' ? 26 : 40);
  const mejor = puntos.reduce<Punto | null>((a, b) => (!a || b.y > a.y ? b : a), null), dif = mejor ? redondea(mejor.y - puntos[0]!.y) : 0;
  const r = todos.find((x) => x.e.id === e.id)!, lista = marcas(e, diasDe(l, e.id).flatMap((d) => d.series)).slice(0, 6);
  const grupos = seriesPorGrupo(l, desde), barra = pesoBarra(e, ajustes);
  const valor = (q: Punto) => `${num(q.y)} ${u}`;

  return (
    <>
      <section style={{ marginTop: 20 }}>
        <div className="fila entre">
          <div className="crece"><h2 style={{ fontSize: 28 }}>{e.nombre}</h2><button type="button" className="enlace" onClick={() => ponElige(true)}>Cambiar ejercicio</button></div>
          <Figura id={e.id} ancho={96} />
        </div>
        <div style={{ height: 8 }} />
        <Tramo nombre="Medida" de={hay.map((x) => [x, nombreMetrica(e, x)] as const)} en={metrica} pon={(x) => { metricaElegida = x; ponM(x); }} />
        {mejor ? (
          <>
            <div className="fila entre" style={{ alignItems: 'flex-end', marginTop: 16 }}>
              <p className="gigante" style={{ fontSize: mejor.y >= 1000 ? 48 : 62, fontStretch: '100%' }}>{num(mejor.y)}<small> {u}</small></p>
              <p style={{ textAlign: 'right' }}>{dif > 0 ? <><b>+{num(dif)} {u}</b><br />desde el {fechaConAnio(puntos[0]!.fecha)}</> : <>Lo mejor<br />del periodo</>}</p>
            </div>
            <Grafica key={`${e.id}${metrica}`} tipo={deDiscos ? 'discos' : metrica === 'kilos' || metrica === 'total' ? 'barras' : 'linea'} puntos={vista} cada={cada} tono={tono} nombre={`${nombreMetrica(e, metrica)} en ${e.nombre}`}
              eje={num} dato={(q) => `${valor(q)}${q.serie && metrica !== 'reps' ? ` (${textoSerie(e, q.serie)})` : ''}`} discos={(q) => (q.serie ? discosDe(q.serie, e, ajustes) : [])}
              lee={(q) => <><b>{cada === 'mes' || cada === 'trimestre' ? fechaConAnio(q.fecha) : fechaCorta(q.fecha)}:</b> {valor(q)}{q.serie && metrica !== 'reps' && <span className="suave"> ({textoSerie(e, q.serie)})</span>}</>} />
            <p className="suave chico" style={{ marginTop: 2 }}>
              {puntos.length === 1 ? 'Con el próximo entrenamiento verás la evolución.' : `${CADA[cada]} Toca la gráfica para ver cada uno.`}
              {deDiscos && ` Son los discos de un lado${barra ? `, sin la barra de ${num(barra)} kg` : ''}.`}
              {metrica === 'rm' && ' Es el peso que podrías levantar una sola vez, calculado con tus series de 12 repeticiones o menos.'}
              {e.modo === 'mancuernas' && metrica !== 'kilos' && ' Kilos por mano.'}
            </p>
          </>
        ) : <p style={{ margin: '16px 0' }}>{puntos.length || metrica !== 'rm' ? 'No lo has hecho en este periodo.' : 'No hay series de 12 repeticiones o menos en este periodo.'} Prueba con un periodo más largo.</p>}
        {r.parado && <p className="aviso" style={{ marginTop: 12 }}>Llevas <b>{r.parado} semanas</b> sin superar tu mejor marca ({textoSerie(e, r.mejor)}).</p>}
      </section>

      <section className="seccion">
        <h2>{lista.length > 1 ? 'Tus mejores marcas' : 'Tu mejor marca'}</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{lista.map((s, i) => <span key={i} className="serie" style={{ display: 'grid', placeItems: 'center' }}>{textoSerie(e, s)}</span>)}</div>
        {lista.length > 1 && <p className="suave chico" style={{ marginTop: 8 }}>De siempre: lo más que has levantado con cada número de repeticiones.</p>}
      </section>

      <section className="seccion">
        <h2>Cómo va cada ejercicio</h2>
        {res.length ? (
          <div className="caja" style={{ marginTop: 10 }}>
            {res.map((x) => (
              <button key={x.e.id} type="button" className="fila" style={{ width: '100%', minHeight: 64, padding: '8px 0', gap: 12, textAlign: 'left' }} onClick={() => { cambia(`/progreso/fuerza/${x.e.id}`); scrollTo({ top: 0 }); }}>
                <Figura id={x.e.id} ancho={58} />
                <span className="crece"><b style={{ display: 'block', fontSize: 17, lineHeight: 1.15 }}>{x.e.nombre}</b><span className="suave chico">{textoCambio(x)}{x.parado ? <><br />{x.parado} semanas sin mejorar</> : null}</span></span>
                <b style={{ flex: 'none' }}>{x.cambio ? `+${x.cambio} %` : x.cambio === 0 ? '=' : ''}</b>
              </button>
            ))}
          </div>
        ) : <p style={{ marginTop: 6 }}>No hay entrenamientos de fuerza en este periodo.</p>}
        {res.length > 0 && <p className="suave chico" style={{ marginTop: 8 }}>De tu primer día del periodo a tu mejor serie. El tanto por ciento tiene en cuenta el peso y las repeticiones.</p>}
      </section>

      {res.length > 0 && (
        <>
          <section className="seccion">
            <h2>Kilos movidos en total</h2>
            <Grafica tipo="barras" puntos={kilos.puntos} cada={kilos.cada} tono="#14171A" nombre="Kilos movidos en total" eje={(y) => (y >= 1000 ? `${num(y / 1000)} t` : num(y))} dato={(q) => `${num(Math.round(q.y))} kg`} lee={(q) => <><b>{cuando(q.fecha, kilos.cada)}:</b> {num(Math.round(q.y))} kg</>} />
          </section>
          <section className="seccion">
            <h2 style={{ marginBottom: 12 }}>Series por músculo</h2>
            <Filas datos={grupos.map((g) => ({ nombre: g.grupo, n: g.n, texto: num(g.n) }))} />
          </section>
        </>
      )}

      {elige && (
        <Dialogo titulo="Elige un ejercicio" cerrar={() => ponElige(false)}>
          <div className="caja" style={{ margin: '12px 0' }}>
            {todos.map((x) => <button key={x.e.id} type="button" className="fila" aria-pressed={x.e.id === e.id} style={{ width: '100%', minHeight: 60, gap: 12, textAlign: 'left', background: x.e.id === e.id ? '#fff' : undefined }} onClick={() => { ponElige(false); cambia(`/progreso/fuerza/${x.e.id}`); }}><Figura id={x.e.id} ancho={56} fondo={x.e.id === e.id ? '#fff' : undefined} /><span><b>{x.e.nombre}</b><br /><span className="suave chico">{x.dias === 1 ? '1 día' : `${x.dias} días`}</span></span></button>)}
          </div>
          <button type="button" className="boton" onClick={() => ponElige(false)}>Cerrar</button>
        </Dialogo>
      )}
    </>
  );
};

// ---------- correr ----------

type Medida = 'km' | 'tiempo' | 'ritmo';
let medidaElegida: Medida = 'km';

const VerCorrer = ({ l, p, dia }: { l: Carrera[]; p: Periodo; dia: string }) => {
  const [m, ponM] = useState(medidaElegida);
  if (!l.length) return <Nada titulo="Aún no hay carreras">Apunta una con su distancia y su duración, y aquí verás tus kilómetros, tu tiempo y tu ritmo.</Nada>;
  const orden = ordena(l) as Carrera[], primero = orden[0]!.fecha, desde = inicioDe(p, dia, primero), de = orden.filter((c) => c.fecha >= desde);
  const km = de.reduce((t, c) => t + c.km, 0), seg = de.reduce((t, c) => t + c.segundos, 0), mm = marcasCarrera(l), tono = TONO[3]!;
  const ini = desde < primero ? primero : desde, enSeg = sumas(de.map((c) => ({ fecha: c.fecha, y: c.segundos })), ini, dia);
  // En horas si alguna columna pasa de dos; si no, en minutos.
  const enHoras = enSeg.puntos.some((x) => x.y > 7200), uno = enHoras ? 3600 : 60, tiempos = { ...enSeg, puntos: enSeg.puntos.map((x) => ({ ...x, y: x.y / uno })) };
  const s = m === 'km' ? sumas(de.map((c) => ({ fecha: c.fecha, y: c.km })), ini, dia) : tiempos;
  // Dos carreras el mismo día: cuenta la más rápida.
  const r = resume(de.map((c) => ({ fecha: c.fecha, y: -ritmo(c) })), 40), ritmos = r.puntos.map((x) => ({ fecha: x.fecha, y: -x.y }));
  const ficha = (nombre: string, c: Carrera | null, v: (c: Carrera) => string) => c && (
    <a key={nombre} href={`#/historial/${c.fecha}`} className="fila entre" style={{ minHeight: 62, textDecoration: 'none' }}><span><b style={{ fontSize: 17 }}>{nombre}</b><br /><span className="suave chico">{fechaLarga(c.fecha)} de {c.fecha.slice(0, 4)}</span></span><b style={{ fontSize: 22 }}>{v(c)}</b></a>
  );
  return (
    <>
      <div style={{ marginTop: 18 }}><Tramo nombre="Medida" de={[['km', 'Distancia'], ['tiempo', 'Duración'], ['ritmo', 'Ritmo']] as const} en={m} pon={(x) => { medidaElegida = x; ponM(x); }} /></div>
      {de.length ? (
        <>
          <div className="fila entre" style={{ alignItems: 'flex-end', marginTop: 16 }}>
            {m === 'tiempo' ? <p style={{ fontSize: 42, lineHeight: 1, fontWeight: 800 }}>{duracion(seg)}</p> : <p className="gigante" style={{ fontSize: 62, fontStretch: '100%' }}>{m === 'km' ? num(km) : tiempo(seg / km)}<small> {m === 'km' ? 'km' : '/km'}</small></p>}
            <p style={{ textAlign: 'right' }}>{m === 'ritmo' ? 'de media en' : 'en'}<br /><b>{de.length === 1 ? '1 carrera' : `${de.length} carreras`}</b></p>
          </div>
          {m === 'km' && <Grafica key="km" tipo="barras" puntos={s.puntos} cada={s.cada} tono={tono} nombre="Kilómetros" eje={num} dato={(q) => `${num(q.y)} km`} lee={(q) => <><b>{cuando(q.fecha, s.cada)}:</b> {num(q.y)} km</>} />}
          {m === 'tiempo' && <Grafica key="t" tipo="barras" puntos={s.puntos} cada={s.cada} tono={tono} nombre="Tiempo corriendo" eje={(y) => `${num(y)} ${enHoras ? 'h' : 'min'}`} dato={(q) => duracion(q.y * uno)} lee={(q) => <><b>{cuando(q.fecha, s.cada)}:</b> {duracion(q.y * uno)}</>} />}
          {m === 'ritmo' && <><Grafica key="r" tipo="linea" invertido puntos={ritmos} cada={r.cada} tono={tono} nombre="Ritmo por kilómetro" eje={tiempo} pasos={[1, 1.5, 3, 6, 10]} dato={(q) => `${tiempo(q.y)} por km`} lee={(q) => <><b>{r.cada === 'mes' || r.cada === 'trimestre' ? fechaConAnio(q.fecha) : fechaCorta(q.fecha)}:</b> {tiempo(q.y)} por km</>} /><p className="suave chico">{ritmos.length < 2 ? 'Con la próxima carrera verás la evolución.' : 'Más arriba es más rápido.'}{r.cada !== 'dia' ? ` ${CADA[r.cada]}` : ''}</p></>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 18, padding: '12px 0', borderTop: '2px solid', borderBottom: '2px solid' }}>
            {[['Por carrera', `${num(Math.round((km / de.length) * 10) / 10)} km`], ['Duración', duracion(seg / de.length)], ['Ritmo', `${tiempo(seg / km)}`]].map(([a, b]) => <p key={a} className="chico">{a}<br /><b style={{ fontSize: 20, whiteSpace: 'nowrap' }}>{b}</b></p>)}
          </div>
          <p className="suave chico" style={{ marginTop: 6 }}>Medias del periodo.</p>
        </>
      ) : <p style={{ margin: '18px 0' }}>No hay carreras en este periodo. Prueba con uno más largo.</p>}
      <section className="seccion">
        <h2 style={{ marginBottom: 10 }}>Tus mejores marcas</h2>
        <div className="caja">
          {ficha('La más larga', mm.larga, (c) => `${num(c.km)} km`)}
          {mm.cinco ? ficha('Mejor ritmo en 5 km o más', mm.cinco, (c) => tiempo(ritmo(c))) : ficha('Mejor ritmo', mm.rapida, (c) => tiempo(ritmo(c)))}
          {ficha('Mejor ritmo en 10 km o más', mm.diez, (c) => tiempo(ritmo(c)))}
        </div>
        <p className="suave chico" style={{ marginTop: 8 }}>De siempre. Toca una para ver esa carrera.</p>
      </section>
    </>
  );
};

// ---------- constancia ----------

const VerSemanas = ({ p, dia }: { p: Periodo; dia: string }) => {
  const { registros, planes } = useEstado();
  const [todas, ponTodas] = useState(false);
  const desde = inicioDe(p, dia, planes[0]?.desde ?? dia);
  const c = useMemo(() => constancia(planes, registros, desde, dia), [planes, registros, desde, dia]), dias = porDiaSemana(registros, desde);
  const l = [...c.semanas].reverse(), vista = todas ? l : l.slice(0, 8), max = Math.max(...dias), total = dias.reduce((a, b) => a + b, 0);
  if (!l.length) return <Nada titulo="Aún no hay semanas">Añade entrenamientos a tu rutina y aquí verás qué semanas los cumples todos.</Nada>;
  return (
    <>
      <div className="fila entre" style={{ alignItems: 'flex-end', marginTop: 18 }}>
        {c.cerradas ? <p className="gigante" style={{ fontSize: 62, fontStretch: '100%' }}>{c.completas}<small> de {c.cerradas} semanas</small></p> : <p style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.2 }}>Tu primera semana completa está por llegar</p>}
      </div>
      <p style={{ marginTop: 6, fontSize: 17 }}>{c.cerradas ? 'completas. ' : ''}{c.racha > 1 ? <>Llevas <b>{c.racha} seguidas</b>.</> : c.mejor > 1 ? <>Tu mejor racha son <b>{c.mejor} seguidas</b>.</> : null}{c.racha > 1 && c.mejor > c.racha ? ` Tu mejor racha: ${c.mejor}.` : ''}</p>

      <div style={{ display: 'grid', gap: 6, marginTop: 16 }}>
        {vista.map((s) => (
          <div key={s.lunes} className="fila" style={{ gap: 4 }}>
            <span style={{ width: 62, flex: 'none', fontSize: 15 }}>{s.estado === 'curso' ? 'Esta' : fechaCorta(s.lunes)}</span>
            {s.filas.map((f) => {
              const k = color(f.entreno.color), nombre = f.entreno.nombre || 'Sin nombre', futuro = !f.hecho && (s.estado === 'curso' || s.estado === 'inicio');
              return <span key={f.entreno.id + f.vez} title={`${nombre}: ${f.hecho ? 'hecho' : futuro ? 'pendiente' : 'te faltó'}`} style={{ flex: 1, minWidth: 0, height: 34, padding: '0 2px', display: 'grid', alignItems: 'center', textAlign: 'center', fontSize: 13, fontWeight: 700, fontStretch: '78%', border: `2px ${futuro ? 'dotted' : 'solid'} ${f.hecho ? k.fondo : futuro ? 'var(--gris)' : 'var(--tinta)'}`, background: f.hecho ? k.fondo : 'none', color: f.hecho ? k.tinta : undefined, textDecoration: f.hecho || futuro ? undefined : 'line-through' }}><span style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}>{nombre.split(' ')[0]}</span></span>;
            })}
          </div>
        ))}
      </div>
      {l.length > 8 && <button type="button" className="enlace" onClick={() => ponTodas(!todas)}>{todas ? 'Ver menos' : `Ver las ${l.length} semanas`}</button>}
      <p className="suave chico" style={{ marginTop: 8 }}>Tachado, lo que faltó. Con puntos, lo que no cuenta como falta: esta semana o la primera.</p>

      {c.porEntreno.length > 0 && (
        <section className="seccion">
          <h2>Qué cumples y qué te saltas</h2>
          <div style={{ marginTop: 12 }}><Filas tope={1} datos={c.porEntreno.map((x) => ({ nombre: x.nombre, n: x.hechos / x.previstos, texto: `${x.hechos} de ${x.previstos}`, color: color(x.color).fondo }))} /></div>
        </section>
      )}
      {total > 0 && (
        <section className="seccion">
          <h2>Qué días entrenas</h2>
          <div role="img" aria-label={['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((d, i) => `${d}: ${dias[i]}`).join(', ')} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginTop: 12, alignItems: 'end' }}>
            {dias.map((n, i) => <div key={i} style={{ textAlign: 'center' }}><b style={{ fontSize: 15 }}>{n || ''}</b><i style={{ display: 'block', height: Math.max(2, (n / max) * 90), background: n === max ? 'var(--tinta)' : 'var(--linea)', borderRadius: '4px 4px 0 0' }} /><span className="suave" style={{ fontSize: 14 }}>{'LMXJVSD'[i]}</span></div>)}
          </div>
        </section>
      )}
    </>
  );
};
