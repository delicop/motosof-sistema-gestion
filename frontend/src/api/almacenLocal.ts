import type {
  ActualizarOrdenPayload,
  Cliente,
  ClientePayload,
  CrearOrdenItemPayload,
  CrearOrdenPayload,
  EstadisticasPanel,
  EstadoOrden,
  MotoDetalle,
  MotoPayload,
  OrdenDetalle,
  OrdenItem,
  OrdenResumen,
} from '../types';

/**
 * Almacén interactivo en localStorage para el modo autónomo del frontend.
 * Permite probar navegación, búsqueda, filtros y CRUD completo de Motosof
 * cuando la API en Rust y PostgreSQL no están encendidas localmente.
 */

const CLAVE_STORAGE = 'motosof_datos_locales_v1';

interface MotoInterna {
  id: string;
  cliente_id: string;
  placa: string;
  marca: string;
  modelo: string;
  anio: number | null;
  cilindraje: string;
  color: string | null;
  kilometraje: number;
  created_at: string;
}

interface OrdenInterna {
  id: string;
  codigo: number;
  moto_id: string;
  kilometraje_ingreso: number;
  descripcion_problema: string;
  diagnostico: string | null;
  estado: EstadoOrden;
  total: number;
  fecha_ingreso: string;
  fecha_entrega: string | null;
}

interface BaseLocal {
  ultimoCodigoOrden: number;
  clientes: Cliente[];
  motos: MotoInterna[];
  ordenes: OrdenInterna[];
  items: OrdenItem[];
}

