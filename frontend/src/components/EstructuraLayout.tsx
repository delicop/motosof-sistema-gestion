import { useState, type ReactNode } from 'react';
import {
  Bike,
  ClipboardList,
  Database,
  Gauge,
  Menu,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { ModoConexion, PestanaPrincipal } from '../types';

interface PropsEstructuraLayout {
  pestanaActiva: PestanaPrincipal;
  alSeleccionarPestana: (pestana: PestanaPrincipal) => void;
  modoConexion: ModoConexion;
  children: ReactNode;
}

const ELEMENTOS_MENU: {
  clave: PestanaPrincipal;
  etiqueta: string;
  subtitulo: string;
  icono: typeof Gauge;
}[] = [
  { clave: 'dashboard', etiqueta: 'Panel Taller', subtitulo: 'Resumen y KPIs', icono: Gauge },
  { clave: 'ordenes', etiqueta: 'Órdenes de Servicio', subtitulo: 'Diagnóstico e ítems', icono: ClipboardList },
  { clave: 'motos', etiqueta: 'Motocicletas', subtitulo: 'Placas y cilindraje', icono: Bike },
  { clave: 'clientes', etiqueta: 'Clientes', subtitulo: 'Propietarios', icono: Users },
];

/**
 * Contenedor principal con barra lateral de navegación adaptable a móvil y escritorio.
 * Muestra el estado de conexión con la API en Rust o el modo interactivo local.
 */
export function EstructuraLayout({
  pestanaActiva,
  alSeleccionarPestana,
  modoConexion,
  children,
}: PropsEstructuraLayout) {
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const manejarNavegacion = (pestana: PestanaPrincipal) => {
    alSeleccionarPestana(pestana);
    setMenuMovilAbierto(false);
  };

  const contenidoBarraLateral = (
    <div className="flex h-full flex-col bg-garage-asphalt text-zinc-100">
      {/* Encabezado de marca */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-garage-accent text-white shadow-lg shadow-orange-600/30">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-2xl font-extrabold uppercase leading-none tracking-wider text-white">
              MOTOSOF
            </div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
              Rust + React · SENA ADSO
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMenuMovilAbierto(false)}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Cerrar menú"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navegación principal */}
      <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Navegación principal">
        <p className="px-3 pb-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
          Operación del taller
        </p>
        {ELEMENTOS_MENU.map((item) => {
          const Icono = item.icono;
          const activa = pestanaActiva === item.clave;
          return (
            <button
              key={item.clave}
              type="button"
              onClick={() => manejarNavegacion(item.clave)}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                activa
                  ? 'bg-garage-accent text-white shadow-md shadow-orange-600/20'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icono
                className={`h-5 w-5 shrink-0 ${
                  activa ? 'text-white' : 'text-zinc-400 group-hover:text-orange-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-tight">
                  {item.etiqueta}
                </div>
                <div
                  className={`text-[11px] ${
                    activa ? 'text-orange-100' : 'text-zinc-500'
                  }`}
                >
                  {item.subtitulo}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Indicador de motor de datos */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg border border-white/10 bg-garage-steel/80 px-3.5 py-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              <Database className="h-3.5 w-3.5" />
              Datos
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <span
                className={`h-2 w-2 rounded-full ${
                  modoConexion === 'api_rust'
                    ? 'bg-emerald-400'
                    : modoConexion === 'modo_local'
                      ? 'bg-amber-400'
                      : 'bg-zinc-400'
                }`}
              />
              {modoConexion === 'api_rust'
                ? 'API Rust + PG'
                : modoConexion === 'modo_local'
                  ? 'Modo Local'
                  : 'Verificando'}
            </span>
          </div>
          <p className="mt-1 font-mono text-[10px] text-zinc-500">
            {modoConexion === 'api_rust'
              ? 'Axum :3001 · PostgreSQL 16'
              : 'Persistencia local interactiva'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Barra lateral fija en escritorio */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {contenidoBarraLateral}
      </aside>

      {/* Menú deslizable en móvil */}
      {menuMovilAbierto && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMenuMovilAbierto(false)}
        >
          <div
            className="h-full w-64"
            onClick={(evento) => evento.stopPropagation()}
          >
            {contenidoBarraLateral}
          </div>
        </div>
      )}

      {/* Área de contenido */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-garage-border bg-garage-canvas/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMenuMovilAbierto(true)}
            className="rounded-lg border border-garage-border bg-white p-2 text-garage-asphalt shadow-sm"
            aria-label="Abrir menú de navegación"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-xl font-extrabold uppercase tracking-wider text-garage-asphalt">
            MOTOSOF
          </span>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              modoConexion === 'api_rust' ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
