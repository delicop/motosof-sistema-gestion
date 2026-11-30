use crate::{
    error::{AppError, AppResult},
    models::{clean_opt, Cliente, ClienteConConteo, ClientePayload, Moto},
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
struct SearchQuery {
    q: Option<String>,
}

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/clientes", get(listar_clientes).post(crear_cliente))
        .route(
            "/clientes/{id}",
            get(obtener_cliente)
                .put(actualizar_cliente)
                .delete(eliminar_cliente),
        )
        .route("/clientes/{id}/motos", get(listar_motos_cliente))
}

fn validar_cliente(payload: &ClientePayload) -> AppResult<()> {
    if payload.documento.trim().is_empty() {
        return Err(AppError::BadRequest("El documento es obligatorio.".to_string()));
    }
    if payload.nombre.trim().is_empty() {
        return Err(AppError::BadRequest("El nombre es obligatorio.".to_string()));
    }
    if payload.apellido.trim().is_empty() {
        return Err(AppError::BadRequest("El apellido es obligatorio.".to_string()));
    }
    if payload.telefono.trim().is_empty() {
        return Err(AppError::BadRequest("El teléfono es obligatorio.".to_string()));
    }
    Ok(())
}

async fn listar_clientes(
    State(state): State<AppState>,
    Query(params): Query<SearchQuery>,
) -> AppResult<Json<Vec<ClienteConConteo>>> {
    let search = params
        .q
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    let clientes = if let Some(term) = search {
        let pattern = format!("%{term}%");
        sqlx::query_as::<_, ClienteConConteo>(
            r#"
            SELECT
                c.id,
                c.documento,
                c.nombre,
                c.apellido,
                c.telefono,
                c.correo,
                c.direccion,
                c.created_at,
                COUNT(m.id) AS total_motos
            FROM clientes c
            LEFT JOIN motos m ON m.cliente_id = c.id
            WHERE
                c.documento ILIKE $1
                OR c.nombre ILIKE $1
                OR c.apellido ILIKE $1
                OR (c.nombre || ' ' || c.apellido) ILIKE $1
                OR c.telefono ILIKE $1
                OR COALESCE(c.correo, '') ILIKE $1
            GROUP BY c.id
            ORDER BY c.created_at DESC
            "#,
        )
        .bind(pattern)
        .fetch_all(&state.db)
        .await?
    } else {
        sqlx::query_as::<_, ClienteConConteo>(
            r#"
            SELECT
                c.id,
                c.documento,
                c.nombre,
                c.apellido,
                c.telefono,
                c.correo,
                c.direccion,
                c.created_at,
                COUNT(m.id) AS total_motos
            FROM clientes c
            LEFT JOIN motos m ON m.cliente_id = c.id
            GROUP BY c.id
            ORDER BY c.created_at DESC
            "#,
        )
        .fetch_all(&state.db)
        .await?
    };

    Ok(Json(clientes))
}

async fn obtener_cliente(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Cliente>> {
    let cliente = sqlx::query_as::<_, Cliente>(
        "SELECT id, documento, nombre, apellido, telefono, correo, direccion, created_at FROM clientes WHERE id = $1",
    )
    .bind(id)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(cliente))
}

async fn crear_cliente(
    State(state): State<AppState>,
    Json(payload): Json<ClientePayload>,
) -> AppResult<(StatusCode, Json<Cliente>)> {
    validar_cliente(&payload)?;

    let cliente = sqlx::query_as::<_, Cliente>(
        r#"
        INSERT INTO clientes (documento, nombre, apellido, telefono, correo, direccion)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, documento, nombre, apellido, telefono, correo, direccion, created_at
        "#,
    )
    .bind(payload.documento.trim())
    .bind(payload.nombre.trim())
    .bind(payload.apellido.trim())
    .bind(payload.telefono.trim())
    .bind(clean_opt(payload.correo))
    .bind(clean_opt(payload.direccion))
    .fetch_one(&state.db)
    .await?;

    Ok((StatusCode::CREATED, Json(cliente)))
}

async fn actualizar_cliente(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(payload): Json<ClientePayload>,
) -> AppResult<Json<Cliente>> {
    validar_cliente(&payload)?;

    let cliente = sqlx::query_as::<_, Cliente>(
        r#"
        UPDATE clientes
        SET documento = $1,
            nombre = $2,
            apellido = $3,
            telefono = $4,
            correo = $5,
            direccion = $6
        WHERE id = $7
        RETURNING id, documento, nombre, apellido, telefono, correo, direccion, created_at
        "#,
    )
    .bind(payload.documento.trim())
    .bind(payload.nombre.trim())
    .bind(payload.apellido.trim())
    .bind(payload.telefono.trim())
    .bind(clean_opt(payload.correo))
    .bind(clean_opt(payload.direccion))
    .bind(id)
    .fetch_one(&state.db)
    .await?;

    Ok(Json(cliente))
}

async fn eliminar_cliente(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<StatusCode> {
    let result = sqlx::query("DELETE FROM clientes WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound("El cliente no existe.".to_string()));
    }

    Ok(StatusCode::NO_CONTENT)
}

async fn listar_motos_cliente(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> AppResult<Json<Vec<Moto>>> {
    let motos = sqlx::query_as::<_, Moto>(
        r#"
        SELECT id, cliente_id, placa, marca, modelo, anio, cilindraje, color, kilometraje, created_at
        FROM motos
        WHERE cliente_id = $1
        ORDER BY created_at DESC
        "#,
    )
    .bind(id)
    .fetch_all(&state.db)
    .await?;

    Ok(Json(motos))
}
