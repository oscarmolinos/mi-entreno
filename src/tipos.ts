/** Cómo se apunta el peso de un ejercicio. */
export type Modo = 'discos' | 'mancuernas' | 'placas' | 'lastre' | 'sinpeso' | 'tiempo';

export type Grupo = 'Pecho' | 'Espalda' | 'Hombro' | 'Bíceps' | 'Tríceps' | 'Pierna' | 'Abdomen';

export interface Ejercicio {
  id: string;
  nombre: string;
  grupo: Grupo;
  modo: Modo;
  /** Solo con discos: qué barra se suma a los discos. */
  barra?: 'banca' | 'multipower' | 'ninguna';
}

export interface Serie {
  /** Discos: total con la barra. Mancuernas: por mano. Placas: la elegida. Lastre: lo añadido. */
  kg: number;
  /** Repeticiones, o segundos en los ejercicios de tiempo. */
  reps: number;
  /** Discos puestos (por lado en la barra; todos en el lastre). Solo para volver a dibujarlos. */
  discos?: number[];
}

export interface Hecho {
  ejercicio: string;
  series: Serie[];
}

interface Comun {
  id: string;
  /** Id del entrenamiento de la rutina. */
  entreno: string;
  nombre: string;
  color: number;
  /** Día local, AAAA-MM-DD. */
  fecha: string;
  nota: string;
  /** Última modificación (ms). Al juntar copias gana la más reciente. */
  editado: number;
}

export interface Fuerza extends Comun {
  tipo: 'fuerza';
  /** Momento de empezar y de la última serie apuntada (ms). */
  inicio: number;
  ultima: number;
  minutos?: number;
  ejercicios: Hecho[];
}

export interface Carrera extends Comun {
  tipo: 'carrera';
  km: number;
  segundos: number;
  pulsaciones?: number;
  /** Segundos de cada kilómetro completo. */
  parciales: number[];
}

export type Registro = Fuerza | Carrera;

export interface Entreno {
  id: string;
  nombre: string;
  color: number;
  tipo: 'fuerza' | 'carrera';
  veces: number;
  ejercicios: string[];
}

/** La rutina que valía a partir de un lunes. Cada semana se compara con el plan que había entonces. */
export interface Plan {
  desde: string;
  entrenos: Entreno[];
}

export interface Placas {
  primera: number;
  ultima: number;
  salto: number;
}

export interface Ajustes {
  barra: number;
  multipower: number;
  discos: number[];
  saltoMancuernas: number;
  placas: Placas;
  /** Máquinas con placas distintas a las generales. */
  maquinas: Record<string, Placas>;
  /** Días entre avisos de copia; 0 = nunca. */
  avisoCopia: number;
  ultimaCopia: number | null;
}
