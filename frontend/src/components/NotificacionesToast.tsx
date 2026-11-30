import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

export interface MensajeNotificacion {
  id: number;
  tipo: 'exito' | 'error';
  texto: string;
}

/**
 * Contenedor de notificaciones transitorias (toast) en la esquina inferior derecha.
 */
export function NotificacionesToast({
  notificaciones,
  alDescartar,
}: {
  notificaciones: MensajeNotificacion[];
  alDescartar: (id: number) => void;
}) {
  if (notificaciones.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2.5">
      {notificaciones.map((item) => (
        <div
          key={item.id}
          className={`animate-reveal flex items-start gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-xl ${
            item.tipo === 'exito'
              ? 'border-emerald-700/30 bg-garage-asphalt text-white'
              : 'border-rose-300 bg-rose-50 text-rose-900'
          }`}
        >
          {item.tipo === 'exito' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span className="flex-1 leading-snug">{item.texto}</span>
          <button
            type="button"
            onClick={() => alDescartar(item.id)}
            className="rounded p-0.5 opacity-70 transition hover:opacity-100"
            aria-label="Cerrar notificación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
