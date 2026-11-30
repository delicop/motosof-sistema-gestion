use crate::{
    error::{AppError, AppResult},
    models::{
        clean_opt, ActualizarOrdenPayload, CambiarEstadoPayload, CrearOrdenItemPayload,
        CrearOrdenPayload, OrdenDetalle, OrdenItem, OrdenResumen, ESTADOS_VALIDOS,
        TIPOS_ITEM_VALIDOS,
    },
    AppState,
};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{delete, get, patch, post},
    Json, Router,
};
use serde::Deserialize;
use uuid::Uuid;

#[derive(Debug, Deserialize)]
struct OrdenQuery {
    q: Option<String>,
    estado: Option<String>,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/ordenes", get(listar_ordenes).post(crear_orden))
        .route(
            "/ordenes/{id}",
            get(obtener_orden)
                .put(actualizar_orden)
                .delete(eliminar_orden),
        )
        .route("/ordenes/{id}/estado", patch(cambiar_estado))
        .route("/ordenes/{id}/items", post(agregar_item))
        .route("/ordenes/{id}/items/{item_id}", delete(eliminar_item))
}

async fn fetch_orden_resumen(pool: &sqlx::PgPool, id: Uuid) -> AppResult<OrdenResumen> {
    let orden = sqlx::query_as::<_, OrdenResumen>(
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
        WHERE o.id = $1
        GROUP BY o.id, m.id, c.id
        "#,
    )
    .bind(id)
    .fetch_one(pool)
    .await?;

    Ok(orden)
}

async fn fetch_orden_detalle(pool: &sqlx::PgPool, id: Uuid) -> AppResult<OrdenDetalle> {
    let orden = fetch_orden_resumen(pool, id).await?;
    let items = sqlx::query_as::<_, OrdenItem>(
        r#"
        SELECT id, orden_id, tipo, descripcion, cantidad, precio_unitario, subtotal, created_at
        FROM orden_items
        WHERE orden_id = $1
        ORDER BY created_at ASC
        "#,
    )
    .bind(id)
    .fetch_all(pool)
    .await?;

    Ok(OrdenDetalle { orden, items })
}

async fn listar_ordenes(
    State(state): State<AppState>,
    Query(params): Query<OrdenQuery>,
) -> AppResult<Json<Vec<OrdenResumen>>> {
    let pattern = params
        .q
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{s}%"));

    let estado = params
        .estado
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty() && s != "todos");

    let ordenes = sqlx::query_as::<_, OrdenResumen>(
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
        WHERE
            ($1::TEXT IS NULL OR o.estado = $1)
            AND (
                $2::TEXT IS NULL
                OR m.placa ILIKE $2
                OR m.marca ILIKE $2
                OR m.modelo ILIKE $2
                OR (c.nombre || ' ' || c.apellido) ILIKE $2
                OR o.descripcion_problema ILIKE $2
                OR CAST(o.codigo AS TEXT) ILIKE $2
            )
        GROUP BY o.id, m.id, c.id
        ORDER BY o.fecha_ingreso DESC
        "#,
    )
    .bind(estado)
    .bind(pattern)
    .fetch_all(&state.db)
    .await?;

    Ok(Json(ordenes))
}

async fn obtener_orden(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<OrdenDetalle>> {
    let detalle = fetch_orden_detalle(&state.db, id).await?;
    Ok(Json(detalle))
}

async fn crear_orden(
    State(state): State<AppState>,
    Json(payload): Json<CrearOrdenPayload>,
) -> AppResult<(StatusCode, Json<OrdenDetalle>)> {
    if payload.descripcion_problema.trim().is_empty() {
        return Err(AppError::BadRequest(
            "La descripción del problema o servicio es obligatoria.".to_string(),
        ));
    }
    if payload.kilometraje_ingreso < 0 {
        return Err(AppError::BadRequest(
            "El kilometraje de ingreso no puede ser negativo.".to_string(),
        ));
    }

    let mut tx = state.db.begin().await?;

    let orden_id: Uuid = sqlx::query_scalar(
        r#"
        INSERT INTO ordenes_servicio (moto_id, kilometraje_ingreso, descripcion_problema, diagnostico)
        VALUES ($1, $2, $3, $4)
        RETURNING id
        "#,
    )
    .bind(payload.moto_id)
    .bind(payload.kilometraje_ingreso)
    .bind(payload.descripcion_problema.trim())
    .bind(clean_opt(payload.diagnostico))
    .fetch_one(&mut *tx)
    .await?;

    // Actualiza el kilometraje de la moto si el ingreso es mayor
    sqlx::query("UPDATE motos SET kilometraje = GREATEST(kilometraje, $1) WHERE id = $2")
        .bind(payload.kilometraje_ingreso)
        .bind(payload.moto_id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;

    let detalle = fetch_orden_detalle(&state.db, orden_id).await?;
    Ok((StatusCode::CREATED, Json(detalle)))
}

async fn actualizar_orden(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(payload): Json<ActualizarOrdenPayload>,
) -> AppResult<Json<OrdenDetalle>> {
    if payload.descripcion_problema.trim().is_empty() {
        return Err(AppError::BadRequest(
            "La descripción del problema es obligatoria.".to_string(),
        ));
    }
    if payload.kilometraje_ingreso < 0 {
        return Err(AppError::BadRequest(
            "El kilometraje no puede ser negativo.".to_string(),
        ));
    }
    if let Some(ref est) = payload.estado {
        if !ESTADOS_VALIDOS.contains(&est.as_str()) {
            return Err(AppError::BadRequest("Estado de orden no válido.".to_string()));
        }
    }

    let result = sqlx::query(
        r#"
        UPDATE ordenes_servicio
        SET kilometraje_ingreso = $1,
            descripcion_problema = $2,
            diagnostico = $3,
            estado = COALESCE($4, estado),
            fecha_entrega = CASE
                WHEN $4 = 'entregado' THEN COALESCE(fecha_entrega, NOW())
                ELSE fecha_entrega
            END
        WHERE id = $5
        "#,
    )
    .bind(payload.kilometraje_ingreso)
    .bind(payload.descripcion_problema.trim())
    .bind(clean_opt(payload.diagnostico))
    .bind(payload.estado)
    .bind(id)
    .execute(&state.db)
    .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("La orden de servicio no existe.".to_string()));
    }

    let detalle = fetch_orden_detalle(&state.db, id).await?;
    Ok(Json(detalle))
}

