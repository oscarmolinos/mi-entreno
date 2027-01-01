import { useRef, useState } from 'react';
import { empezarDeCero, ponAjustes, recuperar, useEstado } from '../almacen';
import { MESES, aDia, deDia, diasEntre, hoy, ordena } from '../calculo';
import { crearCopia, crearTabla, leerCopia, type Copia } from '../copia';
import { cambia } from '../ruta';
import { Confirmar, Volver } from '../ui';

/** Menú de compartir del móvil; donde no existe, descarga. false si se cancela. */
const entrega = async (nombre: string, tipo: string, texto: string): Promise<boolean> => {
  const f = new File([texto], nombre, { type: tipo });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if ((e as Error).name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
};

const mes = (s: string) => `${MESES[deDia(s).getMonth()]} de ${deDia(s).getFullYear()}`;
const cuantos = (n: number) => (n === 1 ? '1 entrenamiento' : `${n} entrenamientos`);

export const CopiaPantalla = () => {
  const { registros, planes, ajustes } = useEstado();
  const [leida, ponLeida] = useState<{ nombre: string; c: Copia } | null>(null);
  const [msj, ponMsj] = useState<{ t: string; malo?: boolean } | null>(null);
  const [sustituye, ponSustituye] = useState(false);
  const [cero, ponCero] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);

  const guardar = async () => {
    const ahora = Date.now();
    if (await entrega(`mi-entreno-${hoy()}.json`, 'application/json', crearCopia(registros, planes, { ...ajustes, ultimaCopia: ahora }))) {
      void ponAjustes({ ultimaCopia: ahora });
      ponMsj({ t: 'Copia hecha. Comprueba que el archivo está donde lo has guardado.' });
    }
  };
  const elegir = async (f?: File) => {
    ponMsj(null); ponLeida(null);
    if (!f) return;
    try { ponLeida({ nombre: f.name, c: leerCopia(await f.text()) }); } catch (e) { ponMsj({ t: (e as Error).message, malo: true }); }
  };
  const usar = async (como: 'juntar' | 'sustituir') => {
    if (!leida) return;
    const ok = await recuperar(leida.c, como);
    ponLeida(null); ponSustituye(false);
    ponMsj(ok ? { t: como === 'juntar' ? 'Listo: los dos historiales están juntos.' : 'Listo: tu historial es el de la copia.' } : { t: 'No se ha podido guardar en este móvil. Prueba otra vez.', malo: true });
  };

  const d = ajustes.ultimaCopia === null ? null : diasEntre(aDia(new Date(ajustes.ultimaCopia)), hoy());
  const l = leida ? ordena(leida.c.registros) : [];
  return (
    <main className="pantalla">
      <Volver />
      <h1>Copia de seguridad</h1>
      <p style={{ marginTop: 8, fontSize: 17 }}>Tus entrenamientos solo están en este móvil. Guarda una copia para no perderlos o para llevártelos a otro.</p>
      <div className="fila entre" style={{ margin: '18px 0 14px', padding: '14px 0', borderTop: '2px solid', borderBottom: '2px solid' }}>
        <p>Última copia</p>
        <p style={{ fontSize: 26, lineHeight: 1, fontWeight: 800 }}>{d === null ? 'Ninguna' : d === 0 ? 'Hoy' : d === 1 ? 'Ayer' : `Hace ${d} días`}</p>
      </div>
      <button type="button" className="boton lleno" disabled={!registros.length && !planes.length} onClick={() => void guardar()}>Guardar copia ahora</button>
      <p className="suave chico" style={{ marginTop: 8 }}>{planes.length || registros.length ? `${registros.length ? cuantos(registros.length) : 'Tu rutina'}. En el iPhone, elige «Guardar en Archivos» y una carpeta de iCloud Drive.` : 'Podrás guardarla cuando tengas tu rutina.'}</p>
      {msj && <p className={`aviso ${msj.malo ? 'malo' : ''}`} role="status" style={{ marginTop: 14 }}>{msj.t}</p>}

      <h2 className="seccion" style={{ marginBottom: 10 }}>Recordármelo al abrir</h2>
      <div className="tramo">{([['Cada semana', 7], ['Cada mes', 30], ['Nunca', 0]] as const).map(([n, v]) => <button key={v} type="button" aria-pressed={ajustes.avisoCopia === v} onClick={() => void ponAjustes({ avisoCopia: v })}>{n}</button>)}</div>

      <h2 className="seccion">Recuperar una copia</h2>
      <input ref={archivo} type="file" hidden onChange={(e) => { void elegir(e.target.files?.[0]); e.target.value = ''; }} />
      {leida ? (
        <>
          <p style={{ margin: '6px 0 12px' }}><b style={{ overflowWrap: 'anywhere' }}>{leida.nombre}</b><br />{cuantos(l.length)}{l.length ? `, de ${mes(l[0]!.fecha)} a ${mes(l[l.length - 1]!.fecha)}` : ''}.{registros.length ? ` En este móvil ya hay ${cuantos(registros.length)}. ¿Qué hacemos con ${registros.length === 1 ? 'él' : 'ellos'}?` : ''}</p>
          <div className="fila">
            <button type="button" className="boton" style={{ background: 'var(--tinta)', color: '#fff' }} onClick={() => void usar('juntar')}>{registros.length ? 'Juntarlos' : 'Recuperar'}</button>
            {registros.length > 0 && <button type="button" className="boton" onClick={() => ponSustituye(true)}>Sustituirlos</button>}
          </div>
          <button type="button" className="enlace" onClick={() => ponLeida(null)}>Cancelar</button>
        </>
      ) : (
        <>
          <p style={{ margin: '6px 0 12px' }}>Si has cambiado de móvil, elige aquí el archivo que guardaste.</p>
          <button type="button" className="boton" onClick={() => archivo.current?.click()}>Elegir archivo</button>
        </>
      )}
      <h2 className="seccion" style={{ marginBottom: 10 }}>Abrirlo en Excel</h2>
      <button type="button" className="boton" disabled={!registros.length} onClick={() => void entrega(`mi-entreno-${hoy()}.csv`, 'text/csv', crearTabla(registros))}>Exportar tabla (CSV)</button>
      {(planes.length > 0 || registros.length > 0) && (
        <>
          <h2 className="seccion">Empezar de cero</h2>
          <p style={{ margin: '6px 0 12px' }}>Borra tu rutina, tu historial y los ajustes de este móvil. La app queda como recién instalada.</p>
          <button type="button" className="boton" style={{ borderColor: 'var(--rojo)', color: 'var(--rojo)' }} onClick={() => ponCero(true)}>Borrar todo</button>
        </>
      )}
      <div style={{ height: 'calc(var(--abajo) + 30px)' }} />
      {cero && <Confirmar titulo="¿Borrar todo?" texto={`Se borrarán tu rutina${registros.length ? ` y ${cuantos(registros.length)}` : ''}. Solo podrás recuperarlo si has guardado una copia.`} accion="Borrar todo" no={() => ponCero(false)} si={() => { void empezarDeCero(); cambia('/'); }} />}
      {sustituye && <Confirmar titulo="¿Sustituir tu historial?" texto={`Se borrarán los ${cuantos(registros.length)} de este móvil y quedarán los ${l.length} de la copia. No se puede deshacer.`} accion="Sustituir" no={() => ponSustituye(false)} si={() => void usar('sustituir')} />}
    </main>
  );
};
