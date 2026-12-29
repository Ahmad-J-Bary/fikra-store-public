//! Customer use cases.

mod admin;
mod storefront;

pub use crate::application::records::{MerchantApplicationDto, MerchantApplicationState};
pub use admin::{
    list_applications, list_customers, reject_application, set_phone_tier, set_user_tier,
};
pub use storefront::{
    MerchantApplicationInput, apply_merchant, list_tiers, my_merchant_application, tier_for_phone,
    update_merchant_store_name, update_profile,
};
