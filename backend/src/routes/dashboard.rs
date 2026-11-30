use crate::{
    error::AppResult,
    models::{DashboardStats, OrdenResumen},
    AppState,
};
use axum::{extract::State, routing::get, Json, Router};

pub fn router() -> Router<AppState> {
    Router::new().route("/dashboard", get(obtener_dashboard))
}

async fn obtener_dashboard(State(state): State<AppState>) -> AppResult<Json<DashboardStats>> {
    let total_clientes: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM clientes")
        .fetch_one(&state.db)
        .await?;

    let total_motos: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM motos")
        .fetch_one(&state.db)
        .await?;

    let ordenes_activas: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM ordenes_servicio WHERE estado IN ('recibido', 'diagnostico', 'en_proceso')",
    )
    .fetch_one(&state.db)
    .await?;

    let ordenes_terminadas: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM ordenes_servicio WHERE estado IN ('terminado', 'entregado')",
    )
    .fetch_one(&state.db)
    .await?;

    let ingresos_totales: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(total), 0)::BIGINT FROM ordenes_servicio WHERE estado <> 'cancelado'",
    )
    .fetch_one(&state.db)
    .await?;

    let ordenes_recientes = sqlx::query_as::<_, OrdenResumen>(
        r#"
        SELECT
            o.id,
            o.codigo,
            o.moto_id,
            m.placa AS moto_placa,
            m.marca AS moto_marca,
            m.modelo AS moto_modelo,
            c.id AS cliente_id,
            (c.nombre || ' ' || c.apellido) AS cliente_nombre,
            c.telefono AS cliente_telefono,
            o.kilometraje_ingreso,
            o.descripcion_problema,
            o.diagnostico,
            o.estado,
            o.total,
            o.fecha_ingreso,
            o.fecha_entrega,
            COUNT(i.id) AS total_items
        FROM ordenes_servicio o
        INNER JOIN motos m ON m.id = o.moto_id
        INNER JOIN clientes c ON c.id = m.cliente_id
        LEFT JOIN orden_items i ON i.orden_id = o.id
        GROUP BY o.id, m.id, c.id
        ORDER BY o.fecha_ingreso DESC
        LIMIT 6
        "#,
    )
    .fetch_all(&state.db)
    .await?;

    Ok(Json(DashboardStats {
        total_clientes,
        total_motos,
        ordenes_activas,
        ordenes_terminadas,
        ingresos_totales,
        ordenes_recientes,
    }))
}
