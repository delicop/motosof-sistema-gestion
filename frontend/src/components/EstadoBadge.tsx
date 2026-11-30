import type { EstadoOrden } from '../types';

/** Metadatos visuales y etiquetas en español para cada estado de orden de servicio. */
const ESTILOS_ESTADO: Record<
  EstadoOrden,
  { etiqueta: string; punto: string; clases: string }
> = {
  recibido: {
    etiqueta: 'Recibida',
    punto: 'bg-zinc-500',
    clases: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  },
  diagnostico: {
    etiqueta: 'En diagnóstico',
    punto: 'bg-amber-500',
    clases: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  en_proceso: {
    etiqueta: 'En reparación',
    punto: 'bg-orange-600',
    clases: 'bg-orange-50 text-orange-800 border-orange-300',
  },
  terminado: {
    etiqueta: 'Lista para entrega',
    punto: 'bg-emerald-600',
    clases: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
  entregado: {
    etiqueta: 'Entregada',
    punto: 'bg-sky-600',
    clases: 'bg-sky-50 text-sky-800 border-sky-300',
  },
  cancelado: {
    etiqueta: 'Cancelada',
    punto: 'bg-rose-600',
    clases: 'bg-rose-50 text-rose-800 border-rose-300',
  },
};

export const LISTA_ESTADOS_ORDEN: { valor: EstadoOrden; etiqueta: string }[] = [
  { valor: 'recibido', etiqueta: 'Recibida' },
  { valor: 'diagnostico', etiqueta: 'En diagnóstico' },
  { valor: 'en_proceso', etiqueta: 'En reparación' },
  { valor: 'terminado', etiqueta: 'Lista para entrega' },
  { valor: 'entregado', etiqueta: 'Entregada' },
  { valor: 'cancelado', etiqueta: 'Cancelada' },
];

/** Etiqueta visual semántica para el estado de una orden de servicio. */
export function EstadoBadge({ estado }: { estado: EstadoOrden }) {
  const configuracion = ESTILOS_ESTADO[estado] ?? ESTILOS_ESTADO.recibido;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${configuracion.clases}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${configuracion.punto}`} />
      {configuracion.etiqueta}
    </span>
  );
}
