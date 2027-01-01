# Mi Entreno

Historial de fuerza y carrera para el móvil. Funciona sin conexión y guarda los datos solo en el dispositivo: no hay cuentas ni servidor.

**App:** https://oscarmolinos.github.io/mi-entreno/

## Instalarla en el iPhone

1. Abre la dirección de arriba en Safari o Chrome.
2. Compartir → «Añadir a pantalla de inicio».
3. Ábrela desde el icono. Lo que se apunta en el navegador y lo que se apunta desde el icono van por separado.

Guarda una copia de seguridad de vez en cuando: si se borra la app o se pierde el móvil, es la única forma de recuperar el historial.

## Publicar

Cada cambio en `main` se prueba y se publica solo. La primera vez hay que elegir **Settings → Pages → Source: GitHub Actions**.

## Desarrollo

```
npm install
npm run dev     # servidor local
npm test        # pruebas
npm run build   # versión publicable en dist/
```

| Archivo | Qué hace |
| --- | --- |
| `src/tipos.ts` | Forma de los datos |
| `src/catalogo.ts` | Ejercicios y ajustes por defecto |
| `src/calculo.ts` | Fechas, pesos, planes, semanas y récords |
| `src/progreso.ts`, `src/Grafica.tsx` | Métricas y gráficas |
| `src/datos.ts`, `src/almacen.ts` | Guardado en IndexedDB |
| `src/copia.ts` | Copia de seguridad y tabla para Excel |
| `src/figuras.js` | Dibujos de los ejercicios |
| `src/sw.js` | Funcionamiento sin conexión |
| `src/pantallas/` | Pantallas |

Si cambia la forma de los datos, hay que subir `VERSION` en `src/copia.ts` y convertir los antiguos al cargarlos.
