import '@fontsource-variable/archivo/wdth.css';
import './estilo.css';
import { StrictMode, useEffect, useReducer, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { cargar, reintentar, useEstado } from './almacen';
import { Apuntar } from './pantallas/Apuntar';
import { Biblioteca } from './pantallas/Biblioteca';
import { CarreraForm } from './pantallas/CarreraForm';
import { CopiaPantalla } from './pantallas/CopiaPantalla';
import { Historial } from './pantallas/Historial';
import { Inicio } from './pantallas/Inicio';
import { Lista } from './pantallas/Lista';
import { Primeros } from './pantallas/Primeros';
import { Progreso } from './pantallas/Progreso';
import { Editar, Resumen } from './pantallas/Resumen';
import { Gimnasio, Rutina } from './pantallas/Rutina';
import { useRuta } from './ruta';
import { registrarSinConexion } from './version';

const Pantalla = () => {
  const [p, a, b, c] = useRuta();
  const { planes } = useEstado();
  // Cambiar de día o de pestaña dentro de la misma pantalla no mueve la página.
  const previa = useRef(p);
  useEffect(() => { if (p !== previa.current || (p !== 'historial' && p !== 'progreso')) scrollTo(0, 0); previa.current = p; }, [p, a]);
  // Sin rutina solo se puede crearla o recuperar una copia.
  if (!planes.length && !(p === 'copia' || (p === 'biblioteca' && a === 'rutina'))) return <Primeros />;
  switch (p) {
    case 'apuntar': return <Apuntar i={Number(a) || 0} />;
    case 'lista': return <Lista />;
    case 'resumen': return <Resumen />;
    case 'editar': return <Editar key={a} id={a ?? ''} entreno={b} fecha={c} />;
    case 'biblioteca': return <Biblioteca para={a ?? 'sesion'} arg={b} />;
    case 'historial': return <Historial fecha={a} />;
    case 'progreso': return <Progreso ver={a} id={b} />;
    case 'carrera': return <CarreraForm key={a} id={a ?? 'nueva'} fecha={b} entreno={c} />;
    case 'rutina': return <Rutina />;
    case 'gimnasio': return <Gimnasio />;
    case 'copia': return <CopiaPantalla />;
    default: return <Inicio />;
  }
};

const App = () => {
  const { fase, sinGuardar } = useEstado();
  // Al volver a la app puede ser otro día.
  const [, repinta] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const f = () => { if (!document.hidden) repinta(); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);

  if (fase === 'cargando') return null;
  if (fase === 'error')
    return (
      <main className="pantalla">
        <h1>No se puede abrir tu historial</h1>
        <p style={{ margin: '12px 0 18px', fontSize: 17 }}>El móvil no deja leer los datos ahora mismo. No se han borrado. Cierra la app del todo y vuelve a abrirla; si estás en una ventana privada, usa una normal.</p>
        <button type="button" className="boton lleno" onClick={() => location.reload()}>Volver a intentarlo</button>
      </main>
    );
  return (
    <>
      {sinGuardar && <div className="arriba fila entre" role="alert"><span>El último cambio no se ha guardado. No cierres la app.</span><button type="button" className="enlace" onClick={() => void reintentar()}>Reintentar</button></div>}
      <Pantalla />
    </>
  );
};

void cargar();
createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
registrarSinConexion();