function generarId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function crearSemillaInicial(): BaseLocal {
  const ahora = new Date().toISOString();
  const haceDosHoras = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const cliente1 = '11111111-1111-4111-8111-111111111111';
  const cliente2 = '22222222-2222-4222-8222-222222222222';
  const cliente3 = '33333333-3333-4333-8333-333333333333';

  const moto1 = 'aaaa1111-1111-4111-8111-111111111111';
  const moto2 = 'bbbb2222-2222-4222-8222-222222222222';
  const moto3 = 'cccc3333-3333-4333-8333-333333333333';

  const orden1 = 'dddd1111-1111-4111-8111-111111111111';
  const orden2 = 'eeee2222-2222-4222-8222-222222222222';
  const orden3 = 'ffff3333-3333-4333-8333-333333333333';

  return {
    ultimoCodigoOrden: 3,
    clientes: [
      {
        id: cliente1,
        documento: '1020304050',
        nombre: 'Carlos',
        apellido: 'Méndez',
        telefono: '3001234567',
        correo: 'carlos.mendez@correo.com',
        direccion: 'Calle 10 # 20-30',
        created_at: ayer,
      },
      {
        id: cliente2,
        documento: '1122334455',
        nombre: 'Laura',
        apellido: 'Gómez',
        telefono: '3109876543',
        correo: 'laura.gomez@correo.com',
        direccion: 'Carrera 5 # 12-45',
        created_at: haceDosHoras,
      },
      {
        id: cliente3,
        documento: '1088234567',
        nombre: 'Andrés',
        apellido: 'Rojas',
        telefono: '3154448899',
        correo: 'andres.rojas@correo.com',
        direccion: 'Avenida 30 # 15-80',
        created_at: ahora,
      },
    ],
    motos: [
      {
        id: moto1,
        cliente_id: cliente1,
        placa: 'MTO24A',
        marca: 'Bajaj',
        modelo: 'Pulsar NS 200',
        anio: 2023,
        cilindraje: '200cc',
        color: 'Rojo Racing',
        kilometraje: 18400,
        created_at: ayer,
      },
      {
        id: moto2,
        cliente_id: cliente2,
        placa: 'NMX81B',
        marca: 'Yamaha',
        modelo: 'NMAX 155',
        anio: 2024,
        cilindraje: '155cc',
        color: 'Gris Mate',
        kilometraje: 9200,
        created_at: haceDosHoras,
      },
      {
        id: moto3,
        cliente_id: cliente3,
        placa: 'FTR45G',
        marca: 'Yamaha',
        modelo: 'MT-03',
        anio: 2022,
        cilindraje: '321cc',
        color: 'Negro Mate',
        kilometraje: 24100,
        created_at: ahora,
      },
    ],
    ordenes: [
      {
        id: orden1,
        codigo: 1,
        moto_id: moto1,
        kilometraje_ingreso: 18400,
        descripcion_problema: 'Mantenimiento general y cambio de aceite.',
        diagnostico: 'Aceite vencido y filtro de aire saturado. Se realiza afinación completa.',
        estado: 'en_proceso',
        total: 185000,
        fecha_ingreso: haceDosHoras,
        fecha_entrega: null,
      },
      {
        id: orden2,
        codigo: 2,
        moto_id: moto2,
        kilometraje_ingreso: 9200,
        descripcion_problema: 'Revisión de frenos y transmisión CVT.',
        diagnostico: 'Pastillas traseras desgastadas al 15%; correa en buen estado.',
        estado: 'terminado',
        total: 145000,
        fecha_ingreso: ayer,
        fecha_entrega: null,
      },
      {
        id: orden3,
        codigo: 3,
        moto_id: moto3,
        kilometraje_ingreso: 24100,
        descripcion_problema: 'Ruido metálico en el kit de arrastre al acelerar.',
        diagnostico: 'Cadena con eslabones rígidos y piñón trasero desgastado.',
        estado: 'diagnostico',
        total: 240000,
        fecha_ingreso: ahora,
        fecha_entrega: null,
      },
    ],
    items: [
      {
        id: generarId(),
        orden_id: orden1,
        tipo: 'insumo',
        descripcion: 'Aceite sintético Motul 7100 10W-40',
        cantidad: 2,
        precio_unitario: 48000,
        subtotal: 96000,
        created_at: haceDosHoras,
      },
      {
        id: generarId(),
        orden_id: orden1,
        tipo: 'repuesto',
        descripcion: 'Filtro de aire original Pulsar NS 200',
        cantidad: 1,
        precio_unitario: 29000,
        subtotal: 29000,
        created_at: haceDosHoras,
      },
      {
        id: generarId(),
        orden_id: orden1,
        tipo: 'mano_obra',
        descripcion: 'Mantenimiento preventivo general',
        cantidad: 1,
        precio_unitario: 60000,
        subtotal: 60000,
        created_at: haceDosHoras,
      },
      {
        id: generarId(),
        orden_id: orden2,
        tipo: 'repuesto',
        descripcion: 'Pastillas de freno traseras cerámicas NMAX',
        cantidad: 1,
        precio_unitario: 85000,
        subtotal: 85000,
        created_at: ayer,
      },
      {
        id: generarId(),
        orden_id: orden2,
        tipo: 'mano_obra',
        descripcion: 'Limpieza de transmisión CVT y cambio de pastillas',
        cantidad: 1,
        precio_unitario: 60000,
        subtotal: 60000,
        created_at: ayer,
      },
      {
        id: generarId(),
        orden_id: orden3,
        tipo: 'repuesto',
        descripcion: 'Kit de arrastre reforzado con O-Ring MT-03',
        cantidad: 1,
        precio_unitario: 185000,
        subtotal: 185000,
        created_at: ahora,
      },
      {
        id: generarId(),
        orden_id: orden3,
        tipo: 'mano_obra',
        descripcion: 'Instalación, alineación y tensión de kit de arrastre',
        cantidad: 1,
        precio_unitario: 55000,
        subtotal: 55000,
        created_at: ahora,
      },
    ],
  };
}

function leerBase(): BaseLocal {
  try {
    const raw = window.localStorage.getItem(CLAVE_STORAGE);
    if (raw) {
      return JSON.parse(raw) as BaseLocal;
    }
  } catch {
    // Si localStorage falla o está corrupto, se regenera la semilla
  }
  const inicial = crearSemillaInicial();
  guardarBase(inicial);
  return inicial;
}

