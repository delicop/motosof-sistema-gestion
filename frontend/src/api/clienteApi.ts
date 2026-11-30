import type {
  ActualizarOrdenPayload,
  Cliente,
  ClientePayload,
  CrearOrdenItemPayload,
  CrearOrdenPayload,
  EstadisticasPanel,
  EstadoOrden,
  ModoConexion,
  MotoDetalle,
  MotoPayload,
  OrdenDetalle,
  OrdenResumen,
} from '../types';
import { almacenLocal } from './almacenLocal';

const API_BASE = '/api';

// Bandera interna que indica si la API en Rust respondió recientemente
let modoActual: ModoConexion = 'verificando';

/**
 * Ejecuta una petición HTTP hacia la API en Rust.
 * Si el servidor no está disponible (error de red o 502/503 del proxy),
 * ejecuta el respaldo interactivo local para que el frontend siga 100% operativo.
 */
async function peticionConRespaldo<T>(
  ruta: string,
  opciones: RequestInit | undefined,
  respaldoLocal: () => T,
): Promise<T> {
  if (modoActual === 'modo_local') {
    return respaldoLocal();
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_BASE}${ruta}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(opciones?.headers ?? {}),
      },
      ...opciones,
    });
  } catch {
    modoActual = 'modo_local';
    return respaldoLocal();
  }

  // Si el proxy de Vite responde 502/503/504 significa que Rust no está encendido
  if (respuesta.status === 502 || respuesta.status === 503 || respuesta.status === 504) {
    modoActual = 'modo_local';
    return respaldoLocal();
  }

  // Si devuelve HTML en lugar de JSON (ej. despliegue estático sin backend), activar modo local
  const tipoContenido = respuesta.headers.get('content-type') ?? '';
  if (respuesta.status !== 204 && !tipoContenido.includes('application/json')) {
    modoActual = 'modo_local';
    return respaldoLocal();
  }

  modoActual = 'api_rust';

  if (respuesta.status === 204) {
    return undefined as T;
  }

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje =
      (datos && typeof datos.error === 'string' && datos.error) ||
      `Error del servidor (${respuesta.status}).`;
    throw new Error(mensaje);
  }

  return datos as T;
}

export const clienteApi = {
  /** Comprueba si el backend en Rust está disponible y actualiza el estado de conexión. */
  async verificarConexion(): Promise<ModoConexion> {
    try {
      const resp = await fetch(`${API_BASE}/health`);
      const tipo = resp.headers.get('content-type') ?? '';
      if (resp.ok && tipo.includes('application/json')) {
        modoActual = 'api_rust';
        return modoActual;
      }
    } catch {
      // Backend apagado
    }
    modoActual = 'modo_local';
    return modoActual;
  },

  obtenerModoActual(): ModoConexion {
    return modoActual;
  },

  obtenerDashboard: () =>
    peticionConRespaldo<EstadisticasPanel>('/dashboard', undefined, () =>
      almacenLocal.dashboard(),
    ),

  // ==================== CLIENTES ====================
  listarClientes: (busqueda?: string) => {
    const params = busqueda?.trim() ? `?q=${encodeURIComponent(busqueda.trim())}` : '';
    return peticionConRespaldo<Cliente[]>(`/clientes${params}`, undefined, () =>
      almacenLocal.listarClientes(busqueda),
    );
  },

  crearCliente: (payload: ClientePayload) =>
    peticionConRespaldo<Cliente>(
      '/clientes',
      { method: 'POST', body: JSON.stringify(payload) },
      () => almacenLocal.crearCliente(payload),
    ),

  actualizarCliente: (id: string, payload: ClientePayload) =>
    peticionConRespaldo<Cliente>(
      `/clientes/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      () => almacenLocal.actualizarCliente(id, payload),
    ),

  eliminarCliente: (id: string) =>
    peticionConRespaldo<void>(
      `/clientes/${id}`,
      { method: 'DELETE' },
      () => almacenLocal.eliminarCliente(id),
    ),

  // ==================== MOTOCICLETAS ====================
  listarMotos: (busqueda?: string, clienteId?: string) => {
    const parametros = new URLSearchParams();
    if (busqueda?.trim()) parametros.set('q', busqueda.trim());
    if (clienteId) parametros.set('cliente_id', clienteId);
    const qs = parametros.toString();
    return peticionConRespaldo<MotoDetalle[]>(
      `/motos${qs ? `?${qs}` : ''}`,
      undefined,
      () => almacenLocal.listarMotos(busqueda, clienteId),
    );
  },

  crearMoto: (payload: MotoPayload) =>
    peticionConRespaldo<MotoDetalle>(
      '/motos',
      { method: 'POST', body: JSON.stringify(payload) },
      () => almacenLocal.crearMoto(payload),
    ),

  actualizarMoto: (id: string, payload: MotoPayload) =>
    peticionConRespaldo<MotoDetalle>(
      `/motos/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      () => almacenLocal.actualizarMoto(id, payload),
    ),

  eliminarMoto: (id: string) =>
    peticionConRespaldo<void>(
      `/motos/${id}`,
      { method: 'DELETE' },
      () => almacenLocal.eliminarMoto(id),
    ),

  // ==================== ÓRDENES DE SERVICIO ====================
  listarOrdenes: (busqueda?: string, estado?: string) => {
    const parametros = new URLSearchParams();
    if (busqueda?.trim()) parametros.set('q', busqueda.trim());
    if (estado && estado !== 'todos') parametros.set('estado', estado);
    const qs = parametros.toString();
    return peticionConRespaldo<OrdenResumen[]>(
      `/ordenes${qs ? `?${qs}` : ''}`,
      undefined,
      () => almacenLocal.listarOrdenes(busqueda, estado),
    );
  },

  obtenerOrden: (id: string) =>
    peticionConRespaldo<OrdenDetalle>(`/ordenes/${id}`, undefined, () =>
      almacenLocal.obtenerOrden(id),
    ),

  crearOrden: (payload: CrearOrdenPayload) =>
    peticionConRespaldo<OrdenDetalle>(
      '/ordenes',
      { method: 'POST', body: JSON.stringify(payload) },
      () => almacenLocal.crearOrden(payload),
    ),

  actualizarOrden: (id: string, payload: ActualizarOrdenPayload) =>
    peticionConRespaldo<OrdenDetalle>(
      `/ordenes/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      () => almacenLocal.actualizarOrden(id, payload),
    ),

  cambiarEstadoOrden: (id: string, estado: EstadoOrden) =>
    peticionConRespaldo<OrdenDetalle>(
      `/ordenes/${id}/estado`,
      { method: 'PATCH', body: JSON.stringify({ estado }) },
      () => almacenLocal.cambiarEstadoOrden(id, estado),
    ),

  eliminarOrden: (id: string) =>
    peticionConRespaldo<void>(
      `/ordenes/${id}`,
      { method: 'DELETE' },
      () => almacenLocal.eliminarOrden(id),
    ),

  agregarItemOrden: (ordenId: string, payload: CrearOrdenItemPayload) =>
    peticionConRespaldo<OrdenDetalle>(
      `/ordenes/${ordenId}/items`,
      { method: 'POST', body: JSON.stringify(payload) },
      () => almacenLocal.agregarItemOrden(ordenId, payload),
    ),

  eliminarItemOrden: (ordenId: string, itemId: string) =>
    peticionConRespaldo<OrdenDetalle>(
      `/ordenes/${ordenId}/items/${itemId}`,
      { method: 'DELETE' },
      () => almacenLocal.eliminarItemOrden(ordenId, itemId),
    ),
};
