//! Notification inbox and activity log SQL.

mod activity;
mod inbox;
mod rows;

pub use activity::{create_activity, list_activity, log};
pub use inbox::{delete_notification, list_notifications, mark_read, push, summary};
pub use rows::{
    ActivityDto, ActivityQuery, ActivityRow, CreateActivityRequest, NotificationDto,
    NotificationListDto, NotificationRow, NotificationSummaryDto, ReadRequest, to_dto,
};
