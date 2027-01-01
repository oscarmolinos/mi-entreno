import { useEffect, useState } from 'react';
import { borrarRegistro, guardarRegistro, lee, nuevoId } from '../almacen';
import { color } from '../catalogo';
import { buscaEntreno, fechaLarga, formatoTiempo, hoy, leerNumero, leerTiempo, num, ritmo, tiempo } from '../calculo';
import { cambia, volver } from '../ruta';
import type { Carrera } from '../tipos';
import { Confirmar, Volver } from '../ui';

export const CarreraForm = ({ id, fecha, entreno }: { id: string; fecha?: string | undefined; entreno?: string | undefined }) => {
  const [previa] = useState(() => lee().registros.find((r): r is Carrera => r.id === id && r.tipo === 'carrera'));
  const nueva = id === 'nueva';
  const [dia, ponDia] = useState(previa?.fecha ?? fecha ?? hoy());
  const [km, ponKm] = useState(previa ? num(previa.km).replaceAll('.', '') : '');
  const [t, ponT] = useState(previa ? tiempo(previa.segundos) : '');
  const [nota, ponNota] = useState(previa?.nota ?? '');
  const [probado, ponProbado] = useState(false);
  const [borra, ponBorra] = useState(false);
  useEffect(() => { if (!nueva && !previa) cambia('/historial'); }, [nueva, previa]);
  if (!nueva && !previa) return null;

  const dist = leerNumero(km), seg = leerTiempo(t);

  const error = !dist || dist > 500 ? 'Escribe la distancia en kilómetros, por ejemplo 5 o 10,2.'
    : !seg ? 'Escribe la duración, por ejemplo 26:20.'
    : seg / dist < 120 || seg / dist > 1800 ? `Salen ${tiempo(seg / dist)} por km. Revisa la distancia y la duración.`
    : dia > hoy() ? 'La fecha no puede ser futura.' : null;

  // Los kilómetros uno a uno solo valen mientras no cambien la distancia ni el tiempo.
  const parciales = previa && previa.km === dist && previa.segundos === seg ? previa.parciales : [];

  const guardar = () => {
    ponProbado(true);
    if (error || !dist || !seg) return;
    const e = buscaEntreno(lee().planes, previa?.entreno ?? entreno);
    void guardarRegistro({
      id: previa?.id ?? nuevoId(), tipo: 'carrera', entreno: previa?.entreno ?? e?.id ?? 'correr', nombre: previa?.nombre ?? e?.nombre ?? 'Correr', color: previa?.color ?? e?.color ?? 3,
      fecha: dia, km: dist, segundos: seg, parciales, nota: nota.trim(), editado: Date.now(), ...(previa?.pulsaciones ? { pulsaciones: previa.pulsaciones } : {}),
    });
    cambia(`/historial/${dia}`);
  };
  const c = color(previa?.color ?? 3);

  return (
    <main className="pantalla" style={{ borderTop: `calc(var(--arriba) + 10px) solid ${c.fondo}`, paddingTop: 14 }}>
      <Volver si="/historial" />
      <h1>{nueva ? 'Apuntar carrera' : 'Corregir carrera'}</h1>
      <div style={{ display: 'grid', gap: 16, marginTop: 18 }}>
        <label className="campo">Día<input type="date" value={dia} max={hoy()} onChange={(x) => { if (x.target.value) ponDia(x.target.value); }} /></label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="campo">Distancia (km)<input inputMode="decimal" value={km} placeholder="5" autoComplete="off" onChange={(x) => ponKm(x.target.value)} /></label>
          <label className="campo">Duración<input inputMode="numeric" value={t} placeholder="26:20" autoComplete="off" onChange={(x) => ponT(formatoTiempo(x.target.value))} /></label>
        </div>
        {dist && seg && <p style={{ fontSize: 18 }}>Ritmo medio: <b>{tiempo(ritmo({ km: dist, segundos: seg }))} por km</b></p>}
        <label className="campo">Nota<textarea rows={2} value={nota} maxLength={1000} onChange={(x) => ponNota(x.target.value)} /></label>
      </div>
      {!nueva && <button type="button" className="enlace" style={{ alignSelf: 'center', marginTop: 10 }} onClick={() => ponBorra(true)}>Borrar carrera</button>}
      {probado && error && <p className="aviso malo" role="alert" style={{ marginTop: 16 }}>{error}</p>}
      <div className="hueco-pie" />
      <div className="pie"><button type="button" className="boton lleno" style={{ background: c.fondo, borderColor: c.fondo, color: c.tinta }} onClick={guardar}>{nueva ? 'Guardar carrera' : 'Guardar cambios'}</button></div>
      {borra && previa && <Confirmar titulo="¿Borrar esta carrera?" texto={`${num(previa.km)} km, ${fechaLarga(previa.fecha).toLowerCase()}. No se puede deshacer.`} accion="Borrar" no={() => ponBorra(false)} si={() => { void borrarRegistro(previa.id); volver('/historial'); }} />}
    </main>
  );
};
