use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;

#[derive(Debug)]
pub enum AppError {
    NotFound(String),
    BadRequest(String),
    Conflict(String),
    Internal(String),
}

impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        match err {
            sqlx::Error::RowNotFound => {
                AppError::NotFound("El registro solicitado no existe.".to_string())
            }
            sqlx::Error::Database(db_err) => {
                let code = db_err.code().as_deref().unwrap_or("").to_string();
                let constraint = db_err.constraint().unwrap_or("").to_string();
                match code.as_str() {
                    "23505" => {
                        let msg = if constraint.contains("documento") {
                            "Ya existe un cliente registrado con ese número de documento."
                        } else if constraint.contains("placa") {
                            "Ya existe una motocicleta registrada con esa placa."
                        } else {
                            "Ya existe un registro con los mismos datos únicos."
                        };
                        AppError::Conflict(msg.to_string())
                    }
                    "23503" => AppError::Conflict(
                        "No se puede completar la operación porque existen registros relacionados."
                            .to_string(),
                    ),
                    "23514" => AppError::BadRequest(
                        "Uno de los valores enviados no cumple las validaciones permitidas."
                            .to_string(),
                    ),
                    _ => {
                        tracing::error!("Database error ({}): {}", code, db_err.message());
                        AppError::Internal("Error interno de base de datos.".to_string())
                    }
                }
            }
            other => {
                tracing::error!("Unexpected SQLx error: {:?}", other);
                AppError::Internal("Error inesperado al procesar la solicitud.".to_string())
            }
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            AppError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            AppError::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg),
            AppError::Conflict(msg) => (StatusCode::CONFLICT, msg),
            AppError::Internal(msg) => (StatusCode::INTERNAL_SERVER_ERROR, msg),
        };

        (status, Json(json!({ "error": message }))).into_response()
    }
}

pub type AppResult<T> = Result<T, AppError>;
