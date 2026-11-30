use crate::{
    error::{AppError, AppResult},
    models::{clean_opt, Moto, MotoDetalle, MotoPayload},
    AppState,
};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::get,
    Json, Router,
};
use serde::Deserialize;
use uuid::Uuid;

#[derive(Debug, Deserialize)]
struct MotoQuery {
    q: Option<String>,
    cliente_id: Option<Uuid>,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/motos", get(listar_motos).post(crear_moto))
        .route(
            "/motos/{id}",
            get(obtener_moto)
                .put(actualizar_moto)
                .delete(eliminar_moto),
        )
}

fn validar_moto(payload: &MotoPayload) -> AppResult<()> {
    if payload.placa.trim().is_empty() {
        return Err(AppError::BadRequest("La placa es obligatoria.".to_string()));
    }
    if payload.marca.trim().is_empty() {
        return Err(AppError::BadRequest("La marca es obligatoria.".to_string()));
    }
    if payload.modelo.trim().is_empty() {
        return Err(AppError::BadRequest("El modelo es obligatorio.".to_string()));
    }
    if payload.cilindraje.trim().is_empty() {
        return Err(AppError::BadRequest("El cilindraje es obligatorio.".to_string()));
    }
    if let Some(km) = payload.kilometraje {
        if km < 0 {
            return Err(AppError::BadRequest(
                "El kilometraje no puede ser negativo.".to_string(),
            ));
        }
    }
    Ok(())
}

async fn listar_motos(
    State(state): State<AppState>,
    Query(params): Query<MotoQuery>,
) -> AppResult<Json<Vec<MotoDetalle>>> {
    let pattern = params
        .q
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{s}%"));

    let motos = sqlx::query_as::<_, MotoDetalle>(
        r#"
        SELECT
            m.id,
            m.cliente_id,
            (c.nombre || ' ' || c.apellido) AS cliente_nombre,
            c.telefono AS cliente_telefono,
            m.placa,
            m.marca,
            m.modelo,
            m.anio,
            m.cilindraje,
            m.color,
            m.kilometraje,
            m.created_at
        FROM motos m
        INNER JOIN clientes c ON c.id = m.cliente_id
        WHERE
            ($1::UUID IS NULL OR m.cliente_id = $1)
            AND (
                $2::TEXT IS NULL
                OR m.placa ILIKE $2
                OR m.marca ILIKE $2
                OR m.modelo ILIKE $2
                OR m.cilindraje ILIKE $2
                OR (c.nombre || ' ' || c.apellido) ILIKE $2
            )
        ORDER BY m.created_at DESC
        "#,
    )
    .bind(params.cliente_id)
    .bind(pattern)
    .fetch_all(&state.db)
    .await?;

    Ok(Json(motos))
}

async fn obtener_moto(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<MotoDetalle>> {
    let moto = sqlx::query_as::<_, MotoDetalle>(
        r#"
        SELECT
            m.id,
            m.cliente_id,
            (c.nombre || ' ' || c.apellido) AS cliente_nombre,
            c.telefono AS cliente_telefono,
            m.placa,
            m.marca,
            m.modelo,
            m.anio,
            m.cilindraje,
            m.color,
            m.kilometraje,
            m.created_at
        FROM motos m
        INNER JOIN clientes c ON c.id = m.cliente_id
        WHERE m.id = $1
        "#,
    )
    .bind(id)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(moto))
}

async fn crear_moto(
    State(state): State<AppState>,
    Json(payload): Json<MotoPayload>,
) -> AppResult<(StatusCode, Json<Moto>)> {
    validar_moto(&payload)?;
    let placa = payload.placa.trim().to_uppercase();

    let moto = sqlx::query_as::<_, Moto>(
        r#"
        INSERT INTO motos (cliente_id, placa, marca, modelo, anio, cilindraje, color, kilometraje)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, cliente_id, placa, marca, modelo, anio, cilindraje, color, kilometraje, created_at
        "#,
    )
    .bind(payload.cliente_id)
    .bind(placa)
    .bind(payload.marca.trim())
    .bind(payload.modelo.trim())
    .bind(payload.anio)
    .bind(payload.cilindraje.trim())
    .bind(clean_opt(payload.color))
    .bind(payload.kilometraje.unwrap_or(0))
    .fetch_one(&state.db)
    .await?;

    Ok((StatusCode::CREATED, Json(moto)))
}

async fn actualizar_moto(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(payload): Json<MotoPayload>,
) -> AppResult<Json<Moto>> {
    validar_moto(&payload)?;
    let placa = payload.placa.trim().to_uppercase();

    let moto = sqlx::query_as::<_, Moto>(
        r#"
        UPDATE motos
        SET cliente_id = $1,
            placa = $2,
            marca = $3,
            modelo = $4,
            anio = $5,
            cilindraje = $6,
            color = $7,
            kilometraje = $8
        WHERE id = $9
        RETURNING id, cliente_id, placa, marca, modelo, anio, cilindraje, color, kilometraje, created_at
        "#,
    )
    .bind(payload.cliente_id)
    .bind(placa)
    .bind(payload.marca.trim())
    .bind(payload.modelo.trim())
    .bind(payload.anio)
    .bind(payload.cilindraje.trim())
    .bind(clean_opt(payload.color))
    .bind(payload.kilometraje.unwrap_or(0))
    .bind(id)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(moto))
}

async fn eliminar_moto(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<StatusCode> {
    let result = sqlx::query("DELETE FROM motos WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("La motocicleta no existe.".to_string()));
    }

    Ok(StatusCode::NO_CONTENT)
}
