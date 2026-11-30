/**
 * Tipos de dominio y utilidades de formato para el frontend de Motosof.
 * Comparten contrato exacto con la API REST en Rust (Axum + PostgreSQL).
 */

export type EstadoOrden =
  | 'recibido'
  | 'diagnostico'
  | 'en_proceso'
  | 'terminado'
  | 'entregado'
  | 'cancelado';

export type TipoItemOrden = 'repuesto' | 'mano_obra' | 'insumo';

export type PestanaPrincipal = 'dashboard' | 'ordenes' | 'motos' | 'clientes';

export type ModoConexion = 'verificando' | 'api_rust' | 'modo_local';

export interface Cliente {
  id: string;
  documento: string;
  nombre: string;
  apellido: string;
  telefono: string;
  correo: string | null;
  direccion: string | null;
  created_at: string;
  total_motos?: number;
}

export interface ClientePayload {
  documento: string;
  nombre: string;
  apellido: string;
  telefono: string;
  correo?: string;
  direccion?: string;
}

export interface MotoDetalle {
  id: string;
  cliente_id: string;
  cliente_nombre: string;
  cliente_telefono: string;
  placa: string;
  marca: string;
  modelo: string;
  anio: number | null;
  cilindraje: string;
  color: string | null;
  kilometraje: number;
  created_at: string;
}

export interface MotoPayload {
  cliente_id: string;
  placa: string;
  marca: string;
  modelo: string;
  anio?: number | null;
  cilindraje: string;
  color?: string;
  kilometraje?: number;
}

export interface OrdenItem {
  id: string;
  orden_id: string;
  tipo: TipoItemOrden;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  created_at: string;
}

export interface OrdenResumen {
  id: string;
  codigo: number;
  moto_id: string;
  moto_placa: string;
  moto_marca: string;
  moto_modelo: string;
  cliente_id: string;
  cliente_nombre: string;
  cliente_telefono: string;
  kilometraje_ingreso: number;
  descripcion_problema: string;
  diagnostico: string | null;
  estado: EstadoOrden;
  total: number;
  fecha_ingreso: string;
  fecha_entrega: string | null;
  total_items: number;
}

export interface OrdenDetalle extends OrdenResumen {
  items: OrdenItem[];
}

export interface CrearOrdenPayload {
  moto_id: string;
  kilometraje_ingreso: number;
  descripcion_problema: string;
  diagnostico?: string;
}

export interface ActualizarOrdenPayload {
  kilometraje_ingreso: number;
  descripcion_problema: string;
  diagnostico?: string;
  estado?: EstadoOrden;
}

export interface CrearOrdenItemPayload {
  tipo: TipoItemOrden;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
}

export interface EstadisticasPanel {
  total_clientes: number;
  total_motos: number;
  ordenes_activas: number;
  ordenes_terminadas: number;
  ingresos_totales: number;
  ordenes_recientes: OrdenResumen[];
}

/** Formatea valores numéricos en pesos colombianos (COP). */
export function formatearPesos(valor: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);
}

/** Genera el código visual de una orden de servicio (ej. OS-0001). */
export function formatearCodigoOrden(codigo: number): string {
  return `OS-${String(codigo).padStart(4, '0')}`;
}

/** Formatea fechas ISO en formato legible local colombiano. */
export function formatearFecha(iso: string): string {
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}
