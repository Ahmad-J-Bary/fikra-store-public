//! Which catalog rows a price tier is allowed to buy.

use crate::infrastructure::db::orders::ProductPick;

pub(crate) fn visible_for_tier(product: &ProductPick, tier: &str) -> bool {
    match tier {
        "half" => product.visible_to_half,
        "wholesale" => product.visible_to_wholesale,
        _ => product.visible_to_retail,
    }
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
