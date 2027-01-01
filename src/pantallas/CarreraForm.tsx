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
  const [pul, ponPul] = useState(previa?.pulsaciones ? String(previa.pulsaciones) : '');
  const [par, ponPar] = useState<string[]>(previa?.parciales.map(tiempo) ?? []);
  const [verPar, ponVerPar] = useState(!!previa?.parciales.length);
  const [nota, ponNota] = useState(previa?.nota ?? '');
  const [probado, ponProbado] = useState(false);
  const [borra, ponBorra] = useState(false);
  useEffect(() => { if (!nueva && !previa) cambia('/historial'); }, [nueva, previa]);
  if (!nueva && !previa) return null;

  const dist = leerNumero(km), seg = leerTiempo(t), enteros = dist ? Math.min(100, Math.floor(dist)) : 0;
  const parciales = Array.from({ length: enteros }, (_, i) => par[i] ?? '');
  const llenos = verPar ? parciales.filter(Boolean).length : 0;
  const leidos = parciales.map(leerTiempo);
  const suma = leidos.reduce<number>((a, b) => a + (b ?? 0), 0);

  const error = !dist || dist > 500 ? 'Escribe la distancia en kilómetros, por ejemplo 5 o 10,2.'
    : !seg ? 'Escribe el tiempo total, por ejemplo 26:20.'
    : seg / dist < 120 || seg / dist > 1800 ? `Salen ${tiempo(seg / dist)} por km. Revisa la distancia y el tiempo.`
    : pul && (Number(pul) < 30 || Number(pul) > 250) ? 'Revisa las pulsaciones medias.'
    : llenos && llenos < enteros ? 'Faltan kilómetros por rellenar. Ponlos todos o déjalos todos vacíos.'
    : llenos && leidos.some((x) => !x) ? 'Algún kilómetro no está bien escrito: debe ser como 5:16.'
    : llenos && suma > seg + enteros ? `Los kilómetros suman ${tiempo(suma)}, más que el tiempo total.`
    : dia > hoy() ? 'La fecha no puede ser futura.' : null;

  const guardar = () => {
    ponProbado(true);
    if (error || !dist || !seg) return;
    const e = buscaEntreno(lee().planes, previa?.entreno ?? entreno);
    void guardarRegistro({
      id: previa?.id ?? nuevoId(), tipo: 'carrera', entreno: previa?.entreno ?? e?.id ?? 'correr', nombre: previa?.nombre ?? e?.nombre ?? 'Correr', color: previa?.color ?? e?.color ?? 3,
      fecha: dia, km: dist, segundos: seg, parciales: llenos ? (leidos as number[]) : [], nota: nota.trim(), editado: Date.now(), ...(pul ? { pulsaciones: Number(pul) } : {}),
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
          <label className="campo">Kilómetros<input inputMode="decimal" value={km} placeholder="5" autoComplete="off" onChange={(x) => ponKm(x.target.value)} /></label>
          <label className="campo">Tiempo<input inputMode="numeric" value={t} placeholder="26:20" autoComplete="off" onChange={(x) => ponT(formatoTiempo(x.target.value))} /></label>
        </div>
        {dist && seg && <p style={{ fontSize: 18 }}>Ritmo medio: <b>{tiempo(ritmo({ km: dist, segundos: seg }))} por km</b></p>}
        <label className="campo">Pulsaciones medias <small>Si no las sabes, déjalo vacío</small><input inputMode="numeric" value={pul} autoComplete="off" onChange={(x) => ponPul(x.target.value.replace(/\D/g, '').slice(0, 3))} /></label>
        {verPar ? (
          <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
            <legend style={{ padding: 0, fontSize: 17, fontWeight: 700 }}>Tiempo de cada kilómetro</legend>
            {!enteros && <p style={{ marginTop: 6 }}>Escribe primero la distancia.</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 8 }}>
              {parciales.map((v, i) => <label key={i} className="campo"><small>km {i + 1}</small><input inputMode="numeric" value={v} autoComplete="off" onChange={(x) => ponPar(parciales.map((y, j) => (j === i ? formatoTiempo(x.target.value) : y)))} /></label>)}
            </div>
          </fieldset>
        ) : <button type="button" className="boton hueco" onClick={() => ponVerPar(true)}>Añadir el tiempo de cada kilómetro</button>}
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
