import { useEffect, useState } from 'react';
import { conservarAntiguo, empezarDeCero, estrenar, ponBorrador, useEstado } from '../almacen';
import { objetivo, totalSeries } from '../calculo';
import { Instalar } from '../Instalar';
import { cambia } from '../ruta';
import { Barra } from '../ui';
import { useVersionNueva } from '../version';
import { EditaEjercicios, EditaGimnasio, EditaSemana } from './Rutina';

const PASOS = [
  ['Tu semana', 'Añade cada entrenamiento que haces y cuántas veces por semana. No hace falta fijar los días.'],
  ['Tus ejercicios', 'Qué haces en cada entrenamiento y en qué orden. Luego podrás cambiarlo cuando quieras.'],
  ['Tu gimnasio', 'Para que los kilos salgan bien. Si no lo sabes, déjalo así y cámbialo otro día.'],
] as const;

export const Primeros = () => {
  const { borrador, antiguo } = useEstado();
  const paso = borrador?.paso ?? 0, entrenos = borrador?.entrenos ?? [];
  const [aviso, ponAviso] = useState('');
  useEffect(() => { scrollTo(0, 0); ponAviso(''); }, [paso]);
  useEffect(() => ponAviso(''), [borrador?.entrenos]);
  if (antiguo) return <Antiguo />;
  if (!borrador || !paso) return <Bienvenida />;

  const ve = (p: number) => void ponBorrador({ paso: p, entrenos });
  const hayFuerza = entrenos.some((e) => e.tipo === 'fuerza');
  const siguiente = () => {
    if (paso === 1) {
      if (!entrenos.length) return ponAviso('Añade al menos un entrenamiento.');
      if (entrenos.some((e) => !e.nombre.trim())) return ponAviso('Ponle nombre a todos los entrenamientos.');
      return ve(hayFuerza ? 2 : 3);
    }
    if (paso === 2) return ve(3);
    void estrenar(entrenos.map((e) => ({ ...e, nombre: e.nombre.trim() })));
    cambia('/');
  };
  const vacios = entrenos.filter((e) => e.tipo === 'fuerza' && !e.ejercicios.length);
  const [titulo, texto] = PASOS[paso - 1] ?? PASOS[0];
  return (
    <main className="pantalla">
      <p className="suave">Paso {paso} de 3</p>
      <h1>{titulo}</h1>
      <p style={{ marginTop: 6 }}>{texto}</p>
      {paso === 1 && <><EditaSemana />{entrenos.length > 0 && <p className="suave chico" style={{ marginTop: 12 }}>{objetivo(entrenos) === 1 ? '1 entrenamiento' : `${objetivo(entrenos)} entrenamientos`} por semana. Toca un color para cambiarlo.</p>}</>}
      {paso === 2 && <><EditaEjercicios />{vacios.length > 0 && <p className="suave chico" style={{ marginTop: 12 }}>Sin ejercicios todavía: {vacios.map((e) => e.nombre).join(', ')}. Puedes seguir y añadirlos mientras entrenas.</p>}</>}
      {paso === 3 && <EditaGimnasio />}
      <div className="hueco-pie" />
      <div className="pie">
        {aviso && <p className="aviso malo" role="alert" style={{ marginBottom: 10 }}>{aviso}</p>}
        <div className="fila">
          <button type="button" className="boton" style={{ width: 104, minHeight: 58, flex: 'none' }} onClick={() => ve(paso === 3 && !hayFuerza ? 1 : paso - 1)}>Atrás</button>
          <button type="button" className="boton lleno" onClick={siguiente}>{paso === 3 ? 'Empezar a usarla' : 'Siguiente'}</button>
        </div>
      </div>
    </main>
  );
};

const Bienvenida = () => {
  const { borrador } = useEstado();
  const nueva = useVersionNueva();
  return (
    <main className="pantalla">
      {nueva && <div className="aviso fila entre" style={{ marginBottom: 14 }}><span>Hay una versión nueva.</span><button type="button" className="enlace" onClick={nueva}>Actualizar</button></div>}
      <Instalar />
      <div style={{ margin: 'auto 0' }}>
        <Barra alto={190} discos={['#C8202C', '#1E7A46', '#F2B705', '#1450A8'].map((color) => ({ ancho: 38, alto: 170, color }))} />
        <h1 style={{ fontSize: 50, marginTop: 20 }}>Mi Entreno</h1>
        <p style={{ marginTop: 10, fontSize: 18, lineHeight: 1.45 }}>Crea tu rutina, apunta cada serie y mira cómo progresas. Todo se queda en tu móvil.</p>
      </div>
      <div className="pie">
        <button type="button" className="boton lleno" onClick={() => void ponBorrador({ paso: 1, entrenos: borrador?.entrenos ?? [] })}>{borrador?.entrenos.length ? 'Seguir con mi rutina' : 'Crear mi rutina'}</button>
        <div style={{ textAlign: 'center' }}><a className="enlace" href="#/copia">Tengo una copia de seguridad</a></div>
      </div>
    </main>
  );
};

/** Solo para quien usó la primera versión, que traía una rutina puesta. */
const Antiguo = () => {
  const { registros, encurso } = useEstado();
  const n = registros.length + (encurso && totalSeries(encurso.ejercicios) ? 1 : 0);
  return (
    <main className="pantalla">
      <h1 style={{ marginTop: 20 }}>Ahora se empieza de cero</h1>
      <p style={{ marginTop: 10, fontSize: 17, lineHeight: 1.45 }}>Esta versión ya no trae ninguna rutina puesta: la creas tú.</p>
      <p style={{ marginTop: 10, fontSize: 17, lineHeight: 1.45 }}>{n > 0 ? <>En este móvil hay <b>{n === 1 ? '1 entrenamiento' : `${n} entrenamientos`}</b> de la versión anterior. ¿Qué hacemos con {n === 1 ? 'él' : 'ellos'}?</> : 'Dejaste un entrenamiento empezado, sin ninguna serie.'}</p>
      <div style={{ display: 'grid', gap: 10, marginTop: 24 }}>
        <button type="button" className="boton lleno" onClick={() => void empezarDeCero()}>Borrar y empezar de cero</button>
        {n > 0 && <button type="button" className="boton" onClick={() => void conservarAntiguo()}>{n === 1 ? 'Conservarlo' : 'Conservarlos'}</button>}
      </div>
      <p className="suave chico" style={{ marginTop: 12 }}>Lo que borres no se puede recuperar, salvo que tengas una copia.</p>
    </main>
  );
};
