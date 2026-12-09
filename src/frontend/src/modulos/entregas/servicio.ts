import { api } from '../../api/cliente';
import type { EstadoPedido } from '../pedidos/servicio';

/** Lo que el repartidor necesita para entregar (HU-035 CA-1). */
export interface Entrega {
  id: number;
  /** "AR-0001" */
  codigo: string;
  estado: EstadoPedido;
  destinatario: string;
  dedicatoria: string | null;
  fechaEntrega: string;
  horaInicio: string;
  horaFin: string;
  fechaHoraEntregaReal: string | null;
  entrega: { direccion: string; barrio: string; ciudad: string; referencia: string | null; zona: string } | null;
}

export interface DetalleEntrega extends Entrega {
  items: { nombre: string; cantidad: number }[];
}

export const servicioEntregas = {
  /** D02: En preparación y En camino. D04: Entregadas y No entregadas. */
  listar: (vista: 'activas' | 'historial') => api.get<Entrega[]>('/repartidor/entregas', { vista }),
  obtener: (id: number) => api.get<DetalleEntrega>(`/repartidor/entregas/${id}`),
  /** HU-036: En camino, Entregado o No entregado (este último con motivo, CA-4). */
  cambiarEstado: (id: number, estado: 'EN_CAMINO' | 'ENTREGADO' | 'NO_ENTREGADO', motivo?: string) =>
    api.put<DetalleEntrega>(`/repartidor/entregas/${id}/estado`, { estado, motivo }),
};

/** "Carrera 5 # 10-20, Altico" */
export function textoDireccion(e: Entrega): string {
  return e.entrega ? `${e.entrega.direccion}, ${e.entrega.barrio}` : 'Sin dirección registrada';
}
