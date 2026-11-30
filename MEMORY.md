# MEMORY.md — Proyecto Motosof (SENA ADSO)

## 1. Contexto General del Proyecto
- **Proyecto formativo:** Motosof (Sistema de gestión integral para taller de motocicletas).
- **Programa:** Análisis y Desarrollo de Software (ADSO) — SENA.
- **Integrantes del equipo:** Christian Peña Murillo, Cristia Charrubi Carabali y Deisy Rocio Rodrigues.
- **Control de versiones:** Git y GitHub (`https://github.com/delicop/motosof-sistema-gestion`).
- **Arquitectura actual:** Monorepo con **Backend en Rust (Axum + SQLx + PostgreSQL)** y **Frontend en React (Vite + TypeScript + Tailwind CSS)**.

## 2. Evidencia Actual: GA7-220501096-AA4-EV03
- **Nombre de la evidencia:** Componente front-end del proyecto formativo y proyectos de clase (`GA7-220501096-AA4-EV03`).
- **Objetivo:** Codificar un módulo/componente front-end funcional alineado con los artefactos previos del ciclo de vida del software (casos de uso, historias de usuario, prototipos y componentes definidos en AA4-EV02).
- **Indicadores de logro a cumplir:**
  1. El diseño front-end cumple con los prototipos y necesidades del sistema.
  2. Se entregan los archivos del proyecto y un archivo con el enlace del repositorio (`enlace_repositorio.txt`).
  3. La navegación dentro del front-end funciona correctamente.
  4. Cumple con los requisitos especificados inicialmente.
- **Formato de entrega:** Archivo comprimido `.zip` nombrado `CHRISTIAN_PENA_AA4_EV03.zip`, conteniendo los archivos del proyecto y `enlace_repositorio.txt`.

## 3. Estándares y Reglas de Codificación
- **Idioma del código y comentarios:** Todo comentario, etiqueta visible de interfaz y documentación debe estar en **español** y ser claro y directo.
- **Nomenclatura:**
  - Componentes, clases y archivos de componente en **PascalCase** (ej. `OrdenesServicioModulo.tsx`, `ClientesModulo.tsx`, `MotocicletasModulo.tsx`, `ModalVentana.tsx`).
  - Variables, estados (`useState`), manejadores de eventos y funciones en **camelCase** (ej. `vistaActiva`, `manejarCambioInput`, `ordenesFiltradas`).
- **Arquitectura y navegación:**
  - Componentes modulares y reutilizables pensados en la operación real de un taller de motocicletas (clientes, motocicletas por placa/referencia, órdenes de servicio, estados de reparación, repuestos y búsqueda/filtros).
  - Navegación fluida entre vistas/secciones y pestañas sin errores de estado ni rutas rotas.
  - Soporte dual: conectado en tiempo real a la API en Rust + PostgreSQL y respaldo interactivo local (`localStorage`) para evaluación del front-end sin depender de servicios externos.
