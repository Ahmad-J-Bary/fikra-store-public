//! Marketer use cases.

mod account;
mod admin;

pub use account::{
    ApplyInput, account_taken, apply_marketer, code_info, customer_blocks_marketer, default_rates,
    load_me, login_marketer,
};
pub use admin::{
    RatesInput, approve, get_defaults, list_marketers, marketer_detail, pay_commissions, reject,
    save_defaults, set_status, update_marketer,
};
