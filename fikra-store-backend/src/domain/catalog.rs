use serde::{Deserialize, Serialize};

/// Text in Arabic and English. Kept for the admin forms and existing API fields.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Localized {
    pub ar: String,
    pub en: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Availability {
    Available,
    Limited,
    SoldOut,
}

impl Availability {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_lowercase().as_str() {
            "available" => Some(Availability::Available),
            "limited" => Some(Availability::Limited),
            "sold_out" | "soldout" => Some(Availability::SoldOut),
            _ => None,
        }
    }

    pub fn is_sold_out(&self) -> bool {
        matches!(self, Availability::SoldOut)
    }
}

/// A product is visible to a customer type when both the product switch and
/// its category switch are on (or the category is missing).
pub fn visible_to_tier(
    product_visible: bool,
    category: Option<(bool, bool, bool, bool)>,
    tier: &str,
) -> bool {
    let allowed = match tier {
        "half" => product_visible,
        "wholesale" => product_visible,
        _ => product_visible,
    };
    if !allowed {
        return false;
    }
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
