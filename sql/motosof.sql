-- =====================================================================
-- Proyecto: Motosof - Sistema de gestión para taller de motocicletas
-- Evidencia: GA7-220501096-AA2-EV01
-- Script de creación de la base de datos y la tabla del módulo Clientes
-- =====================================================================

CREATE DATABASE IF NOT EXISTS motosof
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE motosof;

-- ---------------------------------------------------------------------
-- Tabla: clientes
-- Almacena la información de los clientes del taller.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
    id_cliente      INT           NOT NULL AUTO_INCREMENT,
    documento       VARCHAR(20)   NOT NULL,
    nombre          VARCHAR(60)   NOT NULL,
    apellido        VARCHAR(60)   NOT NULL,
    telefono        VARCHAR(20)   NOT NULL,
    correo          VARCHAR(100)  NULL,
    direccion       VARCHAR(150)  NULL,
    fecha_registro  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_clientes PRIMARY KEY (id_cliente),
    CONSTRAINT uq_clientes_documento UNIQUE (documento)
) ENGINE = InnoDB;

-- Datos de ejemplo para pruebas
INSERT INTO clientes (documento, nombre, apellido, telefono, correo, direccion) VALUES
    ('1020304050', 'Carlos', 'Gómez',   '3001234567', 'carlos.gomez@correo.com', 'Calle 10 # 20-30'),
    ('1122334455', 'Laura',  'Martínez','3109876543', 'laura.martinez@correo.com', 'Carrera 5 # 12-45');
