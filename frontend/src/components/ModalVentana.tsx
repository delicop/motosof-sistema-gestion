import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface PropsModalVentana {
  abierto: boolean;
  alCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  tamano?: 'md' | 'lg' | 'xl';
  children: ReactNode;
}

const CLASES_TAMANO = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

/**
 * Ventana modal reutilizable con cierre por tecla Escape y fondo desenfocado.
 */
export function ModalVentana({
  abierto,
  alCerrar,
  titulo,
  subtitulo,
  tamano = 'md',
  children,
}: PropsModalVentana) {
  useEffect(() => {
    if (!abierto) return;
    const manejarTeclaEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar();
    };
    window.addEventListener('keydown', manejarTeclaEscape);
    return () => window.removeEventListener('keydown', manejarTeclaEscape);
  }, [abierto, alCerrar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-garage-asphalt/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) alCerrar();
      }}
    >
      <div
        className={`animate-reveal flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-garage-border bg-white shadow-2xl ${CLASES_TAMANO[tamano]}`}
      >
        <div className="flex items-start justify-between border-b border-garage-border bg-garage-canvas/60 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-garage-asphalt">
              {titulo}
            </h2>
            {subtitulo && (
              <p className="mt-0.5 text-sm text-zinc-600">{subtitulo}</p>
            )}
          </div>
          <button
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-200/70 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-garage-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
