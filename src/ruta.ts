import { useSyncExternalStore } from 'react';

const actual = () => location.hash.replace(/^#/, '') || '/';
const suscribe = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };

let pasos = 0;

export const useRuta = () => useSyncExternalStore(suscribe, actual).split('/').filter(Boolean).map(decodeURIComponent);
export const ir = (r: string) => { pasos++; location.hash = r; };
/** Cambia de pantalla sin dejar la actual en el historial del navegador. */
export const cambia = (r: string) => { location.replace('#' + r); };
export const volver = (si = '/') => { if (pasos > 0) { pasos--; history.back(); } else cambia(si); };
