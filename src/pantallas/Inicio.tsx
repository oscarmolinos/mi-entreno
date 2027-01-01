import { useState } from 'react';
import { empezar, useEstado } from '../almacen';
import { color } from '../catalogo';
import { cumplidos, diasEntre, diaSemana, fechaLarga, hoy, num, objetivo, ordena, semana, sugerida, totalSeries, ultimoDia } from '../calculo';
import { ir } from '../ruta';
import { Barra, Figura, Nav } from '../ui';
import { useVersionNueva } from '../version';

const esperando = (d: string | null, dia: string) => {
  if (!d) return 'Pendiente';
  const n = diasEntre(d, dia);
  return `Pendiente. ${n === 0 ? 'Hoy ya hiciste uno' : n === 1 ? 'El último, ayer' : `El último, hace ${n} días`}`;
};

const enNavegador = () => {
  const nav = navigator as Navigator & { standalone?: boolean };
  return !matchMedia('(display-mode: standalone)').matches && !nav.standalone && matchMedia('(pointer: coarse)').matches;
};
let avisoCerrado = false;

export const Inicio = () => {
  const { rutina, registros, encurso, ajustes } = useEstado();
  const dia = hoy();
  const filas = semana(rutina, registros, dia);
  const [elegida, elige] = useState<number | null>(null);
  const [instalar, ponInstalar] = useState(() => enNavegador() && !avisoCerrado);
  const nueva = useVersionNueva();
  const i = elegida !== null && elegida < filas.length ? elegida : sugerida(filas, registros);
  const f = filas[i];

  const primero = ordena(registros)[0];
  const desde = ajustes.ultimaCopia ?? (primero ? primero.editado : null);
  const pideCopia = !!ajustes.avisoCopia && desde !== null && registros.some((r) => r.editado > (ajustes.ultimaCopia ?? 0)) && Date.now() - desde > ajustes.avisoCopia * 86400000;

  const discos = [...filas].sort((a, b) => Number(!!b.hecho) - Number(!!a.hecho)).map((x) => ({ ancho: 32, alto: 100, color: color(x.entreno.color).fondo, hueco: !x.hecho }));

  const carrera = (x: typeof filas[number]) => ir(x.hecho ? `/historial/${x.hecho.fecha}` : `/carrera/nueva/${dia}/${encodeURIComponent(x.entreno.id)}`);
  // Con un entrenamiento a medias no se empieza otro, pero sí se ve lo hecho o se apunta una carrera.
  const toca = (j: number) => { const x = filas[j]!; if (!encurso) elige(j); else if (x.hecho || x.entreno.tipo === 'carrera') carrera(x); };
  const accion = () => {
    if (!f) return;
    if (f.entreno.tipo === 'carrera') return carrera(f);
    void empezar(f.entreno);
    ir(f.entreno.ejercicios.length ? '/apuntar/0' : '/lista');
  };
  const nombre = f?.entreno.nombre.toLowerCase() ?? '';
  const c = color(encurso?.color ?? f?.entreno.color ?? 0);

  return (
    <main className="pantalla">
      {nueva && <div className="aviso fila entre" style={{ marginBottom: 14 }}><span>Hay una versión nueva.</span><button type="button" className="enlace" onClick={nueva}>Actualizar</button></div>}
      {instalar && (
        <div className="aviso" style={{ marginBottom: 14 }}>
          <b>Instálala antes de apuntar nada.</b> Toca Compartir y «Añadir a pantalla de inicio», y ábrela desde el icono. Lo que apuntes aquí, en el navegador, no aparecerá allí.
          <br /><button type="button" className="enlace" onClick={() => { avisoCerrado = true; ponInstalar(false); }}>Ahora no</button>
        </div>
      )}
      {pideCopia && <a href="#/copia" className="aviso" style={{ marginBottom: 14, display: 'block' }}>Hace {Math.floor((Date.now() - desde) / 86400000)} días que no guardas una copia. <b>Guardarla ahora</b></a>}

      <div className="fila entre" style={{ alignItems: 'flex-end' }}>
        <div>
          <p className="suave">{fechaLarga(dia)}</p>
          <h1>Esta semana</h1>
        </div>
        <p style={{ fontSize: 40, lineHeight: 1, fontWeight: 800, whiteSpace: 'nowrap' }}>{cumplidos(rutina, registros, dia)}<span style={{ fontSize: 20, fontWeight: 600 }}> de {objetivo(rutina)}</span></p>
      </div>
      <Barra discos={discos.slice(0, 9)} alto={120} />

      <div className="caja semana">
        {filas.map((x, j) => {
          const k = color(x.entreno.color);
          return (
            <button key={`${x.entreno.id}-${x.vez}`} type="button" aria-pressed={!encurso && j === i} disabled={!!encurso && !x.hecho && x.entreno.tipo === 'fuerza'} onClick={() => toca(j)}>
              <svg width="28" height="28" viewBox="0 0 28 28" role="img" aria-label={x.hecho ? 'Hecho' : 'Pendiente'} style={{ flex: 'none' }}>
                <rect x="2" y="2" width="24" height="24" fill={x.hecho ? k.fondo : 'none'} stroke={k.fondo} strokeWidth="3" />
                {x.hecho && <path d="M7 14L12 19L21 9" fill="none" stroke={k.tinta} strokeWidth="3.5" />}
              </svg>
              <span>
                <b style={{ fontSize: 18, display: 'block' }}>{x.entreno.nombre}{x.vez > 1 ? ` (${x.vez}.ª vez)` : ''}</b>
                <span className="suave chico">{x.hecho ? `Hecho el ${diaSemana(x.hecho.fecha)}${x.hecho.tipo === 'carrera' ? `, ${num(x.hecho.km)} km` : ''}` : esperando(ultimoDia(registros, x.entreno.id), dia)}</span>
              </span>
            </button>
          );
        })}
      </div>
      {!filas.length && <p style={{ margin: '16px 0' }}>Tu rutina está vacía. Añade un entrenamiento en «Editar rutina».</p>}

      {!encurso && f?.entreno.tipo === 'fuerza' && (
        <div className="fila" style={{ marginTop: 14, overflow: 'hidden', justifyContent: 'space-between' }}>
          {f.entreno.ejercicios.slice(0, 5).map((x) => <Figura key={x} id={x} ancho={f.entreno.ejercicios.length > 4 ? 64 : 80} />)}
        </div>
      )}
      <div className="fila entre" style={{ marginTop: 'auto', paddingTop: 10 }}>
        <a className="enlace" href="#/rutina">Editar rutina</a>
        <a className="enlace" href="#/copia">Copia de seguridad</a>
      </div>
      {encurso ? (
        <>
          <p style={{ marginBottom: 8 }}>Tienes <b>{encurso.nombre.toLowerCase()}</b> a medias, con {totalSeries(encurso.ejercicios) === 1 ? '1 serie' : `${totalSeries(encurso.ejercicios)} series`}.</p>
          <button type="button" className="boton lleno" style={{ background: c.fondo, borderColor: c.fondo, color: c.tinta }} onClick={() => ir('/lista')}>Seguir entrenando</button>
        </>
      ) : f && (
        <button type="button" className="boton lleno" style={{ background: c.fondo, borderColor: c.fondo, color: c.tinta }} onClick={accion}>
          {f.entreno.tipo === 'carrera' ? (f.hecho ? 'Ver la carrera' : 'Apuntar carrera') : `${f.hecho ? 'Repetir' : 'Empezar'} ${nombre}`}
        </button>
      )}
      <Nav en="entrenar" />
    </main>
  );
};
