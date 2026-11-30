import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  ClipboardList,
  DollarSign,
  Plus,
  RefreshCw,
  Users,
  Wrench,
} from 'lucide-react';
import { clienteApi } from '../api/clienteApi';
import { EstadoBadge } from '../components/EstadoBadge';
import { EstadoVacio } from '../components/EstadoVacio';
import {
  formatearCodigoOrden,
  formatearFecha,
  formatearPesos,
  type EstadisticasPanel,
  type PestanaPrincipal,
} from '../types';

interface PropsPanelTallerModulo {
  alNavegar: (pestana: PestanaPrincipal) => void;
  alAbrirOrden: (ordenId: string) => void;
  alNotificar: (tipo: 'exito' | 'error', texto: string) => void;
}

/**
 * Módulo de Panel de Operación (Dashboard) de Motosof.
 * Muestra indicadores clave del taller y las órdenes recientes con acceso directo.
 */
export function PanelTallerModulo({
  alNavegar,
  alAbrirOrden,
  alNotificar,
}: PropsPanelTallerModulo) {
  const [estadisticas, setEstadisticas] = useState<EstadisticasPanel | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarPanel = useCallback(async () => {
    setCargando(true);
    try {
      const datos = await clienteApi.obtenerDashboard();
      setEstadisticas(datos);
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'Error cargando el panel.',
      );
    } finally {
      setCargando(false);
    }
  }, [alNotificar]);

  useEffect(() => {
    cargarPanel();
  }, [cargarPanel]);

  const tarjetasKpi = [
    {
      etiqueta: 'Órdenes activas',
      valor: estadisticas ? String(estadisticas.ordenes_activas) : '—',
      ayuda: 'Motos en recepción, diagnóstico o reparación',
      icono: Wrench,
      destacada: true,
      destino: 'ordenes' as PestanaPrincipal,
    },
    {
      etiqueta: 'Clientes',
      valor: estadisticas ? String(estadisticas.total_clientes) : '—',
      ayuda: 'Propietarios registrados',
      icono: Users,
      destacada: false,
      destino: 'clientes' as PestanaPrincipal,
    },
    {
      etiqueta: 'Motocicletas',
      valor: estadisticas ? String(estadisticas.total_motos) : '—',
      ayuda: 'Vehículos en historial del taller',
      icono: Bike,
      destacada: false,
      destino: 'motos' as PestanaPrincipal,
    },
    {
      etiqueta: 'Facturación acumulada',
      valor: estadisticas ? formatearPesos(estadisticas.ingresos_totales) : '—',
      ayuda: `${estadisticas?.ordenes_terminadas ?? 0} órdenes listas o entregadas`,
      icono: DollarSign,
      destacada: false,
      destino: 'ordenes' as PestanaPrincipal,
    },
  ];

  return (
    <section className="space-y-8 animate-reveal">
      {/* Encabezado principal */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-garage-accent">
            Centro de control · Taller Motosof
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight text-garage-asphalt sm:text-5xl">
            Panel de Operación
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Resumen en tiempo real de motos en patio, clientes atendidos y órdenes de servicio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={cargarPanel}
            disabled={cargando}
            className="inline-flex items-center gap-2 rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => alNavegar('ordenes')}
            className="inline-flex items-center gap-2 rounded-lg bg-garage-accent px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-600/20 transition hover:-translate-y-0.5 hover:bg-garage-accentHover"
          >
            <Plus className="h-4 w-4" />
            Ir a órdenes
          </button>
        </div>
      </div>

      {/* Tarjetas de indicadores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tarjetasKpi.map((tarjeta) => {
          const Icono = tarjeta.icono;
          return (
            <button
              key={tarjeta.etiqueta}
              type="button"
              onClick={() => alNavegar(tarjeta.destino)}
              className={`group rounded-xl border p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                tarjeta.destacada
                  ? 'border-garage-asphalt bg-garage-asphalt text-white shadow-lg'
                  : 'border-garage-border bg-white text-garage-asphalt shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-mono text-xs uppercase tracking-wider ${
                    tarjeta.destacada ? 'text-orange-400' : 'text-zinc-500'
                  }`}
                >
                  {tarjeta.etiqueta}
                </span>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    tarjeta.destacada
                      ? 'bg-garage-accent text-white'
                      : 'bg-garage-canvas text-garage-asphalt group-hover:bg-orange-50 group-hover:text-garage-accent'
                  }`}
                >
                  <Icono className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 font-display text-4xl font-extrabold tracking-tight">
                {cargando && !estadisticas ? (
                  <span className="inline-block h-9 w-24 animate-pulse rounded bg-zinc-200/40" />
                ) : (
                  tarjeta.valor
                )}
              </div>
              <p
                className={`mt-1 text-xs ${
                  tarjeta.destacada ? 'text-zinc-400' : 'text-zinc-500'
                }`}
              >
                {tarjeta.ayuda}
              </p>
            </button>
          );
        })}
      </div>

      {/* Órdenes recientes */}
      <div className="rounded-xl border border-garage-border bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-garage-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-garage-asphalt">
              Órdenes recientes en taller
            </h2>
            <p className="text-xs text-zinc-500">
              Selecciona una orden para ver su detalle, cambiar estado o agregar repuestos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => alNavegar('ordenes')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-garage-accent hover:text-garage-accentHover"
          >
            Ver todas las órdenes
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {cargando && !estadisticas ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-16 animate-pulse rounded-lg bg-garage-canvas"
              />
            ))}
          </div>
        ) : !estadisticas || estadisticas.ordenes_recientes.length === 0 ? (
          <div className="p-6">
            <EstadoVacio
              icono={<ClipboardList className="h-6 w-6" />}
              titulo="Sin órdenes registradas"
              descripcion="Abre la primera orden de servicio desde el módulo de Órdenes para hacer seguimiento."
              accion={
                <button
                  type="button"
                  onClick={() => alNavegar('ordenes')}
                  className="inline-flex items-center gap-2 rounded-lg bg-garage-accent px-4 py-2 text-sm font-semibold text-white hover:bg-garage-accentHover"
                >
                  <Plus className="h-4 w-4" />
                  Crear primera orden
                </button>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-garage-border">
            {estadisticas.ordenes_recientes.map((orden) => (
              <button
                key={orden.id}
                type="button"
                onClick={() => alAbrirOrden(orden.id)}
                className="flex w-full flex-col gap-3 px-6 py-4 text-left transition hover:bg-garage-canvas/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-zinc-500">
                    {formatearCodigoOrden(orden.codigo)}
                  </span>
                  <span className="plate-badge rounded px-2 py-0.5 text-xs font-bold">
                    {orden.moto_placa}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-garage-asphalt">
                      {orden.moto_marca} {orden.moto_modelo}{' '}
                      <span className="font-normal text-zinc-500">
                        · {orden.cliente_nombre}
                      </span>
                    </div>
                    <p className="line-clamp-1 text-xs text-zinc-600">
                      {orden.descripcion_problema}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-garage-asphalt">
                      {formatearPesos(orden.total)}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {formatearFecha(orden.fecha_ingreso)}
                    </div>
                  </div>
                  <EstadoBadge estado={orden.estado} />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
