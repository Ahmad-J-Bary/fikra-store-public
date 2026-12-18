//! Customer use cases.

mod admin;
mod storefront;

pub use admin::{
    list_applications, list_customers, reject_application, set_phone_tier, set_user_tier,
};
pub use crate::infrastructure::db::customers::{MerchantApplicationDto, MerchantApplicationState};
pub use storefront::{
    apply_merchant, list_tiers, my_merchant_application, tier_for_phone, update_profile,
    MerchantApplicationInput,
};
