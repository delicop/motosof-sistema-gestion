import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bike,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { clienteApi } from '../api/clienteApi';
import { EstadoVacio } from '../components/EstadoVacio';
import { ModalVentana } from '../components/ModalVentana';
import type { Cliente, ClientePayload } from '../types';

interface PropsClientesModulo {
  alNotificar: (tipo: 'exito' | 'error', texto: string) => void;
}

const FORMULARIO_INICIAL: ClientePayload = {
  documento: '',
  nombre: '',
  apellido: '',
  telefono: '',
  correo: '',
  direccion: '',
};

/**
 * Módulo CRUD de Clientes de Motosof.
 * Gestiona propietarios de motocicletas con búsqueda instantánea y validaciones.
 */
export function ClientesModulo({ alNotificar }: PropsClientesModulo) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null);
  const [formulario, setFormulario] = useState<ClientePayload>(FORMULARIO_INICIAL);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  const cargarClientes = useCallback(
    async (termino: string) => {
      setCargando(true);
      try {
        const datos = await clienteApi.listarClientes(termino);
        setClientes(datos);
      } catch (error) {
        alNotificar(
          'error',
          error instanceof Error ? error.message : 'Error listando clientes.',
        );
      } finally {
        setCargando(false);
      }
    },
    [alNotificar],
  );

  useEffect(() => {
    const temporizador = setTimeout(() => cargarClientes(busqueda), 180);
    return () => clearTimeout(temporizador);
  }, [busqueda, cargarClientes]);

  const abrirModalCrear = () => {
    setClienteEditando(null);
    setFormulario(FORMULARIO_INICIAL);
    setErrorFormulario(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (cliente: Cliente) => {
    setClienteEditando(cliente);
    setFormulario({
      documento: cliente.documento,
      nombre: cliente.nombre,
      apellido: cliente.apellido,
      telefono: cliente.telefono,
      correo: cliente.correo ?? '',
      direccion: cliente.direccion ?? '',
    });
    setErrorFormulario(null);
    setModalAbierto(true);
  };

  const manejarEnvioFormulario = async (evento: FormEvent) => {
    evento.preventDefault();
    setErrorFormulario(null);

    if (
      !formulario.documento.trim() ||
      !formulario.nombre.trim() ||
      !formulario.apellido.trim() ||
      !formulario.telefono.trim()
    ) {
      setErrorFormulario('Completa documento, nombre, apellido y teléfono.');
      return;
    }

    setGuardando(true);
    try {
      if (clienteEditando) {
        await clienteApi.actualizarCliente(clienteEditando.id, formulario);
        alNotificar('exito', `Cliente ${formulario.nombre} ${formulario.apellido} actualizado.`);
      } else {
        await clienteApi.crearCliente(formulario);
        alNotificar('exito', `Cliente ${formulario.nombre} ${formulario.apellido} registrado.`);
      }
      setModalAbierto(false);
      cargarClientes(busqueda);
    } catch (error) {
      setErrorFormulario(
        error instanceof Error ? error.message : 'No se pudo guardar el cliente.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const manejarEliminar = async (cliente: Cliente) => {
    const confirmado = window.confirm(
      `¿Eliminar al cliente ${cliente.nombre} ${cliente.apellido}?`,
    );
    if (!confirmado) return;

    try {
      await clienteApi.eliminarCliente(cliente.id);
      alNotificar('exito', 'Cliente eliminado correctamente.');
      cargarClientes(busqueda);
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'No se pudo eliminar el cliente.',
      );
    }
  };

  return (
    <section className="space-y-6 animate-reveal">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-garage-accent">
            Directorio de propietarios
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight text-garage-asphalt">
            Clientes
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Administra los datos de contacto de los dueños de motocicletas.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirModalCrear}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-garage-accent px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-600/20 transition hover:-translate-y-0.5 hover:bg-garage-accentHover"
        >
          <Plus className="h-4 w-4" />
          Nuevo cliente
        </button>
      </div>

      {/* Buscador */}
      <div className="flex items-center gap-3 rounded-xl border border-garage-border bg-white px-4 py-3 shadow-sm">
        <Search className="h-5 w-5 text-zinc-400" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por documento, nombre, teléfono o correo..."
          className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
        <span className="shrink-0 rounded-md bg-garage-canvas px-2.5 py-1 font-mono text-xs font-semibold text-zinc-600">
          {clientes.length} reg.
        </span>
      </div>

      {cargando ? (
        <div className="space-y-3 rounded-xl border border-garage-border bg-white p-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-14 animate-pulse rounded-lg bg-garage-canvas" />
          ))}
        </div>
      ) : clientes.length === 0 ? (
        <EstadoVacio
          icono={<Users className="h-6 w-6" />}
          titulo={busqueda ? 'Sin resultados' : 'Aún no hay clientes'}
          descripcion={
            busqueda
              ? 'Intenta con otro documento, nombre o teléfono.'
              : 'Registra tu primer cliente para asociarle motocicletas y órdenes de servicio.'
          }
          accion={
            !busqueda ? (
              <button
                type="button"
                onClick={abrirModalCrear}
                className="inline-flex items-center gap-2 rounded-lg bg-garage-accent px-4 py-2 text-sm font-semibold text-white hover:bg-garage-accentHover"
              >
                <Plus className="h-4 w-4" />
                Registrar cliente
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
                  <th className="px-5 py-3.5">Documento</th>
                  <th className="px-5 py-3.5">Cliente</th>
                  <th className="px-5 py-3.5">Contacto</th>
                  <th className="px-5 py-3.5">Motos</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-garage-border">
                {clientes.map((cliente) => (
                  <tr key={cliente.id} className="transition hover:bg-garage-canvas/40">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-zinc-700">
                      {cliente.documento}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-garage-asphalt">
                        {cliente.nombre} {cliente.apellido}
                      </div>
                      {cliente.direccion && (
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-zinc-500">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="max-w-xs truncate">{cliente.direccion}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 font-mono text-xs text-zinc-800">
                        <Phone className="h-3.5 w-3.5 text-garage-accent" />
                        {cliente.telefono}
                      </div>
                      {cliente.correo && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500">
                          <Mail className="h-3.5 w-3.5" />
                          {cliente.correo}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-garage-border bg-garage-canvas px-2.5 py-1 font-mono text-xs font-semibold text-garage-asphalt">
                        <Bike className="h-3.5 w-3.5 text-garage-accent" />
                        {cliente.total_motos ?? 0}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => abrirModalEditar(cliente)}
                          className="rounded-lg border border-garage-border bg-white p-2 text-zinc-600 transition hover:border-garage-accent hover:text-garage-accent"
                          title="Editar cliente"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => manejarEliminar(cliente)}
                          className="rounded-lg border border-garage-border bg-white p-2 text-zinc-600 transition hover:border-rose-500 hover:text-rose-600"
                          title="Eliminar cliente"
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

      <ModalVentana
        abierto={modalAbierto}
        alCerrar={() => setModalAbierto(false)}
        titulo={clienteEditando ? 'Editar cliente' : 'Registrar cliente'}
        subtitulo="Los campos marcados con * son obligatorios."
      >
        <form onSubmit={manejarEnvioFormulario} className="space-y-4">
          {errorFormulario && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {errorFormulario}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Documento *
              </label>
              <input
                type="text"
                required
                value={formulario.documento}
                onChange={(e) => setFormulario({ ...formulario, documento: e.target.value })}
                placeholder="Ej. 1020304050"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Teléfono *
              </label>
              <input
                type="tel"
                required
                value={formulario.telefono}
                onChange={(e) => setFormulario({ ...formulario, telefono: e.target.value })}
                placeholder="Ej. 3001234567"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Nombre *
              </label>
              <input
                type="text"
                required
                value={formulario.nombre}
                onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
                placeholder="Ej. Carlos"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Apellido *
              </label>
              <input
                type="text"
                required
                value={formulario.apellido}
                onChange={(e) => setFormulario({ ...formulario, apellido: e.target.value })}
                placeholder="Ej. Méndez"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
              Correo electrónico
            </label>
            <input
              type="email"
              value={formulario.correo ?? ''}
              onChange={(e) => setFormulario({ ...formulario, correo: e.target.value })}
              placeholder="cliente@correo.com"
              className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
              Dirección
            </label>
            <input
              type="text"
              value={formulario.direccion ?? ''}
              onChange={(e) => setFormulario({ ...formulario, direccion: e.target.value })}
              placeholder="Ej. Calle 10 # 20-30"
              className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-garage-border pt-4">
            <button
              type="button"
              onClick={() => setModalAbierto(false)}
              className="rounded-lg border border-garage-border bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="rounded-lg bg-garage-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-garage-accentHover disabled:opacity-60"
            >
              {guardando ? 'Guardando...' : clienteEditando ? 'Guardar cambios' : 'Registrar cliente'}
            </button>
          </div>
        </form>
      </ModalVentana>
    </section>
  );
}
