import type { Entreno } from '../tipos';

export const RUTINA: Entreno[] = [
  { id: 'pecho', nombre: 'Pecho', color: 0, tipo: 'fuerza', veces: 1, ejercicios: ['banca', 'curl'] },
  { id: 'espalda', nombre: 'Espalda', color: 1, tipo: 'fuerza', veces: 1, ejercicios: ['remo'] },
  { id: 'pierna', nombre: 'Pierna', color: 2, tipo: 'fuerza', veces: 1, ejercicios: ['prensa'] },
  { id: 'correr', nombre: 'Correr', color: 3, tipo: 'carrera', veces: 2, ejercicios: [] },
];