async fn cambiar_estado(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(payload): Json<CambiarEstadoPayload>,
) -> AppResult<Json<OrdenDetalle>> {
    let estado = payload.estado.trim().to_lowercase();
    if !ESTADOS_VALIDOS.contains(&estado.as_str()) {
        return Err(AppError::BadRequest("Estado de orden no válido.".to_string()));
    }

    let result = sqlx::query(
        r#"
        UPDATE ordenes_servicio
        SET estado = $1,
            fecha_entrega = CASE
                WHEN $1 = 'entregado' THEN COALESCE(fecha_entrega, NOW())
                ELSE fecha_entrega
            END
        WHERE id = $2
        "#,
    )
    .bind(&estado)
    .bind(id)
    .execute(&state.db)
    .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("La orden de servicio no existe.".to_string()));
    }

    let detalle = fetch_orden_detalle(&state.db, id).await?;
    Ok(Json(detalle))
}

async fn eliminar_orden(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<StatusCode> {
    let result = sqlx::query("DELETE FROM ordenes_servicio WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("La orden de servicio no existe.".to_string()));
    }

    Ok(StatusCode::NO_CONTENT)
}

async fn agregar_item(
    State(state): State<AppState>,
    Path(orden_id): Path<Uuid>,
    Json(payload): Json<CrearOrdenItemPayload>,
) -> AppResult<(StatusCode, Json<OrdenDetalle>)> {
    let tipo = payload.tipo.trim().to_lowercase();
    if !TIPOS_ITEM_VALIDOS.contains(&tipo.as_str()) {
        return Err(AppError::BadRequest(
            "El tipo de ítem debe ser repuesto, mano_obra o insumo.".to_string(),
        ));
    }
    if payload.descripcion.trim().is_empty() {
        return Err(AppError::BadRequest(
            "La descripción del ítem es obligatoria.".to_string(),
        ));
    }
    if payload.cantidad <= 0 {
        return Err(AppError::BadRequest(
            "La cantidad debe ser mayor a cero.".to_string(),
        ));
    }
    if payload.precio_unitario < 0 {
        return Err(AppError::BadRequest(
            "El precio unitario no puede ser negativo.".to_string(),
        ));
    }

    let subtotal = (payload.cantidad as i64) * payload.precio_unitario;

    let mut tx = state.db.begin().await?;

    sqlx::query(
        r#"
        INSERT INTO orden_items (orden_id, tipo, descripcion, cantidad, precio_unitario, subtotal)
        VALUES ($1, $2, $3, $4, $5, $6)
        "#,
    )
    .bind(orden_id)
    .bind(tipo)
    .bind(payload.descripcion.trim())
    .bind(payload.cantidad)
    .bind(payload.precio_unitario)
    .bind(subtotal)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        r#"
        UPDATE ordenes_servicio
        SET total = COALESCE((SELECT SUM(subtotal) FROM orden_items WHERE orden_id = $1), 0)::BIGINT
        WHERE id = $1
        "#,
    )
    .bind(orden_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    let detalle = fetch_orden_detalle(&state.db, orden_id).await?;
    Ok((StatusCode::CREATED, Json(detalle)))
}

async fn eliminar_item(
    State(state): State<AppState>,
    Path((orden_id, item_id)): Path<(Uuid, Uuid)>,
) -> AppResult<Json<OrdenDetalle>> {
    let mut tx = state.db.begin().await?;

    let result = sqlx::query("DELETE FROM orden_items WHERE id = $1 AND orden_id = $2")
        .bind(item_id)
        .bind(orden_id)
        .execute(&mut *tx)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("El ítem no existe en esta orden.".to_string()));
    }

    sqlx::query(
        r#"
        UPDATE ordenes_servicio
        SET total = COALESCE((SELECT SUM(subtotal) FROM orden_items WHERE orden_id = $1), 0)::BIGINT
        WHERE id = $1
        "#,
    )
    .bind(orden_id)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    let detalle = fetch_orden_detalle(&state.db, orden_id).await?;
    Ok(Json(detalle))
}
