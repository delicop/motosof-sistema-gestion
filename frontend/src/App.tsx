import { useCallback, useEffect, useState } from 'react';
import { clienteApi } from './api/clienteApi';
import { EstructuraLayout } from './components/EstructuraLayout';
import {
  NotificacionesToast,
  type MensajeNotificacion,
} from './components/NotificacionesToast';
import { ClientesModulo } from './pages/ClientesModulo';
import { MotocicletasModulo } from './pages/MotocicletasModulo';
import { OrdenesServicioModulo } from './pages/OrdenesServicioModulo';
import { PanelTallerModulo } from './pages/PanelTallerModulo';
import type { ModoConexion, PestanaPrincipal } from './types';

/**
 * Componente raíz de la aplicación Motosof.
 * Coordina la navegación entre módulos, el estado de conexión con Rust
 * y las notificaciones globales de retroalimentación al usuario.
 */
export default function App() {
  const [pestanaActiva, setPestanaActiva] = useState<PestanaPrincipal>('dashboard');
  const [ordenSeleccionadaId, setOrdenSeleccionadaId] = useState<string | null>(null);
  const [modoConexion, setModoConexion] = useState<ModoConexion>('verificando');
  const [notificaciones, setNotificaciones] = useState<MensajeNotificacion[]>([]);

  const notificar = useCallback((tipo: 'exito' | 'error', texto: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setNotificaciones((previas) => [...previas, { id, tipo, texto }]);
    setTimeout(() => {
      setNotificaciones((previas) => previas.filter((n) => n.id !== id));
    }, 4500);
  }, []);

  const descartarNotificacion = useCallback((id: number) => {
    setNotificaciones((previas) => previas.filter((n) => n.id !== id));
  }, []);

  useEffect(() => {
    clienteApi.verificarConexion().then(setModoConexion);
  }, [pestanaActiva]);

  const manejarAbrirOrden = (ordenId: string) => {
    setOrdenSeleccionadaId(ordenId);
    setPestanaActiva('ordenes');
  };

  return (
    <>
      <EstructuraLayout
        pestanaActiva={pestanaActiva}
        alSeleccionarPestana={setPestanaActiva}
        modoConexion={modoConexion}
      >
        {pestanaActiva === 'dashboard' && (
          <PanelTallerModulo
            alNavegar={setPestanaActiva}
            alAbrirOrden={manejarAbrirOrden}
            alNotificar={notificar}
          />
        )}

        {pestanaActiva === 'ordenes' && (
          <OrdenesServicioModulo
            ordenInicialId={ordenSeleccionadaId}
            alLimpiarOrdenInicial={() => setOrdenSeleccionadaId(null)}
            alNotificar={notificar}
          />
        )}

        {pestanaActiva === 'motos' && (
          <MotocicletasModulo alNotificar={notificar} />
        )}

        {pestanaActiva === 'clientes' && (
          <ClientesModulo alNotificar={notificar} />
        )}
      </EstructuraLayout>

      <NotificacionesToast
        notificaciones={notificaciones}
        alDescartar={descartarNotificacion}
      />
    </>
  );
}
