import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Genera el service worker con la lista de archivos de esta versión, para que la app funcione sin conexión. */
const sinConexion = (): Plugin => ({
  name: 'sin-conexion',
  apply: 'build',
  generateBundle(_, salida) {
    // Las fuentes vietnamitas y similares no hacen falta; el navegador las pediría solo si se usaran.
    const propios = Object.keys(salida).filter((f) => !/(vietnamese|latin-ext).*\.woff2$/.test(f));
    const publicos = readdirSync('public');
    const h = createHash('sha256');
    for (const f of propios) { const x = salida[f]!; h.update(f).update(x.type === 'chunk' ? x.code : x.source); }
    for (const f of publicos) h.update(f).update(readFileSync(`public/${f}`));
    const lista = ['./', ...new Set([...propios, ...publicos])].filter((f) => f !== 'index.html');
    const codigo = readFileSync('src/sw.js', 'utf8').replace('__VERSION__', h.digest('hex').slice(0, 12)).replace('__ARCHIVOS__', JSON.stringify(lista));
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: codigo });
  },
});

export default defineConfig({
  base: './',
  plugins: [react(), sinConexion()],
  build: { target: 'es2022' },
  test: { environment: 'node' },
});
