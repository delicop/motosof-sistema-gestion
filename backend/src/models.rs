use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

pub const ESTADOS_VALIDOS: [&str; 6] = [
    "recibido",
    "diagnostico",
    "en_proceso",
    "terminado",
    "entregado",
    "cancelado",
];

pub const TIPOS_ITEM_VALIDOS: [&str; 3] = ["repuesto", "mano_obra", "insumo"];

// ==================== CLIENTES ====================

#[derive(Debug, Serialize, FromRow)]
pub struct Cliente {
    pub id: Uuid,
    pub documento: String,
    pub nombre: String,
    pub apellido: String,
    pub telefono: String,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, FromRow)]
pub struct ClienteConConteo {
    pub id: Uuid,
    pub documento: String,
    pub nombre: String,
    pub apellido: String,
    pub telefono: String,
    pub correo: Option<String>,
    pub direccion: Option<String>,
    pub created_at: DateTime<Utc>,
    pub total_motos: i64,
}

#[derive(Debug, Deserialize)]
pub struct ClientePayload {
    pub documento: String,
    pub nombre: String,
    pub apellido: String,
    pub telefono: String,
    pub correo: Option<String>,
    pub direccion: Option<String>,
}

// ==================== MOTOS ====================

#[derive(Debug, Serialize, FromRow)]
pub struct Moto {
    pub id: Uuid,
    pub cliente_id: Uuid,
    pub placa: String,
    pub marca: String,
    pub modelo: String,
    pub anio: Option<i32>,
    pub cilindraje: String,
    pub color: Option<String>,
    pub kilometraje: i32,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, FromRow)]
pub struct MotoDetalle {
    pub id: Uuid,
    pub cliente_id: Uuid,
    pub cliente_nombre: String,
    pub cliente_telefono: String,
    pub placa: String,
    pub marca: String,
    pub modelo: String,
    pub anio: Option<i32>,
    pub cilindraje: String,
    pub color: Option<String>,
    pub kilometraje: i32,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct MotoPayload {
    pub cliente_id: Uuid,
    pub placa: String,
    pub marca: String,
    pub modelo: String,
    pub anio: Option<i32>,
    pub cilindraje: String,
    pub color: Option<String>,
    pub kilometraje: Option<i32>,
}

// ==================== ÓRDENES DE SERVICIO ====================

#[derive(Debug, Serialize, FromRow)]
pub struct OrdenResumen {
    pub id: Uuid,
    pub codigo: i32,
    pub moto_id: Uuid,
    pub moto_placa: String,
    pub moto_marca: String,
    pub moto_modelo: String,
    pub cliente_id: Uuid,
    pub cliente_nombre: String,
    pub cliente_telefono: String,
    pub kilometraje_ingreso: i32,
    pub descripcion_problema: String,
    pub diagnostico: Option<String>,
    pub estado: String,
    pub total: i64,
    pub fecha_ingreso: DateTime<Utc>,
    pub fecha_entrega: Option<DateTime<Utc>>,
    pub total_items: i64,
}

#[derive(Debug, Serialize, FromRow)]
pub struct OrdenItem {
    pub id: Uuid,
    pub orden_id: Uuid,
    pub tipo: String,
    pub descripcion: String,
    pub cantidad: i32,
    pub precio_unitario: i64,
    pub subtotal: i64,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct OrdenDetalle {
    #[serde(flatten)]
    pub orden: OrdenResumen,
    pub items: Vec<OrdenItem>,
}

#[derive(Debug, Deserialize)]
pub struct CrearOrdenPayload {
    pub moto_id: Uuid,
    pub kilometraje_ingreso: i32,
    pub descripcion_problema: String,
    pub diagnostico: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ActualizarOrdenPayload {
    pub kilometraje_ingreso: i32,
    pub descripcion_problema: String,
    pub diagnostico: Option<String>,
    pub estado: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CambiarEstadoPayload {
    pub estado: String,
}

#[derive(Debug, Deserialize)]
pub struct CrearOrdenItemPayload {
    pub tipo: String,
    pub descripcion: String,
    pub cantidad: i32,
    pub precio_unitario: i64,
}

// ==================== DASHBOARD ====================

#[derive(Debug, Serialize)]
pub struct DashboardStats {
    pub total_clientes: i64,
    pub total_motos: i64,
    pub ordenes_activas: i64,
    pub ordenes_terminadas: i64,
    pub ingresos_totales: i64,
    pub ordenes_recientes: Vec<OrdenResumen>,
}

pub fn clean_opt(value: Option<String>) -> Option<String> {
    value.and_then(|v| {
        let trimmed = v.trim().to_string();
        if trimmed.is_empty() {
            None
        } else {
            Some(trimmed)
        }
    })
}
