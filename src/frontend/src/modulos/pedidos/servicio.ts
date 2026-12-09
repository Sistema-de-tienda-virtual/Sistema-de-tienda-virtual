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

/** Ciclo del pedido (RN-22). */
export const ESTADOS_PEDIDO = ['CONFIRMADO', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const NOMBRE_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  CONFIRMADO: 'Confirmado',
  EN_PREPARACION: 'En preparación',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

export interface DireccionEntrega {
  direccion: string;
  barrio: string;
  ciudad: string;
  referencia: string | null;
  idZona: number;
  zona: string;
}

/** Fila del listado AD11 (HU-032). */
export interface Pedido {
  id: number;
  /** "AR-1052" */
  codigo: string;
  fechaCreacion: string;
  estado: EstadoPedido;
  total: number;
  idCliente: number;
  /** Nombre de la cuenta que compró. */
  cliente: string;
  correoCliente: string;
  /** Nombre del comprador guardado en el pedido (RN-G2). */
  comprador: string;
  destinatario: string;
  fechaEntrega: string;
  idFranja: number;
  horaInicio: string;
  horaFin: string;
  idRepartidor: number | null;
  repartidor: string | null;
  dedicatoria: string | null;
  fechaHoraEntregaReal: string | null;
  entrega: DireccionEntrega | null;
}

export interface ItemPedido {
  idProducto: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

/** Detalle AD12. */
export interface DetallePedido extends Pedido {
  items: ItemPedido[];
}

export interface FiltrosPedidos {
  estado?: string;
  fecha?: string;
  busqueda?: string;
}

export const servicioPedidos = {
  listarZonas: () => api.get<Zona[]>('/zonas'),
  /** `fecha` en formato YYYY-MM-DD, no anterior a hoy. */
  listarFranjas: (fecha: string) => api.get<Franja[]>('/franjas', { fecha }),

  /** HU-029: pedidos de la cuenta con sesión. */
  listarMios: () => api.get<Pedido[]>('/pedidos/mios'),
  /** HU-030: uno propio; el de otra cuenta responde SIN_PERMISO. */
  obtenerMio: (id: number) => api.get<DetallePedido>(`/pedidos/${id}`),

  listarAdmin: (filtros: FiltrosPedidos) => api.get<Pedido[]>('/admin/pedidos', { ...filtros }),
  obtenerAdmin: (id: number) => api.get<DetallePedido>(`/admin/pedidos/${id}`),
  cambiarEstadoAdmin: (id: number, estado: EstadoPedido) => api.put<DetallePedido>(`/admin/pedidos/${id}/estado`, { estado }),
  /** Repartidores activos (sección 6 del plan: los da el módulo usuarios). */
  listarRepartidores: () => api.get<Repartidor[]>('/admin/usuarios', { rol: 'REPARTIDOR', estado: 'ACTIVO' }),
  asignarRepartidor: (id: number, idRepartidor: number) => api.put<DetallePedido>(`/admin/pedidos/${id}/repartidor`, { idRepartidor }),

  /** AD70: zonas de cobertura (RN-23) y franjas con cupo (RN-24). */
  listarZonasAdmin: () => api.get<ZonaAdmin[]>('/admin/zonas'),
  crearZona: (nombre: string) => api.post<ZonaAdmin>('/admin/zonas', { nombre }),
  editarZona: (id: number, datos: { nombre: string; estado: EstadoConfiguracion }) => api.put<ZonaAdmin>(`/admin/zonas/${id}`, datos),
  listarFranjasAdmin: () => api.get<FranjaAdmin[]>('/admin/franjas'),
  crearFranja: (datos: DatosFranja) => api.post<FranjaAdmin>('/admin/franjas', datos),
  editarFranja: (id: number, datos: DatosFranja & { estado: EstadoConfiguracion }) => api.put<FranjaAdmin>(`/admin/franjas/${id}`, datos),
};

export type EstadoConfiguracion = 'ACTIVA' | 'INACTIVA';

/** Pedidos por entregar (de hoy en adelante) que usan la zona o la franja. */
export interface ZonaAdmin {
  id: number;
  nombre: string;
  estado: EstadoConfiguracion;
  pedidosPendientes: number;
}

export interface DatosFranja {
  /** HH:MM */
  horaInicio: string;
  horaFin: string;
  cupoMaximo: number;
}

export interface FranjaAdmin {
  id: number;
  /** HH:MM:SS */
  horaInicio: string;
  horaFin: string;
  cupoMaximo: number;
  estado: EstadoConfiguracion;
  pedidosPendientes: number;
}

export interface Repartidor {
  id: number;
  nombre: string;
  correo: string;
}

/** RN-29: único estado al que avanza cada uno; Entregado y Cancelado son finales. */
export const SIGUIENTE_ESTADO: Partial<Record<EstadoPedido, EstadoPedido>> = {
  CONFIRMADO: 'EN_PREPARACION',
  EN_PREPARACION: 'EN_CAMINO',
  EN_CAMINO: 'ENTREGADO',
};

/** HU-033 CA-3: solo se cancela antes de salir a reparto. */
export const ESTADOS_CANCELABLES: EstadoPedido[] = ['CONFIRMADO', 'EN_PREPARACION'];

/** { horaInicio: '08:00:00', horaFin: '10:00:00' } → "08:00 – 10:00" */
export function textoFranja({ horaInicio, horaFin }: Pick<Franja, 'horaInicio' | 'horaFin'>): string {
  return `${horaInicio.slice(0, 5)} – ${horaFin.slice(0, 5)}`;
}
