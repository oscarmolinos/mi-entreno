import { listaPlacas, pesoBarra, placaCercana, placasDe, redondea } from './calculo';
import type { Ajustes, Ejercicio, Serie } from './tipos';

/** Serie con la que arranca un ejercicio que no se ha hecho nunca. */
export const serieInicial = (e: Ejercicio, a: Ajustes): Serie => {
  switch (e.modo) {
    case 'discos': return { kg: pesoBarra(e, a), reps: 10, discos: [] };
    case 'mancuernas': return { kg: 10, reps: 10 };
    case 'placas': return { kg: listaPlacas(placasDe(e.id, a))[3] ?? placasDe(e.id, a).primera, reps: 10 };
    case 'lastre': return { kg: 0, reps: 8, discos: [] };
    case 'sinpeso': return { kg: 0, reps: 10 };
    case 'tiempo': return { kg: 0, reps: 30 };
  }
};

/** Sube o baja el peso un escalón, el que tenga sentido para ese ejercicio. */
export const escalon = (e: Ejercicio, a: Ajustes, s: Serie, hacia: 1 | -1): Serie => {
  if (e.modo === 'placas') {
    const l = listaPlacas(placasDe(e.id, a)), i = placaCercana(l, s.kg);
    return { ...s, kg: l[Math.max(0, Math.min(l.length - 1, i + hacia))] ?? s.kg };
  }
  const paso = e.modo === 'mancuernas' ? a.saltoMancuernas : e.modo === 'discos' ? 2.5 : 1.25;
  const min = e.modo === 'discos' ? pesoBarra(e, a) : 0;
  const { discos: _, ...r } = s;
  return { ...r, kg: Math.max(min, redondea(s.kg + paso * hacia)) };
};

export const cambiaReps = (e: Ejercicio, s: Serie, hacia: 1 | -1): Serie => ({ ...s, reps: Math.max(1, e.modo === 'tiempo' ? Math.max(5, s.reps + 5 * hacia) : s.reps + hacia) });
export const conPeso = (e: Ejercicio) => e.modo !== 'sinpeso' && e.modo !== 'tiempo';
