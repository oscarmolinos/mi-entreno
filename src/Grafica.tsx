import { useState, type PointerEvent, type ReactNode } from 'react';
import { DISCO } from './catalogo';
import { escala, fechaCorta, mesCorto, type Cada, type Punto } from './progreso';

/** Aclara un color hacia el fondo, sin transparencia para que no se vean las líneas de detrás. */
const claro = (hex: string, q: number) => `rgb(${[1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * q + [0xde, 0xe3, 0xe7][k]! * (1 - q))).join(' ')})`;

const W = 350, H = 190, IZQ = 42, DER = 10, ARR = 10, ABA = 24;

const etiqueta = (s: string, cada: Cada) => (cada === 'mes' || cada === 'trimestre' ? mesCorto(s) : fechaCorta(s));

/** Las etiquetas que caben sin pisarse: la primera, la última y alguna en medio. */
const visibles = (xs: number[], ancho: number): Set<number> => {
  const r = new Set<number>(), n = xs.length;
  if (!n) return r;
  r.add(0);
  if (n > 1 && xs[n - 1]! - xs[0]! >= ancho) r.add(n - 1);
  let ult = xs[0]!;
  for (let i = 1; i < n - 1; i++) if (xs[i]! - ult >= ancho * 1.5 && xs[n - 1]! - xs[i]! >= ancho * 1.5) { r.add(i); ult = xs[i]!; }
  return r;
};

interface Props {
  tipo: 'linea' | 'barras' | 'discos';
  puntos: Punto[];
  cada: Cada;
  tono: string;
  nombre: string;
  /** Texto de un valor en el eje. */
  eje: (y: number) => string;
  /** Lo que se lee al tocar un punto. */
  lee: (p: Punto) => ReactNode;
  /** Para la tabla. */
  dato: (p: Punto) => string;
  /** El valor bajo va arriba (ritmo: más rápido, más arriba). */
  invertido?: boolean;
  pasos?: number[];
  discos?: (p: Punto) => number[];
}

