mod clientes;
mod dashboard;
mod motos;
mod ordenes;

use crate::AppState;
use axum::Router;

pub fn api_router() -> Router<AppState> {
    Router::new()
        .merge(dashboard::router())
        .merge(clientes::router())
        .merge(motos::router())
        .merge(ordenes::router())
}
