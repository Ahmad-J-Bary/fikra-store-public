use crate::db::DbPool;
use crate::errors::AppError;

/// Shared state for all handlers. The database is optional so the API can run
/// before PostgreSQL is up (for example during local setup).
#[derive(Clone)]
pub struct AppState {
    pub pool: Option<DbPool>,
}

impl AppState {
    pub fn db(&self) -> Result<&DbPool, AppError> {
        self.pool
            .as_ref()
            .ok_or_else(|| AppError::service_unavailable("Database is not available"))
    }
}
