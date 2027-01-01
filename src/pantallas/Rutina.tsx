import { useState } from 'react';
import { nuevoId, ponAjustes, ponRutina, useEstado } from '../almacen';
import { COLORES, DISCO, DISCOS, color, ejercicio } from '../catalogo';
import { num } from '../calculo';
import { ir } from '../ruta';
import type { Ajustes, Entreno, Placas } from '../tipos';
import { Barra, Confirmar, Figura, Paso, Volver } from '../ui';

let pestana = '';

export const Rutina = () => {
  const { rutina } = useEstado();
  const [ver, ponVer] = useState(pestana);
  const [quita, ponQuita] = useState<Entreno | null>(null);
  const cam = (id: string, x: Partial<Entreno>) => void ponRutina(rutina.map((e) => (e.id === id ? { ...e, ...x } : e)));
  const nuevo = (tipo: Entreno['tipo']) => void ponRutina([...rutina, { id: nuevoId(), nombre: tipo === 'fuerza' ? 'Nuevo' : 'Correr', color: tipo === 'fuerza' ? rutina.length % COLORES.length : 3, tipo, veces: 1, ejercicios: [] }]);
  const fuerza = rutina.filter((e) => e.tipo === 'fuerza'), act = fuerza.find((e) => e.id === ver) ?? fuerza[0];
  const mueve = (l: string[], i: number) => { const r = [...l]; [r[i - 1], r[i]] = [r[i]!, r[i - 1]!]; return r; };
  return (
    <main className="pantalla">
      <Volver />
      <h1>Tu rutina</h1>
      <p style={{ marginTop: 6 }}>Cuántas veces por semana haces cada uno. Toca un color para cambiarlo.</p>
      <Barra alto={106} discos={rutina.flatMap((e) => Array.from({ length: e.veces }, () => ({ ancho: 28, alto: 90, color: color(e.color).fondo }))).slice(0, 10)} />
      <div className="caja">
        {rutina.map((e) => (
          <div key={e.id} className="fila" style={{ minHeight: 74 }}>
            <button type="button" aria-label={`Color de ${e.nombre}: ${color(e.color).nombre}. Cambiar`} onClick={() => cam(e.id, { color: (e.color + 1) % COLORES.length })} style={{ flex: 'none', width: 44, height: 44, borderRadius: 4, background: color(e.color).fondo }} />
            <input aria-label="Nombre del entrenamiento" value={e.nombre} maxLength={40} onChange={(x) => cam(e.id, { nombre: x.target.value })} onBlur={() => { if (!e.nombre.trim()) cam(e.id, { nombre: 'Sin nombre' }); }} style={{ flex: 1, minWidth: 0, minHeight: 44, padding: '0 2px', border: 0, borderBottom: '2px solid', background: 'none', fontSize: 17, fontWeight: 700 }} />
            <div className="paso menor" role="group" aria-label={`Veces por semana de ${e.nombre}`}>
              <button type="button" aria-label="Una vez menos" style={{ width: 44, height: 44 }} onClick={() => (e.veces > 1 ? cam(e.id, { veces: e.veces - 1 }) : ponQuita(e))}>−</button>
              <output style={{ minWidth: 30, fontSize: 20 }}>{e.veces}×</output>
              <button type="button" aria-label="Una vez más" style={{ width: 44, height: 44 }} disabled={e.veces >= 7} onClick={() => cam(e.id, { veces: e.veces + 1 })}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="fila" style={{ marginTop: 14 }}><button type="button" className="boton hueco" onClick={() => nuevo('fuerza')}>Añadir de fuerza</button><button type="button" className="boton hueco" onClick={() => nuevo('carrera')}>Añadir carrera</button></div>

      {act && (
        <section className="seccion">
          <h2>Ejercicios</h2>
          <div style={{ display: 'flex', gap: 6, margin: '10px 0 12px' }}>
            {fuerza.map((e) => { const c = color(e.color), on = e.id === act.id; return <button key={e.id} type="button" aria-pressed={on} onClick={() => { pestana = e.id; ponVer(e.id); }} style={{ flex: 1, minWidth: 0, minHeight: 48, padding: '0 4px', border: `2px solid ${c.fondo}`, background: on ? c.fondo : 'none', color: on ? c.tinta : undefined, fontSize: 15, fontWeight: 700, fontStretch: '84%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.nombre}</button>; })}
          </div>
          <div className="caja">
            {act.ejercicios.map((id, i) => {
              const e = ejercicio(id);
              return (
                <div key={id} className="fila" style={{ minHeight: 62 }}>
                  <Figura id={id} ancho={62} /><b className="crece" style={{ lineHeight: 1.15 }}>{e.nombre}</b>
                  <button type="button" disabled={!i} aria-label={`Subir ${e.nombre}`} style={{ width: 44, height: 44 }} onClick={() => cam(act.id, { ejercicios: mueve(act.ejercicios, i) })}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 13L10 6L17 13" fill="none" stroke="currentColor" strokeWidth="3" /></svg></button>
                  <button type="button" aria-label={`Quitar ${e.nombre}`} style={{ width: 44, height: 44 }} onClick={() => cam(act.id, { ejercicios: act.ejercicios.filter((x) => x !== id) })}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" fill="none" stroke="currentColor" strokeWidth="3" /></svg></button>
                </div>
              );
            })}
          </div>
          <button type="button" className="boton hueco" style={{ marginTop: 14 }} onClick={() => { pestana = act.id; ir(`/biblioteca/rutina/${encodeURIComponent(act.id)}`); }}>Añadir ejercicio</button>
        </section>
      )}
      <a className="boton" href="#/gimnasio" style={{ marginTop: 28 }}>Barras, discos y placas</a>
      <p className="suave chico" style={{ margin: '14px 0 0' }}>Los cambios se guardan solos y no tocan tu historial.</p>
      <div style={{ height: 'calc(var(--abajo) + 30px)', flex: 'none' }} />
      {quita && <Confirmar titulo={`¿Quitar «${quita.nombre}»?`} texto="Dejará de contar en tu semana. Los que ya hiciste siguen en el historial." accion="Quitar" no={() => ponQuita(null)} si={() => { void ponRutina(rutina.filter((e) => e.id !== quita.id)); ponQuita(null); }} />}
    </main>
  );
};

export const Gimnasio = () => {
  const { ajustes: a } = useEstado();
  const num2 = (k: 'barra' | 'multipower', nombre: string) => <Paso clase="menor" nombre={nombre} valor={num(a[k])} tope={a[k] <= 0 ? 'min' : undefined} menos={() => void ponAjustes({ [k]: Math.max(0, a[k] - 1) } as Partial<Ajustes>)} mas={() => void ponAjustes({ [k]: Math.min(40, a[k] + 1) } as Partial<Ajustes>)} />;
  const pl = (x: Partial<Placas>) => void ponAjustes({ placas: { ...a.placas, ...x } });
  const suyas = Object.entries(a.maquinas);
  return (
    <main className="pantalla">
      <Volver si="/rutina" />
      <h1>Tu gimnasio</h1>
      <div className="caja" style={{ marginTop: 16 }}>
        {num2('barra', 'Barra normal')}
        {num2('multipower', 'Barra de multipower')}
        <Paso clase="menor" nombre="Mancuernas: suben de" valor={num(a.saltoMancuernas)} tope={a.saltoMancuernas <= 0.5 ? 'min' : undefined} menos={() => void ponAjustes({ saltoMancuernas: Math.max(0.5, a.saltoMancuernas - 0.5) })} mas={() => void ponAjustes({ saltoMancuernas: Math.min(5, a.saltoMancuernas + 0.5) })} />
      </div>
      <h2 className="seccion">Discos que hay</h2>
      <div className="discos">
        {DISCOS.map((d) => { const on = a.discos.includes(d); return <button key={d} type="button" className="disco" aria-pressed={on} aria-label={`Disco de ${num(d)} kilos`} onClick={() => { if (!on || a.discos.length > 1) void ponAjustes({ discos: on ? a.discos.filter((x) => x !== d) : [...a.discos, d].sort((x, y) => y - x) }); }} style={on ? { background: DISCO[d]!.color, color: DISCO[d]!.tinta } : { border: '3px dashed var(--gris)' }}>{num(d)}</button>; })}
      </div>
      <h2 className="seccion">Placas de las máquinas</h2>
      <p style={{ margin: '6px 0 10px' }}>De {num(a.placas.primera)} a {num(a.placas.ultima)} kg, de {num(a.placas.salto)} en {num(a.placas.salto)}. Si una máquina es distinta, cámbiala desde su ejercicio mientras entrenas.</p>
      <div className="caja">
        <Paso clase="menor" nombre="Primera placa" valor={num(a.placas.primera)} menos={() => pl({ primera: Math.max(1.25, a.placas.primera - 1.25) })} mas={() => pl({ primera: Math.min(a.placas.ultima, a.placas.primera + 1.25) })} />
        <Paso clase="menor" nombre="Última placa" valor={num(a.placas.ultima)} menos={() => pl({ ultima: Math.max(a.placas.primera, a.placas.ultima - 5) })} mas={() => pl({ ultima: Math.min(250, a.placas.ultima + 5) })} />
        <Paso clase="menor" nombre="Suben de" valor={num(a.placas.salto)} menos={() => pl({ salto: Math.max(1.25, a.placas.salto - 1.25) })} mas={() => pl({ salto: Math.min(20, a.placas.salto + 1.25) })} />
      </div>
      {suyas.length > 0 && (
        <section className="seccion">
          <h2>Máquinas distintas</h2>
          <div className="caja" style={{ marginTop: 10 }}>
            {suyas.map(([id, p]) => <div key={id} className="fila entre" style={{ minHeight: 62 }}><span><b>{ejercicio(id).nombre}</b><br /><span className="suave chico">De {num(p.primera)} a {num(p.ultima)}, de {num(p.salto)} en {num(p.salto)}</span></span><button type="button" className="enlace" onClick={() => { const { [id]: _, ...r } = a.maquinas; void ponAjustes({ maquinas: r }); }}>Quitar</button></div>)}
          </div>
        </section>
      )}
      <div style={{ height: 'calc(var(--abajo) + 30px)' }} />
    </main>
  );
};
