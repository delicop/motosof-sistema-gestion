import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  ArrowLeft,
  ClipboardList,
  Eye,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { clienteApi } from '../api/clienteApi';
import { EstadoBadge, LISTA_ESTADOS_ORDEN } from '../components/EstadoBadge';
import { EstadoVacio } from '../components/EstadoVacio';
import {
  formatearCodigoOrden,
  formatearFecha,
  formatearPesos,
  type CrearOrdenItemPayload,
  type CrearOrdenPayload,
  type EstadoOrden,
  type MotoDetalle,
  type OrdenDetalle,
  type OrdenResumen,
  type TipoItemOrden,
} from '../types';

interface PropsOrdenesServicioModulo {
  ordenInicialId: string | null;
  alLimpiarOrdenInicial: () => void;
  alNotificar: (tipo: 'exito' | 'error', texto: string) => void;
}

type VistaModuloOrdenes = 'listado' | 'nuevaOrden' | 'detalle';

const ETIQUETA_TIPO_ITEM: Record<TipoItemOrden, string> = {
  repuesto: 'Repuesto',
  mano_obra: 'Mano de obra',
  insumo: 'Insumo',
};

/**
 * Componente principal del módulo de Órdenes de Servicio para Motosof (GA7-220501096-AA4-EV03).
 * Implementa navegación fluida entre tres vistas internas:
 * - "listado": tabla filtrable por placa, cliente, motocicleta y estado.
 * - "nuevaOrden": formulario de ingreso de motocicleta al taller.
 * - "detalle": cambio de estado, diagnóstico técnico e ítems con cálculo automático del total.
 */
