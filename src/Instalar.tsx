import { useState } from 'react';

const enNavegador = () => {
  const nav = navigator as Navigator & { standalone?: boolean };
  return !matchMedia('(display-mode: standalone)').matches && !nav.standalone && matchMedia('(pointer: coarse)').matches;
};
let cerrado = false;

/** Lo que se apunta en el navegador no aparece en la app instalada: hay que avisarlo antes de empezar. */
export const Instalar = () => {
  const [ver, pon] = useState(() => enNavegador() && !cerrado);
  return ver ? (
    <div className="aviso" style={{ marginBottom: 14 }}>
      <b>Instálala antes de empezar.</b> Toca Compartir y «Añadir a pantalla de inicio», y ábrela desde el icono. Lo que hagas aquí, en el navegador, no aparecerá allí.
      <br /><button type="button" className="enlace" onClick={() => { cerrado = true; pon(false); }}>Ahora no</button>
    </div>
  ) : null;
};
