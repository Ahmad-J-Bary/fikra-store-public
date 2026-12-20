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

/// A merchant tier is offered the product only when its own switch is on and
/// its own price is set. Retail does not need a merchant price.
pub fn product_offered(
    tier: &str,
    visible_retail: bool,
    visible_half: bool,
    visible_wholesale: bool,
    half_price: Option<f64>,
    wholesale_price: Option<f64>,
) -> bool {
    let priced = |price: Option<f64>| price.is_some_and(|value| value > 0.0);
    match tier {
        "half" => visible_half && priced(half_price),
        "wholesale" => visible_wholesale && priced(wholesale_price),
        _ => visible_retail,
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

#[cfg(test)]
mod tests {
    use super::product_offered;

    #[test]
    fn half_needs_its_own_price() {
        assert!(product_offered("half", true, true, true, Some(115.0), None));
        assert!(!product_offered("half", true, true, true, None, Some(29.0)));
        assert!(!product_offered("half", true, true, true, Some(0.0), None));
        assert!(!product_offered(
            "half",
            true,
            false,
            true,
            Some(115.0),
            None
        ));
    }

    #[test]
    fn wholesale_needs_its_own_price() {
        assert!(product_offered(
            "wholesale",
            true,
            true,
            true,
            None,
            Some(29.0)
        ));
        assert!(!product_offered(
            "wholesale",
            true,
            true,
            true,
            Some(115.0),
            None
        ));
    }

    #[test]
    fn retail_does_not_need_a_merchant_price() {
        assert!(product_offered("retail", true, false, false, None, None));
        assert!(!product_offered(
            "retail",
            false,
            true,
            true,
            Some(10.0),
            Some(8.0)
        ));
    }
}