export const Grafica = ({ tipo, puntos, cada, tono, nombre, eje, lee, dato, invertido, pasos, discos }: Props) => {
  const [sel, pon] = useState<number | null>(null);
  // Mientras no se toca, se lee la última que tiene algo: la semana o el mes en curso pueden estar a cero.
  const ultima = puntos.findLastIndex((q) => q.y > 0), i = sel !== null && sel < puntos.length ? sel : ultima < 0 ? puntos.length - 1 : ultima, p = puntos[i];
  if (!p || (tipo === 'linea' && puntos.length < 2)) return null;
  const n = puntos.length, ys = puntos.map((x) => x.y), t = escala(Math.min(...ys), Math.max(...ys), tipo !== 'linea', pasos), a = t[0]!, b = t[t.length - 1]!;
  const izq = tipo === 'discos' ? 4 : IZQ, ancho = W - izq - DER;
  const y = (v: number) => { const q = (v - a) / (b - a || 1); return ARR + (H - ARR - ABA) * (invertido ? q : 1 - q); };
  // En la línea, la separación es la real entre fechas; en las columnas, todas iguales.
  const ms = puntos.map((x) => Date.parse(x.fecha)), dur = ms[n - 1]! - ms[0]!;
  const hueco = ancho / n, x = (j: number) => (tipo === 'linea' ? izq + 8 + ((ancho - 16) * (ms[j]! - ms[0]!)) / dur : izq + hueco * (j + 0.5));
  const xs = puntos.map((_, j) => x(j)), ver = visibles(xs, cada === 'dia' || cada === 'semana' ? 44 : 48);
  const grueso = Math.min(tipo === 'discos' ? 30 : 26, hueco - 2);

  const toca = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
    pon(xs.reduce((m, v, j) => (Math.abs(v - px) < Math.abs(xs[m]! - px) ? j : m), 0));
  };
  const lados = tipo === 'discos' ? puntos.map((q) => discos?.(q) ?? []) : [], alto = (H - ABA - 24) / Math.max(1, ...lados.map((l) => l.reduce((m, d) => m + d, 0)));

  return (
    <figure style={{ margin: 0 }}>
      <p aria-live="polite" style={{ minHeight: 44, display: 'flex', alignItems: 'center', fontSize: 16 }}><span>{lee(p)}</span></p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${nombre}. ${n === 1 ? '1 dato' : `${n} datos`}, de ${dato(puntos[0]!)} a ${dato(puntos[n - 1]!)}. La tabla está debajo.`} style={{ display: 'block', width: '100%', touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none' }} onPointerDown={toca} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') toca(e); }}>
        {tipo !== 'discos' && t.map((v) => (
          <g key={v}>
            <line x1={izq} x2={W - DER} y1={y(v)} y2={y(v)} stroke="#B4BCC3" strokeWidth="1" />
            <text x={izq - 7} y={y(v) + 4.5} textAnchor="end" fontSize="13" fill="var(--suave)">{eje(v)}</text>
          </g>
        ))}
        {tipo === 'barras' && puntos.map((q, j) => {
          const h = y(a) - y(q.y), r = Math.min(4, h / 2, grueso / 2), l = xs[j]! - grueso / 2, arr = y(q.y);
          return h > 0.5 ? <path key={q.fecha} d={`M${l} ${y(a)}V${arr + r}q0 ${-r} ${r} ${-r}h${grueso - 2 * r}q${r} 0 ${r} ${r}V${y(a)}Z`} fill={j === i ? tono : claro(tono, 0.5)} /> : null;
        })}
        {tipo === 'linea' && (
          <>
            <line x1={xs[i]} x2={xs[i]} y1={ARR} y2={H - ABA} stroke="var(--gris)" strokeWidth="1" />
            <polyline points={puntos.map((q, j) => `${xs[j]},${y(q.y)}`).join(' ')} fill="none" stroke={tono} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {n <= 20 && puntos.map((q, j) => j !== i && <circle key={q.fecha} cx={xs[j]} cy={y(q.y)} r="3.5" fill={tono} />)}
            <circle cx={xs[i]} cy={y(p.y)} r="7" fill={tono} stroke="#DEE3E7" strokeWidth="2.5" />
          </>
        )}
        {tipo === 'discos' && (
          <>
            <rect x="0" y={H - ABA - 6} width={W} height="6" fill="var(--linea)" />
            {lados.map((l, j) => {
              let pie = H - ABA - 6;
              return (
                <g key={puntos[j]!.fecha}>
                  {l.map((d, k) => { const h = Math.max(2, d * alto - 1.5); pie -= h + 1.5; return <rect key={k} x={xs[j]! - grueso / 2} y={pie} width={grueso} height={h} rx={Math.min(3, h / 2)} fill={j === i ? DISCO[d]?.color ?? '#5D666E' : claro(DISCO[d]?.color ?? '#5D666E', d === 5 ? 0.75 : 0.6)} />; })}
                  {(j === i || j === 0) && <text x={Math.max(14, Math.min(W - 14, xs[j]!))} y={pie - 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--tinta)">{eje(puntos[j]!.y)}</text>}
                </g>
              );
            })}
          </>
        )}
        {puntos.map((q, j) => ver.has(j) && <text key={q.fecha} x={Math.max(izq === IZQ ? izq + 6 : 24, Math.min(W - 24, xs[j]!))} y={H - 6} textAnchor="middle" fontSize="13" fill="var(--suave)">{etiqueta(q.fecha, cada)}</text>)}
      </svg>
      <details>
        <summary className="enlace chico">Ver los datos</summary>
        <table><tbody>{[...puntos].reverse().map((q) => <tr key={q.fecha}><th scope="row">{etiqueta(q.fecha, cada)}</th><td>{dato(q)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
};

/** Barras horizontales con su valor escrito. */
export const Filas = ({ datos, tope }: { datos: { nombre: string; n: number; texto: string; color?: string | undefined }[]; tope?: number }) => {
  const max = tope ?? Math.max(1, ...datos.map((d) => d.n));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(70px, max-content) 1fr max-content', gap: '8px 10px', alignItems: 'center' }}>
      {datos.map((d, i) => [
        <span key={`n${i}`} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 150 }}>{d.nombre}</span>,
        <span key={`b${i}`} aria-hidden="true" style={{ height: 22, background: tope ? '#C9D0D6' : undefined }}><i style={{ display: 'block', height: '100%', width: `${(d.n / max) * 100}%`, background: d.color ?? 'var(--gris)', borderRadius: '0 4px 4px 0' }} /></span>,
        <b key={`v${i}`} style={{ textAlign: 'right' }}>{d.texto}</b>,
      ])}
    </div>
  );
};