function guardarBase(base: BaseLocal): void {
  try {
    window.localStorage.setItem(CLAVE_STORAGE, JSON.stringify(base));
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

function construirMotoDetalle(base: BaseLocal, moto: MotoInterna): MotoDetalle {
  const cliente = base.clientes.find((c) => c.id === moto.cliente_id);
  return {
    ...moto,
    cliente_nombre: cliente ? `${cliente.nombre} ${cliente.apellido}` : 'Cliente desconocido',
    cliente_telefono: cliente?.telefono ?? '—',
  };
}

function construirOrdenResumen(base: BaseLocal, orden: OrdenInterna): OrdenResumen {
  const moto = base.motos.find((m) => m.id === orden.moto_id);
  const cliente = moto
    ? base.clientes.find((c) => c.id === moto.cliente_id)
    : undefined;
  const totalItems = base.items.filter((i) => i.orden_id === orden.id).length;

  return {
    ...orden,
    moto_placa: moto?.placa ?? 'SIN-PLACA',
    moto_marca: moto?.marca ?? 'Moto',
    moto_modelo: moto?.modelo ?? '',
    cliente_id: cliente?.id ?? '',
    cliente_nombre: cliente ? `${cliente.nombre} ${cliente.apellido}` : 'Sin cliente',
    cliente_telefono: cliente?.telefono ?? '—',
    total_items: totalItems,
  };
}

function construirOrdenDetalle(base: BaseLocal, ordenId: string): OrdenDetalle {
  const orden = base.ordenes.find((o) => o.id === ordenId);
  if (!orden) {
    throw new Error('La orden de servicio solicitada no existe.');
  }
  return {
    ...construirOrdenResumen(base, orden),
    items: base.items.filter((i) => i.orden_id === orden.id),
  };
}

export const almacenLocal = {
  dashboard(): EstadisticasPanel {
    const base = leerBase();
    const resumenes = base.ordenes
      .map((o) => construirOrdenResumen(base, o))
      .sort((a, b) => b.fecha_ingreso.localeCompare(a.fecha_ingreso));

    return {
      total_clientes: base.clientes.length,
      total_motos: base.motos.length,
      ordenes_activas: base.ordenes.filter((o) =>
        ['recibido', 'diagnostico', 'en_proceso'].includes(o.estado),
      ).length,
      ordenes_terminadas: base.ordenes.filter((o) =>
        ['terminado', 'entregado'].includes(o.estado),
      ).length,
      ingresos_totales: base.ordenes
        .filter((o) => o.estado !== 'cancelado')
        .reduce((acc, o) => acc + o.total, 0),
      ordenes_recientes: resumenes.slice(0, 6),
    };
  },

  listarClientes(q?: string): Cliente[] {
    const base = leerBase();
    const termino = q?.trim().toLowerCase() ?? '';
    return base.clientes
      .filter((c) => {
        if (!termino) return true;
        return (
          c.documento.toLowerCase().includes(termino) ||
          `${c.nombre} ${c.apellido}`.toLowerCase().includes(termino) ||
          c.telefono.toLowerCase().includes(termino) ||
          (c.correo ?? '').toLowerCase().includes(termino)
        );
      })
      .map((c) => ({
        ...c,
        total_motos: base.motos.filter((m) => m.cliente_id === c.id).length,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  crearCliente(payload: ClientePayload): Cliente {
    const base = leerBase();
    const docLimpio = payload.documento.trim();
    if (base.clientes.some((c) => c.documento === docLimpio)) {
      throw new Error('Ya existe un cliente registrado con ese número de documento.');
    }
    const nuevo: Cliente = {
      id: generarId(),
      documento: docLimpio,
      nombre: payload.nombre.trim(),
      apellido: payload.apellido.trim(),
      telefono: payload.telefono.trim(),
      correo: payload.correo?.trim() || null,
      direccion: payload.direccion?.trim() || null,
      created_at: new Date().toISOString(),
      total_motos: 0,
    };
    base.clientes.unshift(nuevo);
    guardarBase(base);
    return nuevo;
  },

  actualizarCliente(id: string, payload: ClientePayload): Cliente {
    const base = leerBase();
    const indice = base.clientes.findIndex((c) => c.id === id);
    if (indice === -1) throw new Error('El cliente no existe.');
    const docLimpio = payload.documento.trim();
    if (base.clientes.some((c) => c.id !== id && c.documento === docLimpio)) {
      throw new Error('Ya existe otro cliente con ese número de documento.');
    }
    const actualizado: Cliente = {
      ...base.clientes[indice],
      documento: docLimpio,
      nombre: payload.nombre.trim(),
      apellido: payload.apellido.trim(),
      telefono: payload.telefono.trim(),
      correo: payload.correo?.trim() || null,
      direccion: payload.direccion?.trim() || null,
    };
    base.clientes[indice] = actualizado;
    guardarBase(base);
    return actualizado;
  },

  eliminarCliente(id: string): void {
    const base = leerBase();
    if (base.motos.some((m) => m.cliente_id === id)) {
      throw new Error('No se puede eliminar este cliente porque tiene motocicletas asociadas.');
    }
    base.clientes = base.clientes.filter((c) => c.id !== id);
    guardarBase(base);
  },

  listarMotos(q?: string, clienteId?: string): MotoDetalle[] {
    const base = leerBase();
    const termino = q?.trim().toLowerCase() ?? '';
    return base.motos
      .filter((m) => !clienteId || m.cliente_id === clienteId)
      .map((m) => construirMotoDetalle(base, m))
      .filter((m) => {
        if (!termino) return true;
        return (
          m.placa.toLowerCase().includes(termino) ||
          m.marca.toLowerCase().includes(termino) ||
          m.modelo.toLowerCase().includes(termino) ||
          m.cilindraje.toLowerCase().includes(termino) ||
          m.cliente_nombre.toLowerCase().includes(termino)
        );
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  crearMoto(payload: MotoPayload): MotoDetalle {
    const base = leerBase();
    const placa = payload.placa.trim().toUpperCase();
    if (base.motos.some((m) => m.placa === placa)) {
      throw new Error('Ya existe una motocicleta registrada con esa placa.');
    }
    const nueva: MotoInterna = {
      id: generarId(),
      cliente_id: payload.cliente_id,
      placa,
      marca: payload.marca.trim(),
      modelo: payload.modelo.trim(),
      anio: payload.anio ?? null,
      cilindraje: payload.cilindraje.trim(),
      color: payload.color?.trim() || null,
      kilometraje: payload.kilometraje ?? 0,
      created_at: new Date().toISOString(),
    };
    base.motos.unshift(nueva);
    guardarBase(base);
    return construirMotoDetalle(base, nueva);
  },

  actualizarMoto(id: string, payload: MotoPayload): MotoDetalle {
    const base = leerBase();
    const indice = base.motos.findIndex((m) => m.id === id);
    if (indice === -1) throw new Error('La motocicleta no existe.');
    const placa = payload.placa.trim().toUpperCase();
    if (base.motos.some((m) => m.id !== id && m.placa === placa)) {
      throw new Error('Ya existe otra motocicleta con esa placa.');
    }
    const actualizada: MotoInterna = {
      ...base.motos[indice],
      cliente_id: payload.cliente_id,
      placa,
      marca: payload.marca.trim(),
      modelo: payload.modelo.trim(),
      anio: payload.anio ?? null,
      cilindraje: payload.cilindraje.trim(),
      color: payload.color?.trim() || null,
      kilometraje: payload.kilometraje ?? 0,
    };
    base.motos[indice] = actualizada;
    guardarBase(base);
    return construirMotoDetalle(base, actualizada);
  },

  eliminarMoto(id: string): void {
    const base = leerBase();
    if (base.ordenes.some((o) => o.moto_id === id)) {
      throw new Error('No se puede eliminar la moto porque tiene órdenes de servicio registradas.');
    }
    base.motos = base.motos.filter((m) => m.id !== id);
    guardarBase(base);
  },

  listarOrdenes(q?: string, estado?: string): OrdenResumen[] {
    const base = leerBase();
    const termino = q?.trim().toLowerCase() ?? '';
    return base.ordenes
      .filter((o) => !estado || estado === 'todos' || o.estado === estado)
      .map((o) => construirOrdenResumen(base, o))
      .filter((o) => {
        if (!termino) return true;
        return (
          o.moto_placa.toLowerCase().includes(termino) ||
          o.moto_marca.toLowerCase().includes(termino) ||
          o.moto_modelo.toLowerCase().includes(termino) ||
          o.cliente_nombre.toLowerCase().includes(termino) ||
          o.descripcion_problema.toLowerCase().includes(termino) ||
          String(o.codigo).includes(termino)
        );
      })
      .sort((a, b) => b.fecha_ingreso.localeCompare(a.fecha_ingreso));
  },

  obtenerOrden(id: string): OrdenDetalle {
    return construirOrdenDetalle(leerBase(), id);
  },

  crearOrden(payload: CrearOrdenPayload): OrdenDetalle {
    const base = leerBase();
    base.ultimoCodigoOrden += 1;
    const nueva: OrdenInterna = {
      id: generarId(),
      codigo: base.ultimoCodigoOrden,
      moto_id: payload.moto_id,
      kilometraje_ingreso: payload.kilometraje_ingreso,
      descripcion_problema: payload.descripcion_problema.trim(),
      diagnostico: payload.diagnostico?.trim() || null,
      estado: 'recibido',
      total: 0,
      fecha_ingreso: new Date().toISOString(),
      fecha_entrega: null,
    };
    base.ordenes.unshift(nueva);

    // Actualizar kilometraje de la motocicleta si el de ingreso es mayor
    const moto = base.motos.find((m) => m.id === payload.moto_id);
    if (moto && payload.kilometraje_ingreso > moto.kilometraje) {
      moto.kilometraje = payload.kilometraje_ingreso;
    }

    guardarBase(base);
    return construirOrdenDetalle(base, nueva.id);
  },

  actualizarOrden(id: string, payload: ActualizarOrdenPayload): OrdenDetalle {
    const base = leerBase();
    const orden = base.ordenes.find((o) => o.id === id);
    if (!orden) throw new Error('La orden de servicio no existe.');
    orden.kilometraje_ingreso = payload.kilometraje_ingreso;
    orden.descripcion_problema = payload.descripcion_problema.trim();
    orden.diagnostico = payload.diagnostico?.trim() || null;
    if (payload.estado) {
      orden.estado = payload.estado;
      if (payload.estado === 'entregado' && !orden.fecha_entrega) {
        orden.fecha_entrega = new Date().toISOString();
      }
    }
    guardarBase(base);
    return construirOrdenDetalle(base, id);
  },

  cambiarEstadoOrden(id: string, estado: EstadoOrden): OrdenDetalle {
    const base = leerBase();
    const orden = base.ordenes.find((o) => o.id === id);
    if (!orden) throw new Error('La orden de servicio no existe.');
    orden.estado = estado;
    if (estado === 'entregado' && !orden.fecha_entrega) {
      orden.fecha_entrega = new Date().toISOString();
    }
    guardarBase(base);
    return construirOrdenDetalle(base, id);
  },

  eliminarOrden(id: string): void {
    const base = leerBase();
    base.ordenes = base.ordenes.filter((o) => o.id !== id);
    base.items = base.items.filter((i) => i.orden_id !== id);
    guardarBase(base);
  },

  agregarItemOrden(ordenId: string, payload: CrearOrdenItemPayload): OrdenDetalle {
    const base = leerBase();
    const orden = base.ordenes.find((o) => o.id === ordenId);
    if (!orden) throw new Error('La orden de servicio no existe.');
    const subtotal = payload.cantidad * payload.precio_unitario;
    base.items.push({
      id: generarId(),
      orden_id: ordenId,
      tipo: payload.tipo,
      descripcion: payload.descripcion.trim(),
      cantidad: payload.cantidad,
      precio_unitario: payload.precio_unitario,
      subtotal,
      created_at: new Date().toISOString(),
    });
    orden.total = base.items
      .filter((i) => i.orden_id === ordenId)
      .reduce((acc, i) => acc + i.subtotal, 0);
    guardarBase(base);
    return construirOrdenDetalle(base, ordenId);
  },

  eliminarItemOrden(ordenId: string, itemId: string): OrdenDetalle {
    const base = leerBase();
    const orden = base.ordenes.find((o) => o.id === ordenId);
    if (!orden) throw new Error('La orden de servicio no existe.');
    base.items = base.items.filter((i) => !(i.id === itemId && i.orden_id === ordenId));
    orden.total = base.items
      .filter((i) => i.orden_id === ordenId)
      .reduce((acc, i) => acc + i.subtotal, 0);
    guardarBase(base);
    return construirOrdenDetalle(base, ordenId);
  },
};
