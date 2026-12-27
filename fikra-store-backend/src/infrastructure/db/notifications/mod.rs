//! Notification inbox SQL.

mod inbox;
mod rows;

pub use inbox::{delete_notification, list_notifications, mark_read, push, summary};
pub use rows::{
    NotificationDto, NotificationListDto, NotificationRow, NotificationSummaryDto, ReadRequest,
    to_dto,
};
