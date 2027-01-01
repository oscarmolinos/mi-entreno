import { memo, useEffect, useRef, type ReactNode } from 'react';
import { COLOR_GRUPO, DISCO, ejercicio } from './catalogo';
import { num } from './calculo';
import { figura } from './figuras.js';
import { volver } from './ruta';
import type { Ejercicio } from './tipos';

const MUSCULO = ['#D9303C', '#22905A', '#F2B705', '#1450A8', '#9A5CC4'];

/** Dibujo de un ejercicio. `id` puede ser también «colgado», la figura grande de las dominadas. */
export const Figura = memo(({ id, ancho, fondo = '#DEE3E7' }: { id: string; ancho: number; fondo?: string | undefined }) => (
  <svg width={ancho} height={ancho / 1.2} viewBox="0 0 120 100" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
    {figura(id, MUSCULO[id === 'colgado' ? 1 : COLOR_GRUPO[ejercicio(id).grupo]]!, fondo).map((t, i) => (
      <path key={i} d={t.d} fill={t.f} stroke={t.s} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </svg>
));

export const Paso = ({ nombre, valor, menos, mas, clase = '', tope }: { nombre: string; valor: ReactNode; menos: () => void; mas: () => void; clase?: string; tope?: 'min' | 'max' | undefined }) => (
  <div className={`paso ${clase}`} role="group" aria-label={nombre}>
    {clase.includes('alto') ? <><output>{valor}</output><span>{nombre}</span></> : <span>{nombre}</span>}
    <button type="button" onClick={menos} disabled={tope === 'min'} aria-label={`${nombre}: menos`}>−</button>
    {!clase.includes('alto') && <output>{valor}</output>}
    <button type="button" onClick={mas} disabled={tope === 'max'} aria-label={`${nombre}: más`}>+</button>
  </div>
);

export const Discos = ({ hay, pon }: { hay: number[]; pon: (d: number) => void }) => (
  <div className="discos">
    {[...hay].sort((a, b) => b - a).map((d) => (
      <button key={d} type="button" className="disco" onClick={() => pon(d)} aria-label={`Añadir disco de ${num(d)} kilos`} style={{ background: DISCO[d]?.color, color: DISCO[d]?.tinta }}>{num(d)}</button>
    ))}
  </div>
);

export const Barra = ({ discos, alto = 116 }: { discos: { ancho: number; alto: number; color: string; hueco?: boolean }[]; alto?: number }) => (
  <div className="barra" aria-hidden="true" style={{ height: alto, paddingLeft: 64 }}>
    <i className="tope" />
    {discos.map((d, i) => <i key={i} style={{ width: d.ancho, height: d.alto, background: d.hueco ? 'var(--fondo)' : d.color, border: d.hueco ? `3px dashed ${d.color}` : 0 }} />)}
  </div>
);

export const Dialogo = ({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) => {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = r.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={r} aria-label={titulo} onCancel={(e) => { e.preventDefault(); cerrar(); }} onClick={(e) => { if (e.target === r.current) cerrar(); }}>
      <h2>{titulo}</h2>
      {children}
    </dialog>
  );
};

export const Confirmar = ({ titulo, texto, accion, si, no }: { titulo: string; texto: string; accion: string; si: () => void; no: () => void }) => (
  <Dialogo titulo={titulo} cerrar={no}>
    <p style={{ margin: '8px 0 16px', lineHeight: 1.4 }}>{texto}</p>
    <div className="fila">
      <button type="button" className="boton" onClick={no}>Cancelar</button>
      <button type="button" className="boton" style={{ background: 'var(--rojo)', borderColor: 'var(--rojo)', color: '#fff' }} onClick={si}>{accion}</button>
    </div>
  </Dialogo>
);

export const Nav = ({ en }: { en?: 'entrenar' | 'historial' | 'progreso' }) => (
  <>
    <div className="hueco-pie" />
    <nav className="nav">
      <a href="#/" aria-current={en === 'entrenar' ? 'page' : undefined}>Entrenar</a>
      <a href="#/historial" aria-current={en === 'historial' ? 'page' : undefined}>Historial</a>
      <a href="#/progreso" aria-current={en === 'progreso' ? 'page' : undefined}>Progreso</a>
    </nav>
  </>
);

export const Volver = ({ si }: { si?: string }) => (
  <button type="button" className="volver" onClick={() => volver(si)}>
    <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true"><path d="M14 3L6 11L14 19" fill="none" stroke="currentColor" strokeWidth="3" /></svg>
    Volver
  </button>
);

export const unidad = (e: Ejercicio) => (e.modo === 'mancuernas' ? 'kg por mano' : e.modo === 'lastre' ? 'kg de lastre' : 'kg');
