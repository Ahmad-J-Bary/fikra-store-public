//! Marketer SQL.

mod account;
mod admin;
mod rows;

pub use account::{
    account_taken, code_info, default_rates, find_marketer_login, insert_marketer, load_me,
    marketer_phone_taken,
};
pub use admin::{
    approve, code_taken, ensure_marketer, list_marketers, marketer_detail, pay_commissions, reject,
    save_defaults, set_status, update_rates,
};
pub use rows::{
    CodeInfo, DefaultsDto, MarketerAdminDetail, MarketerAdminOrder, MarketerAdminRow, MarketerMe,
    MarketerOrder, MarketerStats, NewMarketer,
};
