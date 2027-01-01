import { useSyncExternalStore } from 'react';

let espera: ServiceWorker | null = null;
const oyentes = new Set<() => void>();
const pon = (w: ServiceWorker | null) => { espera = w; oyentes.forEach((f) => f()); };

/** Función para actualizar si hay una versión nueva descargada; si no, null. */
export const useVersionNueva = () => {
  const w = useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => espera);
  return w ? () => w.postMessage('actualizar') : null;
};

export const registrarSinConexion = () => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const habia = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) location.reload(); });
  navigator.serviceWorker.register('./sw.js').then((r) => {
    const mira = (w: ServiceWorker | null) => w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) pon(w); });
    if (r.waiting && navigator.serviceWorker.controller) pon(r.waiting);
    mira(r.installing);
    r.addEventListener('updatefound', () => mira(r.installing));
    // En el iPhone la app puede pasar días abierta sin recargarse.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
};
