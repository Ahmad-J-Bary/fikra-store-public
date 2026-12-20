//! Which catalog rows a price tier is allowed to buy.

use crate::infrastructure::db::orders::ProductPick;

pub(crate) fn visible_for_tier(product: &ProductPick, tier: &str) -> bool {
    crate::domain::catalog::product_offered(
        tier,
        product.visible_to_retail,
        product.visible_to_half,
        product.visible_to_wholesale,
        product.half_wholesale_price_usd,
        product.wholesale_price_usd,
    )
}

pub(crate) fn category_visible(category: Option<(bool, bool, bool, bool)>, tier: &str) -> bool {
    match category {
        None => true,
        Some((active, retail, half, wholesale)) => {
            active
                && match tier {
                    "half" => half,
                    "wholesale" => wholesale,
                    _ => retail,
                }
        }
    }
}
