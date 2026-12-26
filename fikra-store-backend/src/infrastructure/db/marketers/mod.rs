//! Marketer SQL.

mod account;
mod admin;
mod rows;

pub use account::{
    CodeLookup, account_taken, code_lookup, convert_customer_to_marketer, default_rates,
    find_marketer_login, load_me, load_shop, marketer_phone_taken,
};
pub use admin::{
    approve, code_taken, ensure_marketer, list_marketers, marketer_detail, pay_commissions, reject,
    save_defaults, set_status, update_rates,
};
pub use rows::{
    CodeInfo, ConvertMarketer, DefaultsDto, MarketerAdminDbRow, MarketerAdminDetail,
    MarketerAdminOrder, MarketerAdminRow, MarketerMe, MarketerOrder, MarketerRateWrite,
    MarketerStats, PayoutDetails, PayoutMethod,
};
