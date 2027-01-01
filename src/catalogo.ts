import type { Ajustes, Ejercicio, Entreno, Grupo, Modo } from './tipos';

export const DISCOS = [25, 20, 15, 10, 5, 2.5, 1.25];

/** Color, texto encima, ancho y alto de cada disco en la barra. */
export const DISCO: Record<number, { color: string; tinta: string; ancho: number; alto: number; radio: number }> = {
  25: { color: '#C8202C', tinta: '#FFFFFF', ancho: 26, alto: 100, radio: 52 },
  20: { color: '#1450A8', tinta: '#FFFFFF', ancho: 23, alto: 92, radio: 50 },
  15: { color: '#F2B705', tinta: '#14171A', ancho: 20, alto: 82, radio: 46 },
  10: { color: '#1E7A46', tinta: '#FFFFFF', ancho: 18, alto: 71, radio: 41 },
  5: { color: '#FFFFFF', tinta: '#14171A', ancho: 15, alto: 57, radio: 33 },
  2.5: { color: '#14171A', tinta: '#FFFFFF', ancho: 12, alto: 45, radio: 25 },
  1.25: { color: '#5D666E', tinta: '#FFFFFF', ancho: 10, alto: 35, radio: 20 },
};

export const COLORES = [
  { fondo: '#C8202C', tinta: '#FFFFFF', nombre: 'rojo' },
  { fondo: '#1E7A46', tinta: '#FFFFFF', nombre: 'verde' },
  { fondo: '#F2B705', tinta: '#14171A', nombre: 'amarillo' },
  { fondo: '#1450A8', tinta: '#FFFFFF', nombre: 'azul' },
  { fondo: '#7A3E9D', tinta: '#FFFFFF', nombre: 'morado' },
  { fondo: '#14171A', tinta: '#FFFFFF', nombre: 'negro' },
] as const;

export const color = (i: number) => COLORES[i] ?? COLORES[0];

export const COLOR_GRUPO: Record<Grupo, number> = { Pecho: 0, Espalda: 1, Hombro: 0, Bíceps: 0, Tríceps: 1, Pierna: 2, Abdomen: 4 };
export const GRUPOS = Object.keys(COLOR_GRUPO) as Grupo[];

export const NOMBRE_MODO: Record<Modo, string> = {
  discos: 'Discos', mancuernas: 'Mancuernas', placas: 'Placas', lastre: 'Lastre', sinpeso: 'Sin peso', tiempo: 'Tiempo',
};

type Fila = [id: string, nombre: string, modo: Modo, barra?: Ejercicio['barra']];