export function OrdenesServicioModulo({
  ordenInicialId,
  alLimpiarOrdenInicial,
  alNotificar,
}: PropsOrdenesServicioModulo) {
  // Controla la vista activa del módulo ("listado", "nuevaOrden" o "detalle")
  const [vistaActiva, setVistaActiva] = useState<VistaModuloOrdenes>('listado');

  // Datos principales y filtros
  const [ordenes, setOrdenes] = useState<OrdenResumen[]>([]);
  const [motos, setMotos] = useState<MotoDetalle[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState<string>('todos');
  const [cargando, setCargando] = useState(true);

  // Estado del formulario para registrar una nueva orden
  const [nuevaOrden, setNuevaOrden] = useState<CrearOrdenPayload>({
    moto_id: '',
    kilometraje_ingreso: 0,
    descripcion_problema: '',
    diagnostico: '',
  });
  const [guardandoNueva, setGuardandoNueva] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  // Estado de la vista de detalle de una orden seleccionada
  const [ordenDetalle, setOrdenDetalle] = useState<OrdenDetalle | null>(null);
  const [borradorProblema, setBorradorProblema] = useState('');
  const [borradorDiagnostico, setBorradorDiagnostico] = useState('');
  const [borradorKilometraje, setBorradorKilometraje] = useState(0);
  const [guardandoDetalle, setGuardandoDetalle] = useState(false);

  // Estado del formulario para agregar repuestos / mano de obra / insumos
  const [nuevoItem, setNuevoItem] = useState<CrearOrdenItemPayload>({
    tipo: 'repuesto',
    descripcion: '',
    cantidad: 1,
    precio_unitario: 0,
  });
  const [agregandoItem, setAgregandoItem] = useState(false);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    try {
      const [listaOrdenes, listaMotos] = await Promise.all([
        clienteApi.listarOrdenes(),
        clienteApi.listarMotos(),
      ]);
      setOrdenes(listaOrdenes);
      setMotos(listaMotos);
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'Error cargando las órdenes.',
      );
    } finally {
      setCargando(false);
    }
  }, [alNotificar]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirDetalleOrden = useCallback(
    async (id: string) => {
      try {
        const detalle = await clienteApi.obtenerOrden(id);
        setOrdenDetalle(detalle);
        setBorradorProblema(detalle.descripcion_problema);
        setBorradorDiagnostico(detalle.diagnostico ?? '');
        setBorradorKilometraje(detalle.kilometraje_ingreso);
        setVistaActiva('detalle');
      } catch (error) {
        alNotificar(
          'error',
          error instanceof Error ? error.message : 'No se pudo abrir la orden.',
        );
      }
    },
    [alNotificar],
  );

  // Permite abrir directamente una orden cuando se navega desde el Panel de Operación
  useEffect(() => {
    if (ordenInicialId) {
      abrirDetalleOrden(ordenInicialId);
      alLimpiarOrdenInicial();
    }
  }, [ordenInicialId, abrirDetalleOrden, alLimpiarOrdenInicial]);

  const abrirVistaNuevaOrden = () => {
    const primeraMoto = motos[0];
    setNuevaOrden({
      moto_id: primeraMoto?.id ?? '',
      kilometraje_ingreso: primeraMoto?.kilometraje ?? 0,
      descripcion_problema: '',
      diagnostico: '',
    });
    setErrorFormulario(null);
    setVistaActiva('nuevaOrden');
  };

  // Actualiza los campos del formulario de nueva orden según el atributo "name"
  const manejarCambioInput = (
    evento: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = evento.target;

    if (name === 'moto_id') {
      const motoSeleccionada = motos.find((m) => m.id === value);
      setNuevaOrden((previa) => ({
        ...previa,
        moto_id: value,
        kilometraje_ingreso: motoSeleccionada
          ? motoSeleccionada.kilometraje
          : previa.kilometraje_ingreso,
      }));
      return;
    }

    setNuevaOrden((previa) => ({
      ...previa,
      [name]: name === 'kilometraje_ingreso' ? Number(value) || 0 : value,
    }));
  };

  // Envía el formulario de nueva orden y abre su detalle para gestionar repuestos
  const manejarEnvioFormulario = async (evento: FormEvent) => {
    evento.preventDefault();
    setErrorFormulario(null);

    if (!nuevaOrden.moto_id) {
      setErrorFormulario('Selecciona la motocicleta que ingresa al taller.');
      return;
    }
    if (!nuevaOrden.descripcion_problema.trim()) {
      setErrorFormulario('Describe el problema o servicio solicitado.');
      return;
    }

    setGuardandoNueva(true);
    try {
      const creada = await clienteApi.crearOrden({
        ...nuevaOrden,
        kilometraje_ingreso: Number(nuevaOrden.kilometraje_ingreso) || 0,
      });
      alNotificar('exito', `Orden ${formatearCodigoOrden(creada.codigo)} registrada.`);
      await cargarDatos();
      setOrdenDetalle(creada);
      setBorradorProblema(creada.descripcion_problema);
      setBorradorDiagnostico(creada.diagnostico ?? '');
      setBorradorKilometraje(creada.kilometraje_ingreso);
      setVistaActiva('detalle');
    } catch (error) {
      setErrorFormulario(
        error instanceof Error ? error.message : 'No se pudo registrar la orden.',
      );
    } finally {
      setGuardandoNueva(false);
    }
  };

  const manejarCambioEstado = async (estado: EstadoOrden) => {
    if (!ordenDetalle) return;
    try {
      const actualizada = await clienteApi.cambiarEstadoOrden(ordenDetalle.id, estado);
      setOrdenDetalle(actualizada);
      alNotificar('exito', 'Estado de la orden actualizado.');
      cargarDatos();
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'Error cambiando el estado.',
      );
    }
  };

  const manejarGuardarNotas = async () => {
    if (!ordenDetalle) return;
    setGuardandoDetalle(true);
    try {
      const actualizada = await clienteApi.actualizarOrden(ordenDetalle.id, {
        kilometraje_ingreso: Number(borradorKilometraje) || 0,
        descripcion_problema: borradorProblema,
        diagnostico: borradorDiagnostico,
      });
      setOrdenDetalle(actualizada);
      alNotificar('exito', 'Diagnóstico y datos técnicos guardados.');
      cargarDatos();
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'Error guardando notas técnicas.',
      );
    } finally {
      setGuardandoDetalle(false);
    }
  };

  const manejarAgregarItem = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!ordenDetalle) return;
    if (!nuevoItem.descripcion.trim()) {
      alNotificar('error', 'Escribe la descripción del repuesto o mano de obra.');
      return;
    }

    setAgregandoItem(true);
    try {
      const actualizada = await clienteApi.agregarItemOrden(ordenDetalle.id, {
        tipo: nuevoItem.tipo,
        descripcion: nuevoItem.descripcion.trim(),
        cantidad: Number(nuevoItem.cantidad) || 1,
        precio_unitario: Number(nuevoItem.precio_unitario) || 0,
      });
      setOrdenDetalle(actualizada);
      setNuevoItem({
        tipo: 'repuesto',
        descripcion: '',
        cantidad: 1,
        precio_unitario: 0,
      });
      alNotificar('exito', 'Ítem agregado y total recalculado.');
      cargarDatos();
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'Error agregando el ítem.',
      );
    } finally {
      setAgregandoItem(false);
    }
  };

  const manejarEliminarItem = async (itemId: string) => {
    if (!ordenDetalle) return;
    try {
      const actualizada = await clienteApi.eliminarItemOrden(ordenDetalle.id, itemId);
      setOrdenDetalle(actualizada);
      alNotificar('exito', 'Ítem eliminado de la orden.');
      cargarDatos();
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'Error eliminando el ítem.',
      );
    }
  };

  const manejarEliminarOrden = async (orden: OrdenResumen) => {
    const confirmado = window.confirm(
      `¿Eliminar la orden ${formatearCodigoOrden(orden.codigo)} de la moto ${orden.moto_placa}?`,
    );
    if (!confirmado) return;

    try {
      await clienteApi.eliminarOrden(orden.id);
      if (ordenDetalle?.id === orden.id) {
        setOrdenDetalle(null);
        setVistaActiva('listado');
      }
      alNotificar('exito', 'Orden eliminada correctamente.');
      cargarDatos();
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'No se pudo eliminar la orden.',
      );
    }
  };

  // Filtra las órdenes en tiempo real según el texto buscado y el estado elegido
  const ordenesFiltradas = ordenes.filter((orden) => {
    const coincideEstado =
      estadoFiltro === 'todos' || orden.estado === estadoFiltro;
    const termino = busqueda.trim().toLowerCase();
    const coincideTexto =
      !termino ||
      orden.moto_placa.toLowerCase().includes(termino) ||
      orden.cliente_nombre.toLowerCase().includes(termino) ||
      orden.moto_marca.toLowerCase().includes(termino) ||
      orden.moto_modelo.toLowerCase().includes(termino) ||
      orden.descripcion_problema.toLowerCase().includes(termino) ||
      formatearCodigoOrden(orden.codigo).toLowerCase().includes(termino);
    return coincideEstado && coincideTexto;
  });

  return (
    <section className="space-y-6 animate-reveal">
      {/* Encabezado y navegación interna del módulo */}
      <header className="flex flex-col gap-4 border-b border-garage-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-garage-accent">
            Flujo de taller y facturación
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight text-garage-asphalt">
            Órdenes de Servicio
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Gestión de ingreso, diagnóstico, repuestos y estado de motocicletas en Motosof.
          </p>
        </div>

        {/* Pestañas internas del módulo */}
        <nav
          aria-label="Navegación interna de órdenes"
          className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-garage-border bg-white p-1.5 shadow-sm"
        >
          <button
            type="button"
            onClick={() => setVistaActiva('listado')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              vistaActiva === 'listado'
                ? 'bg-garage-asphalt text-white shadow-sm'
                : 'text-zinc-700 hover:bg-garage-canvas'
            }`}
          >
            Ver Órdenes ({ordenes.length})
          </button>

          <button
            type="button"
            onClick={abrirVistaNuevaOrden}
            disabled={motos.length === 0}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
              vistaActiva === 'nuevaOrden'
                ? 'bg-garage-accent text-white shadow-sm'
                : 'text-garage-accent hover:bg-orange-50'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva Orden
          </button>

          {ordenDetalle && (
            <button
              type="button"
              onClick={() => setVistaActiva('detalle')}
              className={`rounded-lg px-3.5 py-2 font-mono text-xs font-semibold transition ${
                vistaActiva === 'detalle'
                  ? 'bg-garage-asphalt text-white shadow-sm'
                  : 'text-zinc-700 hover:bg-garage-canvas'
              }`}
            >
              Detalle {formatearCodigoOrden(ordenDetalle.codigo)}
            </button>
          )}
        </nav>
      </header>

      {/* ==================== VISTA 1: LISTADO ==================== */}
      {vistaActiva === 'listado' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-3 rounded-xl border border-garage-border bg-white px-4 py-2.5 shadow-sm">
              <Search className="h-5 w-5 text-zinc-400" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por placa, cliente, moto, # orden o falla..."
                className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
              />
            </div>

            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              aria-label="Filtrar por estado"
              className="rounded-xl border border-garage-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm focus:border-garage-accent focus:outline-none"
            >
              <option value="todos">Todos los estados</option>
              {LISTA_ESTADOS_ORDEN.map((est) => (
                <option key={est.valor} value={est.valor}>
                  {est.etiqueta}
                </option>
              ))}
            </select>
          </div>

          {cargando ? (
            <div className="space-y-3 rounded-xl border border-garage-border bg-white p-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-16 animate-pulse rounded-lg bg-garage-canvas" />
              ))}
            </div>
          ) : ordenesFiltradas.length === 0 ? (
            <EstadoVacio
              icono={<ClipboardList className="h-6 w-6" />}
              titulo="No se encontraron órdenes"
              descripcion={
                motos.length === 0
                  ? 'Primero registra un cliente y una motocicleta para abrir una orden de servicio.'
                  : 'Ajusta el filtro de búsqueda o registra una nueva orden de servicio.'
              }
              accion={
                motos.length > 0 ? (
                  <button
                    type="button"
                    onClick={abrirVistaNuevaOrden}
                    className="inline-flex items-center gap-2 rounded-lg bg-garage-accent px-4 py-2 text-sm font-semibold text-white hover:bg-garage-accentHover"
                  >
                    <Plus className="h-4 w-4" />
                    Abrir nueva orden
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-garage-border bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-garage-border bg-garage-canvas/70 font-mono text-[11px] uppercase tracking-wider text-zinc-600">
                      <th className="px-5 py-3.5">Orden</th>
                      <th className="px-5 py-3.5">Placa y Motocicleta</th>
                      <th className="px-5 py-3.5">Cliente</th>
                      <th className="px-5 py-3.5">Servicio / Falla</th>
                      <th className="px-5 py-3.5">Estado</th>
                      <th className="px-5 py-3.5 text-right">Total</th>
                      <th className="px-5 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garage-border">
                    {ordenesFiltradas.map((orden) => (
                      <tr
                        key={orden.id}
                        className="transition hover:bg-garage-canvas/40"
                      >
                        <td className="px-5 py-4 align-top">
                          <div className="font-mono text-xs font-bold text-garage-asphalt">
                            {formatearCodigoOrden(orden.codigo)}
                          </div>
                          <div className="mt-0.5 text-[11px] text-zinc-500">
                            {formatearFecha(orden.fecha_ingreso)}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <span className="plate-badge rounded px-2 py-0.5 text-[11px] font-bold">
                            {orden.moto_placa}
                          </span>
                          <div className="mt-1 font-semibold text-garage-asphalt">
                            {orden.moto_marca} {orden.moto_modelo}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="font-medium text-zinc-800">
                            {orden.cliente_nombre}
                          </div>
                          <div className="font-mono text-xs text-zinc-500">
                            {orden.cliente_telefono}
                          </div>
                        </td>
                        <td className="max-w-xs px-5 py-4 align-top">
                          <p className="line-clamp-2 text-xs text-zinc-700">
                            {orden.descripcion_problema}
                          </p>
                          <span className="mt-1 inline-block font-mono text-[11px] text-zinc-500">
                            {orden.total_items} ítem(s)
                          </span>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <EstadoBadge estado={orden.estado} />
                        </td>
                        <td className="px-5 py-4 text-right align-top font-mono font-bold text-garage-asphalt">
                          {formatearPesos(orden.total)}
                        </td>
                        <td className="px-5 py-4 text-right align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirDetalleOrden(orden.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-garage-border bg-white px-2.5 py-1.5 text-xs font-semibold text-garage-asphalt transition hover:border-garage-accent hover:text-garage-accent"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Gestionar
                            </button>
                            <button
                              type="button"
                              onClick={() => manejarEliminarOrden(orden)}
                              className="rounded-lg border border-garage-border bg-white p-1.5 text-zinc-500 transition hover:border-rose-500 hover:text-rose-600"
                              title="Eliminar orden"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== VISTA 2: NUEVA ORDEN ==================== */}
      {vistaActiva === 'nuevaOrden' && (
        <div className="mx-auto max-w-2xl rounded-xl border border-garage-border bg-white p-6 shadow-sm animate-reveal">
          <div className="mb-5 flex items-center justify-between border-b border-garage-border pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-garage-asphalt">
                Registrar nueva orden de servicio
              </h2>
              <p className="text-xs text-zinc-500">
                Selecciona la motocicleta y documenta el motivo de ingreso al taller.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVistaActiva('listado')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-garage-border px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-garage-canvas"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </button>
          </div>

          <form onSubmit={manejarEnvioFormulario} className="space-y-4">
            {errorFormulario && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {errorFormulario}
              </div>
            )}

            <div>
              <label
                htmlFor="campo-moto"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
              >
                Motocicleta (Placa · Referencia · Propietario) *
              </label>
              <select
                id="campo-moto"
                name="moto_id"
                required
                value={nuevaOrden.moto_id}
                onChange={manejarCambioInput}
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="">Selecciona una motocicleta...</option>
                {motos.map((moto) => (
                  <option key={moto.id} value={moto.id}>
                    [{moto.placa}] {moto.marca} {moto.modelo} — {moto.cliente_nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="campo-km"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
              >
                Kilometraje de ingreso *
              </label>
              <input
                id="campo-km"
                type="number"
                name="kilometraje_ingreso"
                min={0}
                required
                value={nuevaOrden.kilometraje_ingreso}
                onChange={manejarCambioInput}
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 font-mono text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="campo-problema"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
              >
                Servicio solicitado / falla reportada *
              </label>
              <textarea
                id="campo-problema"
                name="descripcion_problema"
                rows={3}
                required
                value={nuevaOrden.descripcion_problema}
                onChange={manejarCambioInput}
                placeholder="Ej. Mantenimiento general, cambio de aceite y revisión de frenos..."
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="campo-diagnostico"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700"
              >
                Diagnóstico inicial (opcional)
              </label>
              <textarea
                id="campo-diagnostico"
                name="diagnostico"
                rows={2}
                value={nuevaOrden.diagnostico ?? ''}
                onChange={manejarCambioInput}
                placeholder="Observaciones iniciales del técnico..."
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div className="flex justify-end gap-2.5 border-t border-garage-border pt-4">
              <button
                type="button"
                onClick={() => setVistaActiva('listado')}
                className="rounded-lg border border-garage-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardandoNueva}
                className="rounded-lg bg-garage-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-garage-accentHover disabled:opacity-60"
              >
                {guardandoNueva ? 'Guardando...' : 'Guardar Orden'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== VISTA 3: DETALLE Y GESTIÓN ==================== */}
      {vistaActiva === 'detalle' && ordenDetalle && (
        <div className="space-y-6 rounded-xl border border-garage-border bg-white p-6 shadow-sm animate-reveal">
          <div className="flex flex-col gap-4 border-b border-garage-border pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-bold text-garage-accent">
                  {formatearCodigoOrden(ordenDetalle.codigo)}
                </span>
                <span className="plate-badge rounded px-2.5 py-0.5 text-xs font-bold">
                  {ordenDetalle.moto_placa}
                </span>
                <EstadoBadge estado={ordenDetalle.estado} />
              </div>
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-garage-asphalt">
                {ordenDetalle.moto_marca} {ordenDetalle.moto_modelo}
              </h2>
              <p className="text-xs text-zinc-600">
                Cliente: <strong>{ordenDetalle.cliente_nombre}</strong> · Tel.{' '}
                {ordenDetalle.cliente_telefono} · Ingreso:{' '}
                {formatearFecha(ordenDetalle.fecha_ingreso)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setVistaActiva('listado')}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-garage-border px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-garage-canvas"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al listado
            </button>
          </div>

          {/* Barra de cambio de estado */}
          <div className="rounded-xl border border-garage-border bg-garage-canvas/60 p-4">
            <p className="mb-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-zinc-600">
              Cambiar estado de reparación
            </p>
            <div className="flex flex-wrap gap-2">
              {LISTA_ESTADOS_ORDEN.map((est) => {
                const activo = ordenDetalle.estado === est.valor;
                return (
                  <button
                    key={est.valor}
                    type="button"
                    onClick={() => manejarCambioEstado(est.valor)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activo
                        ? 'bg-garage-asphalt text-white shadow-sm'
                        : 'border border-garage-border bg-white text-zinc-700 hover:border-garage-accent hover:text-garage-accent'
                    }`}
                  >
                    {est.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notas técnicas */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Problema reportado
              </label>
              <textarea
                rows={3}
                value={borradorProblema}
                onChange={(e) => setBorradorProblema(e.target.value)}
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Diagnóstico técnico
              </label>
              <textarea
                rows={3}
                value={borradorDiagnostico}
                onChange={(e) => setBorradorDiagnostico(e.target.value)}
                placeholder="Registra el diagnóstico del mecánico..."
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Km ingreso:
              </label>
              <input
                type="number"
                min={0}
                value={borradorKilometraje}
                onChange={(e) => setBorradorKilometraje(Number(e.target.value) || 0)}
                className="w-32 rounded-lg border border-garage-border px-3 py-1.5 font-mono text-sm focus:border-garage-accent focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={manejarGuardarNotas}
              disabled={guardandoDetalle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-garage-asphalt px-4 py-2 text-xs font-semibold text-white hover:bg-garage-steel disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {guardandoDetalle ? 'Guardando...' : 'Guardar diagnóstico'}
            </button>
          </div>

          {/* Repuestos y mano de obra */}
          <div className="border-t border-garage-border pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-garage-asphalt">
                Repuestos, insumos y mano de obra
              </h3>
              <div className="rounded-lg bg-garage-asphalt px-4 py-2 font-mono text-sm font-bold text-white">
                Total: {formatearPesos(ordenDetalle.total)}
              </div>
            </div>

            <form
              onSubmit={manejarAgregarItem}
              className="mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-garage-border bg-garage-canvas/50 p-3.5 sm:grid-cols-12"
            >
              <select
                value={nuevoItem.tipo}
                onChange={(e) =>
                  setNuevoItem({ ...nuevoItem, tipo: e.target.value as TipoItemOrden })
                }
                className="rounded-lg border border-garage-border bg-white px-2.5 py-2 text-xs font-semibold sm:col-span-2"
              >
                <option value="repuesto">Repuesto</option>
                <option value="mano_obra">Mano de obra</option>
                <option value="insumo">Insumo</option>
              </select>

              <input
                type="text"
                required
                value={nuevoItem.descripcion}
                onChange={(e) =>
                  setNuevoItem({ ...nuevoItem, descripcion: e.target.value })
                }
                placeholder="Descripción del repuesto o servicio..."
                className="rounded-lg border border-garage-border bg-white px-3 py-2 text-xs sm:col-span-5"
              />

              <input
                type="number"
                min={1}
                required
                value={nuevoItem.cantidad}
                onChange={(e) =>
                  setNuevoItem({
                    ...nuevoItem,
                    cantidad: Number(e.target.value) || 1,
                  })
                }
                placeholder="Cant."
                className="rounded-lg border border-garage-border bg-white px-2.5 py-2 font-mono text-xs sm:col-span-1"
              />

              <input
                type="number"
                min={0}
                step={500}
                required
                value={nuevoItem.precio_unitario}
                onChange={(e) =>
                  setNuevoItem({
                    ...nuevoItem,
                    precio_unitario: Number(e.target.value) || 0,
                  })
                }
                placeholder="Precio COP"
                className="rounded-lg border border-garage-border bg-white px-2.5 py-2 font-mono text-xs sm:col-span-2"
              />

              <button
                type="submit"
                disabled={agregandoItem}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-garage-accent px-3 py-2 text-xs font-semibold text-white hover:bg-garage-accentHover disabled:opacity-60 sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar
              </button>
            </form>

            {ordenDetalle.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-garage-border py-6 text-center text-xs text-zinc-500">
                Aún no se han agregado repuestos ni mano de obra a esta orden.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-garage-border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-garage-border bg-garage-canvas/70 font-mono uppercase text-zinc-600">
                      <th className="px-3.5 py-2.5">Tipo</th>
                      <th className="px-3.5 py-2.5">Descripción</th>
                      <th className="px-3.5 py-2.5 text-right">Cant.</th>
                      <th className="px-3.5 py-2.5 text-right">Unitario</th>
                      <th className="px-3.5 py-2.5 text-right">Subtotal</th>
                      <th className="px-3.5 py-2.5 text-right" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garage-border">
                    {ordenDetalle.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3.5 py-2.5 font-medium text-zinc-600">
                          {ETIQUETA_TIPO_ITEM[item.tipo] ?? item.tipo}
                        </td>
                        <td className="px-3.5 py-2.5 font-medium text-garage-asphalt">
                          {item.descripcion}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono">
                          {item.cantidad}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono">
                          {formatearPesos(item.precio_unitario)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-garage-asphalt">
                          {formatearPesos(item.subtotal)}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => manejarEliminarItem(item.id)}
                            className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Quitar ítem"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
