import { api } from '../../api/cliente';

/** Zona con cobertura de entrega (HU-023, RN-23). */
export interface Zona {
  id: number;
  nombre: string;
}

/** Franja de entrega con su cupo para una fecha (HU-024, RN-24, RN-G1). */
export interface Franja {
  id: number;
  /** HH:MM:SS */
  horaInicio: string;
  /** HH:MM:SS */
  horaFin: string;
  cupoMaximo: number;
  ocupados: number;
  disponibles: number;
  disponible: boolean;
  /** Por qué no se puede elegir: llena o, si la fecha es hoy, ya empezó. */
  motivo: 'SIN_CUPO' | 'HORA_PASADA' | null;
}

export const servicioPedidos = {
  listarZonas: () => api.get<Zona[]>('/zonas'),
  /** `fecha` en formato YYYY-MM-DD, no anterior a hoy. */
  listarFranjas: (fecha: string) => api.get<Franja[]>('/franjas', { fecha }),
};

/** { horaInicio: '08:00:00', horaFin: '10:00:00' } → "08:00 – 10:00" */
export function textoFranja({ horaInicio, horaFin }: Pick<Franja, 'horaInicio' | 'horaFin'>): string {
  return `${horaInicio.slice(0, 5)} – ${horaFin.slice(0, 5)}`;
}