const TABLA: Record<Grupo, Fila[]> = {
  Pecho: [
    ['banca', 'Press banca', 'discos'], ['inclinado', 'Press inclinado', 'mancuernas'], ['aperturas', 'Aperturas en máquina', 'placas'],
    ['inclinadomaq', 'Press inclinado en máquina', 'placas'], ['planomanc', 'Press plano', 'mancuernas'], ['pressmaq', 'Press de pecho en máquina', 'placas'],
    ['cruces', 'Cruces en polea', 'placas'], ['fondos', 'Fondos en paralelas', 'lastre'], ['flexiones', 'Flexiones', 'sinpeso'],
  ],
  Espalda: [
    ['dominadas', 'Dominadas con lastre', 'lastre'], ['remo', 'Remo abierto', 'placas'], ['pajaros', 'Aperturas inversas', 'placas'],
    ['jalon', 'Jalón al pecho', 'placas'], ['remobarra', 'Remo con barra', 'discos'], ['remomanc', 'Remo a una mano', 'mancuernas'],
    ['muerto', 'Peso muerto', 'discos'], ['pullover', 'Pullover en polea', 'placas'], ['hiper', 'Extensión lumbar', 'sinpeso'],
  ],
  Hombro: [
    ['militar', 'Press militar', 'mancuernas'], ['militarbarra', 'Press militar con barra', 'discos'], ['militarmaq', 'Press militar en máquina', 'placas'],
    ['laterales', 'Elevaciones laterales', 'mancuernas'], ['frontales', 'Elevaciones frontales', 'mancuernas'], ['facepull', 'Face pull', 'placas'],
  ],
  Bíceps: [
    ['curl', 'Curl de bíceps', 'mancuernas'], ['predicador', 'Curl predicador', 'placas'], ['curlbarra', 'Curl con barra', 'discos'],
    ['martillo', 'Curl martillo', 'mancuernas'], ['curlpolea', 'Curl en polea', 'placas'], ['concentrado', 'Curl concentrado', 'mancuernas'],
  ],
  Tríceps: [
    ['triceps', 'Tríceps en V', 'placas'], ['tricepsalto', 'Tríceps por encima', 'placas'], ['patada', 'Patada de tríceps', 'placas'],
    ['frances', 'Press francés', 'discos'], ['cerrado', 'Press cerrado', 'discos'], ['fondosbanco', 'Fondos en banco', 'sinpeso'],
  ],
  Pierna: [
    ['prensa', 'Prensa', 'discos', 'ninguna'], ['multipower', 'Sentadilla multipower', 'discos', 'multipower'], ['femoral', 'Curl femoral', 'placas'],
    ['cuadriceps', 'Extensión de cuádriceps', 'placas'], ['gemelo', 'Gemelo en máquina', 'placas'], ['sentadilla', 'Sentadilla', 'discos'],
    ['rumano', 'Peso muerto rumano', 'discos'], ['zancada', 'Zancadas', 'mancuernas'], ['bulgara', 'Sentadilla búlgara', 'mancuernas'],
    ['hipthrust', 'Hip thrust', 'discos'], ['abductores', 'Abductores', 'placas'], ['gemelosentado', 'Gemelo sentado', 'discos', 'ninguna'],
  ],
  Abdomen: [
    ['crunch', 'Crunch', 'sinpeso'], ['plancha', 'Plancha', 'tiempo'], ['elevpiernas', 'Elevación de piernas', 'sinpeso'],
    ['crunchpolea', 'Crunch en polea', 'placas'], ['giroruso', 'Giro ruso', 'lastre'], ['rueda', 'Rueda abdominal', 'sinpeso'],
  ],
};

export const EJERCICIOS: Ejercicio[] = GRUPOS.flatMap((grupo) =>
  TABLA[grupo].map(([id, nombre, modo, barra]) => ({ id, nombre, grupo, modo, ...(modo === 'discos' ? { barra: barra ?? 'banca' } : {}) })),
);

const POR_ID = new Map(EJERCICIOS.map((e) => [e.id, e]));

/** Nunca falla: si una copia trae un ejercicio que aquí no existe, se sigue viendo. */
export const ejercicio = (id: string): Ejercicio => POR_ID.get(id) ?? { id, nombre: id, grupo: 'Abdomen', modo: 'sinpeso' };

export const RUTINA_INICIAL: Entreno[] = [
  { id: 'pecho', nombre: 'Pecho y bíceps', color: 0, tipo: 'fuerza', veces: 1, ejercicios: ['banca', 'inclinado', 'curl', 'militar', 'predicador', 'aperturas', 'inclinadomaq'] },
  { id: 'espalda', nombre: 'Espalda y tríceps', color: 1, tipo: 'fuerza', veces: 1, ejercicios: ['dominadas', 'triceps', 'remo', 'pajaros', 'patada'] },
  { id: 'pierna', nombre: 'Pierna', color: 2, tipo: 'fuerza', veces: 1, ejercicios: ['prensa', 'femoral', 'cuadriceps', 'gemelo'] },
  { id: 'correr', nombre: 'Correr', color: 3, tipo: 'carrera', veces: 2, ejercicios: [] },
];

export const AJUSTES_INICIALES: Ajustes = {
  barra: 20,
  multipower: 20,
  discos: DISCOS,
  saltoMancuernas: 1,
  placas: { primera: 5, ultima: 60, salto: 5 },
  maquinas: {},
  avisoCopia: 7,
  ultimaCopia: null,
};
