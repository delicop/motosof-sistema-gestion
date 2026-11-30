import type { ReactNode } from 'react';

/**
 * Componente de estado vacío con ícono, título, explicación y acción principal sugerida.
 */
export function EstadoVacio({
  icono,
  titulo,
  descripcion,
  accion,
}: {
  icono: ReactNode;
  titulo: string;
  descripcion: string;
  accion?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-garage-border bg-white/80 px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-garage-canvas text-garage-accent">
        {icono}
      </div>
      <h3 className="font-display text-xl font-bold uppercase tracking-wide text-garage-asphalt">
        {titulo}
      </h3>
      <p className="mt-1 max-w-md text-sm text-zinc-600">{descripcion}</p>
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}
