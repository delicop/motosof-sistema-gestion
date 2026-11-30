-- =====================================================================
-- Motosof - Esquema inicial para PostgreSQL
-- Módulos: Clientes, Motocicletas, Órdenes de Servicio e Ítems
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS clientes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    documento   VARCHAR(20)  NOT NULL UNIQUE,
    nombre      VARCHAR(60)  NOT NULL,
    apellido    VARCHAR(60)  NOT NULL,
    telefono    VARCHAR(20)  NOT NULL,
    correo      VARCHAR(100),
    direccion   VARCHAR(150),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS motos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id  UUID         NOT NULL REFERENCES clientes(id) ON DELETE RESTRICT,
    placa       VARCHAR(12)  NOT NULL UNIQUE,
    marca       VARCHAR(60)  NOT NULL,
    modelo      VARCHAR(60)  NOT NULL,
    anio        INT,
    cilindraje  VARCHAR(20)  NOT NULL,
    color       VARCHAR(40),
    kilometraje INT          NOT NULL DEFAULT 0 CHECK (kilometraje >= 0),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_motos_cliente_id ON motos(cliente_id);

CREATE TABLE IF NOT EXISTS ordenes_servicio (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo               SERIAL       NOT NULL UNIQUE,
    moto_id              UUID         NOT NULL REFERENCES motos(id) ON DELETE RESTRICT,
    kilometraje_ingreso  INT          NOT NULL DEFAULT 0 CHECK (kilometraje_ingreso >= 0),
    descripcion_problema TEXT         NOT NULL,
    diagnostico          TEXT,
    estado               VARCHAR(20)  NOT NULL DEFAULT 'recibido'
                         CHECK (estado IN ('recibido', 'diagnostico', 'en_proceso', 'terminado', 'entregado', 'cancelado')),
    total                BIGINT       NOT NULL DEFAULT 0 CHECK (total >= 0),
    fecha_ingreso        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    fecha_entrega        TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ordenes_moto_id ON ordenes_servicio(moto_id);
CREATE INDEX IF NOT EXISTS idx_ordenes_estado ON ordenes_servicio(estado);

CREATE TABLE IF NOT EXISTS orden_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    orden_id        UUID         NOT NULL REFERENCES ordenes_servicio(id) ON DELETE CASCADE,
    tipo            VARCHAR(20)  NOT NULL CHECK (tipo IN ('repuesto', 'mano_obra', 'insumo')),
    descripcion     VARCHAR(200) NOT NULL,
    cantidad        INT          NOT NULL CHECK (cantidad > 0),
    precio_unitario BIGINT       NOT NULL CHECK (precio_unitario >= 0),
    subtotal        BIGINT       NOT NULL CHECK (subtotal >= 0),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orden_items_orden_id ON orden_items(orden_id);

-- Datos semilla iniciales (solo si la tabla clientes está vacía)
DO $$
DECLARE
    c1 UUID;
    c2 UUID;
    m1 UUID;
    m2 UUID;
    o1 UUID;
    o2 UUID;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM clientes LIMIT 1) THEN
        INSERT INTO clientes (documento, nombre, apellido, telefono, correo, direccion)
        VALUES ('1020304050', 'Carlos', 'Gómez', '3001234567', 'carlos.gomez@correo.com', 'Calle 10 # 20-30')
        RETURNING id INTO c1;

        INSERT INTO clientes (documento, nombre, apellido, telefono, correo, direccion)
        VALUES ('1122334455', 'Laura', 'Martínez', '3109876543', 'laura.martinez@correo.com', 'Carrera 5 # 12-45')
        RETURNING id INTO c2;

        INSERT INTO motos (cliente_id, placa, marca, modelo, anio, cilindraje, color, kilometraje)
        VALUES (c1, 'FTR45G', 'Yamaha', 'MT-03', 2023, '321cc', 'Negro Mate', 14200)
        RETURNING id INTO m1;

        INSERT INTO motos (cliente_id, placa, marca, modelo, anio, cilindraje, color, kilometraje)
        VALUES (c2, 'KLM89F', 'Bajaj', 'Pulsar NS 200', 2022, '200cc', 'Rojo Racing', 21800)
        RETURNING id INTO m2;

        INSERT INTO ordenes_servicio (moto_id, kilometraje_ingreso, descripcion_problema, diagnostico, estado, total)
        VALUES (
            m1,
            14200,
            'Mantenimiento preventivo de los 15.000 km y revisión de frenos delanteros.',
            'Pastillas delanteras al 20% de vida útil y aceite vencido. Se recomienda cambio inmediato.',
            'en_proceso',
            265000
        )
        RETURNING id INTO o1;

        INSERT INTO orden_items (orden_id, tipo, descripcion, cantidad, precio_unitario, subtotal) VALUES
            (o1, 'insumo', 'Aceite sintético Yamalube 10W-40 (2L)', 2, 55000, 110000),
            (o1, 'repuesto', 'Juego de pastillas de freno delanteras sinterizadas', 1, 85000, 85000),
            (o1, 'mano_obra', 'Mantenimiento preventivo y purga de freno', 1, 70000, 70000);

        INSERT INTO ordenes_servicio (moto_id, kilometraje_ingreso, descripcion_problema, diagnostico, estado, total)
        VALUES (
            m2,
            21800,
            'Ruido metálico en el kit de arrastre al acelerar en primera y segunda.',
            'Cadena estirada y piñón trasero desgastado.',
            'diagnostico',
            195000
        )
        RETURNING id INTO o2;

        INSERT INTO orden_items (orden_id, tipo, descripcion, cantidad, precio_unitario, subtotal) VALUES
            (o2, 'repuesto', 'Kit de arrastre reforzado Pulsar NS 200', 1, 145000, 145000),
            (o2, 'mano_obra', 'Instalación y tensión de kit de arrastre', 1, 50000, 50000);
    END IF;
END $$;
