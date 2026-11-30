import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bike,
  Gauge,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react';
import { clienteApi } from '../api/clienteApi';
import { EstadoVacio } from '../components/EstadoVacio';
import { ModalVentana } from '../components/ModalVentana';
import type { Cliente, MotoDetalle, MotoPayload } from '../types';

interface PropsMotocicletasModulo {
  alNotificar: (tipo: 'exito' | 'error', texto: string) => void;
}

const FORMULARIO_INICIAL: MotoPayload = {
  cliente_id: '',
  placa: '',
  marca: '',
  modelo: '',
  anio: new Date().getFullYear(),
  cilindraje: '',
  color: '',
  kilometraje: 0,
};

/**
 * Módulo de gestión de Motocicletas de Motosof.
 * Permite registrar, buscar por placa o propietario, editar y eliminar motos.
 */
export function MotocicletasModulo({ alNotificar }: PropsMotocicletasModulo) {
  const [motos, setMotos] = useState<MotoDetalle[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [motoEditando, setMotoEditando] = useState<MotoDetalle | null>(null);
  const [formulario, setFormulario] = useState<MotoPayload>(FORMULARIO_INICIAL);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);

  const cargarMotos = useCallback(
    async (termino: string) => {
      setCargando(true);
      try {
        const [datosMotos, datosClientes] = await Promise.all([
          clienteApi.listarMotos(termino),
          clienteApi.listarClientes(),
        ]);
        setMotos(datosMotos);
        setClientes(datosClientes);
      } catch (error) {
        alNotificar(
          'error',
          error instanceof Error ? error.message : 'Error cargando motocicletas.',
        );
      } finally {
        setCargando(false);
      }
    },
    [alNotificar],
  );

  useEffect(() => {
    const temporizador = setTimeout(() => cargarMotos(busqueda), 180);
    return () => clearTimeout(temporizador);
  }, [busqueda, cargarMotos]);

  const abrirModalCrear = () => {
    setMotoEditando(null);
    setFormulario({
      ...FORMULARIO_INICIAL,
      cliente_id: clientes[0]?.id ?? '',
    });
    setErrorFormulario(null);
    setModalAbierto(true);
  };

  const abrirModalEditar = (moto: MotoDetalle) => {
    setMotoEditando(moto);
    setFormulario({
      cliente_id: moto.cliente_id,
      placa: moto.placa,
      marca: moto.marca,
      modelo: moto.modelo,
      anio: moto.anio,
      cilindraje: moto.cilindraje,
      color: moto.color ?? '',
      kilometraje: moto.kilometraje,
    });
    setErrorFormulario(null);
    setModalAbierto(true);
  };

  const manejarEnvioFormulario = async (evento: FormEvent) => {
    evento.preventDefault();
    setErrorFormulario(null);

    if (!formulario.cliente_id) {
      setErrorFormulario('Debes seleccionar el cliente propietario de la moto.');
      return;
    }

    setGuardando(true);
    try {
      const datosLimpios: MotoPayload = {
        ...formulario,
        placa: formulario.placa.trim().toUpperCase(),
        anio: formulario.anio ? Number(formulario.anio) : null,
        kilometraje: Number(formulario.kilometraje ?? 0),
      };
      if (motoEditando) {
        await clienteApi.actualizarMoto(motoEditando.id, datosLimpios);
        alNotificar('exito', `Motocicleta ${datosLimpios.placa} actualizada.`);
      } else {
        await clienteApi.crearMoto(datosLimpios);
        alNotificar('exito', `Motocicleta ${datosLimpios.placa} registrada.`);
      }
      setModalAbierto(false);
      cargarMotos(busqueda);
    } catch (error) {
      setErrorFormulario(
        error instanceof Error ? error.message : 'Error guardando la motocicleta.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const manejarEliminar = async (moto: MotoDetalle) => {
    const confirmado = window.confirm(
      `¿Eliminar la motocicleta ${moto.placa} (${moto.marca} ${moto.modelo})?`,
    );
    if (!confirmado) return;

    try {
      await clienteApi.eliminarMoto(moto.id);
      alNotificar('exito', 'Motocicleta eliminada correctamente.');
      cargarMotos(busqueda);
    } catch (error) {
      alNotificar(
        'error',
        error instanceof Error ? error.message : 'No se pudo eliminar la moto.',
      );
    }
  };

  return (
    <section className="space-y-6 animate-reveal">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-garage-accent">
            Parque automotor registrado
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-tight text-garage-asphalt">
            Motocicletas
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Controla placas, referencia técnica, kilometraje y propietario de cada motocicleta.
          </p>
        </div>

        <button
          type="button"
          onClick={abrirModalCrear}
          disabled={clientes.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-garage-accent px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-600/20 transition hover:-translate-y-0.5 hover:bg-garage-accentHover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Registrar moto
        </button>
      </div>

      {/* Buscador */}
      <div className="flex items-center gap-3 rounded-xl border border-garage-border bg-white px-4 py-3 shadow-sm">
        <Search className="h-5 w-5 text-zinc-400" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por placa, marca, modelo, cilindraje o propietario..."
          className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
        <span className="shrink-0 rounded-md bg-garage-canvas px-2.5 py-1 font-mono text-xs font-semibold text-zinc-600">
          {motos.length} motos
        </span>
      </div>

      {cargando ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-xl border border-garage-border bg-white" />
          ))}
        </div>
      ) : motos.length === 0 ? (
        <EstadoVacio
          icono={<Bike className="h-6 w-6" />}
          titulo={busqueda ? 'Sin motocicletas encontradas' : 'No hay motocicletas registradas'}
          descripcion={
            clientes.length === 0
              ? 'Registra primero un cliente para poder asociarle una motocicleta.'
              : 'Registra las motocicletas de tus clientes para gestionar sus mantenimientos.'
          }
          accion={
            clientes.length > 0 && !busqueda ? (
              <button
                type="button"
                onClick={abrirModalCrear}
                className="inline-flex items-center gap-2 rounded-lg bg-garage-accent px-4 py-2 text-sm font-semibold text-white hover:bg-garage-accentHover"
              >
                <Plus className="h-4 w-4" />
                Registrar primera moto
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {motos.map((moto) => (
            <article
              key={moto.id}
              className="flex flex-col justify-between rounded-xl border border-garage-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="plate-badge rounded-md px-3 py-1 text-sm font-bold">
                    {moto.placa}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => abrirModalEditar(moto)}
                      className="rounded-lg border border-garage-border p-1.5 text-zinc-500 transition hover:border-garage-accent hover:text-garage-accent"
                      title="Editar motocicleta"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => manejarEliminar(moto)}
                      className="rounded-lg border border-garage-border p-1.5 text-zinc-500 transition hover:border-rose-500 hover:text-rose-600"
                      title="Eliminar motocicleta"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-garage-asphalt">
                  {moto.marca} {moto.modelo}
                </h3>

                <div className="mt-2 flex flex-wrap gap-2 font-mono text-xs text-zinc-600">
                  <span className="rounded bg-garage-canvas px-2 py-0.5 font-semibold text-garage-asphalt">
                    {moto.cilindraje}
                  </span>
                  {moto.anio && (
                    <span className="rounded bg-garage-canvas px-2 py-0.5">
                      Modelo {moto.anio}
                    </span>
                  )}
                  {moto.color && (
                    <span className="rounded bg-garage-canvas px-2 py-0.5">
                      {moto.color}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-garage-border pt-3.5 text-xs text-zinc-600">
                <div className="flex items-center gap-1.5 font-medium text-zinc-800">
                  <User className="h-3.5 w-3.5 text-garage-accent" />
                  <span className="max-w-[160px] truncate">{moto.cliente_nombre}</span>
                </div>
                <div className="flex items-center gap-1 font-mono font-semibold text-zinc-700">
                  <Gauge className="h-3.5 w-3.5 text-zinc-400" />
                  {moto.kilometraje.toLocaleString('es-CO')} km
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ModalVentana
        abierto={modalAbierto}
        alCerrar={() => setModalAbierto(false)}
        titulo={motoEditando ? 'Editar motocicleta' : 'Registrar motocicleta'}
        subtitulo="Asocia la motocicleta a su cliente propietario."
      >
        <form onSubmit={manejarEnvioFormulario} className="space-y-4">
          {errorFormulario && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {errorFormulario}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
              Cliente propietario *
            </label>
            <select
              required
              value={formulario.cliente_id}
              onChange={(e) => setFormulario({ ...formulario, cliente_id: e.target.value })}
              className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            >
              <option value="">Selecciona un cliente...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} {c.apellido} — Doc. {c.documento}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Placa *
              </label>
              <input
                type="text"
                required
                value={formulario.placa}
                onChange={(e) =>
                  setFormulario({ ...formulario, placa: e.target.value.toUpperCase() })
                }
                placeholder="Ej. MTO24A"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 font-mono text-sm uppercase focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Cilindraje *
              </label>
              <input
                type="text"
                required
                value={formulario.cilindraje}
                onChange={(e) => setFormulario({ ...formulario, cilindraje: e.target.value })}
                placeholder="Ej. 200cc"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Marca *
              </label>
              <input
                type="text"
                required
                value={formulario.marca}
                onChange={(e) => setFormulario({ ...formulario, marca: e.target.value })}
                placeholder="Ej. Bajaj"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Modelo *
              </label>
              <input
                type="text"
                required
                value={formulario.modelo}
                onChange={(e) => setFormulario({ ...formulario, modelo: e.target.value })}
                placeholder="Ej. Pulsar NS 200"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Año
              </label>
              <input
                type="number"
                min={1970}
                max={2035}
                value={formulario.anio ?? ''}
                onChange={(e) =>
                  setFormulario({
                    ...formulario,
                    anio: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="Ej. 2024"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
                Color
              </label>
              <input
                type="text"
                value={formulario.color ?? ''}
                onChange={(e) => setFormulario({ ...formulario, color: e.target.value })}
                placeholder="Ej. Negro Mate"
                className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-700">
              Kilometraje actual
            </label>
            <input
              type="number"
              min={0}
              value={formulario.kilometraje ?? 0}
              onChange={(e) =>
                setFormulario({ ...formulario, kilometraje: Number(e.target.value) || 0 })
              }
              className="w-full rounded-lg border border-garage-border bg-white px-3.5 py-2.5 font-mono text-sm focus:border-garage-accent focus:outline-none focus:ring-2 focus:ring-orange-500/20"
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
              {guardando ? 'Guardando...' : motoEditando ? 'Guardar cambios' : 'Registrar moto'}
            </button>
          </div>
        </form>
      </ModalVentana>
    </section>
  );
}
