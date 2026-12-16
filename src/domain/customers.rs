use rust_decimal::Decimal;
use rust_decimal::prelude::*;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PriceTier {
    Retail,
    Half,
    Wholesale,
}

impl PriceTier {
    pub fn parse(raw: &str) -> Self {
        match raw.trim().to_lowercase().as_str() {
            "half" => PriceTier::Half,
            "wholesale" => PriceTier::Wholesale,
            _ => PriceTier::Retail,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            PriceTier::Retail => "retail",
            PriceTier::Half => "half",
            PriceTier::Wholesale => "wholesale",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DiscountKind {
    Percent,
    Amount,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Discount {
    pub kind: DiscountKind,
    pub value: Decimal,
}

/// Everything the unit price needs for one product line.
#[derive(Debug, Clone, Copy)]
pub struct PricingInput {
    pub price: Decimal,
    pub discount: Option<Discount>,
    pub half_wholesale_price: Option<Decimal>,
    pub wholesale_price: Option<Decimal>,
    pub half_min_qty: i32,
    pub wholesale_min_qty: i32,
}

fn to_decimal(value: f64) -> Decimal {
    Decimal::from_f64(value).unwrap_or(Decimal::ZERO).round_dp(2)
}

fn opt_decimal(value: Option<f64>) -> Option<Decimal> {
    value.map(to_decimal)
}

impl PricingInput {
    /// Build the input from the double precision columns in PostgreSQL.
    pub fn from_f64(
        price: f64,
        discount: Option<(&str, f64)>,
        half_wholesale_price: Option<f64>,
        wholesale_price: Option<f64>,
        half_min_qty: i32,
        wholesale_min_qty: i32,
    ) -> Self {
        let discount = discount.map(|(kind, value)| Discount {
            kind: if kind == "amount" { DiscountKind::Amount } else { DiscountKind::Percent },
            value: to_decimal(value),
        });
        Self {
            price: to_decimal(price),
            discount,
            half_wholesale_price: opt_decimal(half_wholesale_price),
            wholesale_price: opt_decimal(wholesale_price),
            half_min_qty,
            wholesale_min_qty,
        }
    }

    /// Price after the product discount, for retail customers.
    pub fn retail_unit(&self) -> Decimal {
        match self.discount {
            Some(Discount { kind: DiscountKind::Percent, value }) => {
                (self.price * (Decimal::ONE - value / Decimal::from(100))).max(Decimal::ZERO)
            }
            Some(Discount { kind: DiscountKind::Amount, value }) => {
                (self.price - value).max(Decimal::ZERO)
            }
            None => self.price,
        }
    }

    /// Unit price for a tier and quantity. The admin sets a quantity range per product:
    /// from wholesale_min_qty the wholesale price applies, before it the half price.
    pub fn unit_price(&self, tier: PriceTier, qty: i32) -> Decimal {
        let retail = self.retail_unit();
        match tier {
            PriceTier::Retail => retail,
            PriceTier::Half | PriceTier::Wholesale => {
                if qty >= self.wholesale_min_qty {
                    self.wholesale_price.or(self.half_wholesale_price).unwrap_or(retail)
                } else if qty >= self.half_min_qty {
                    self.half_wholesale_price.or(self.wholesale_price).unwrap_or(retail)
                } else {
                    retail
                }
            }
        }
    }
}

/// Discount percentage shown next to the line, compared to the list price.
pub fn discount_pct(list_price: Decimal, unit: Decimal) -> i32 {
    if list_price <= Decimal::ZERO {
        return 0;
    }
    let ratio = (Decimal::ONE - unit / list_price) * Decimal::from(100);
    ratio.round().to_i32().unwrap_or(0)
}

/// Apply a marketer discount code to an order subtotal.
/// Returns the discount amount and the new total, both rounded to two decimals.
pub fn apply_coupon(subtotal: Decimal, customer_discount_pct: Decimal) -> (Decimal, Decimal) {
    let discount = (subtotal * customer_discount_pct / Decimal::from(100)).round_dp(2);
    let total = (subtotal - discount).max(Decimal::ZERO).round_dp(2);
    (discount, total)
}

/// Commission earned by the marketer on the order total.
pub fn commission(total: Decimal, commission_pct: Decimal) -> Decimal {
    (total * commission_pct / Decimal::from(100)).round_dp(2)
}

/// Round a USD amount to two decimals for storage and API output.
pub fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

#[cfg(test)]
mod tests {
    use super::*;
    use rust_decimal_macros::dec;

    fn input() -> PricingInput {
        PricingInput {
            price: dec!(100),
            discount: Some(Discount { kind: DiscountKind::Percent, value: dec!(10) }),
            half_wholesale_price: Some(dec!(85)),
            wholesale_price: Some(dec!(70)),
            half_min_qty: 3,
            wholesale_min_qty: 10,
        }
    }

    #[test]
    fn retail_pays_the_discounted_price() {
        let p = input();
        assert_eq!(p.unit_price(PriceTier::Retail, 50), dec!(90));
    }

    #[test]
    fn wholesale_uses_half_then_wholesale_range() {
        let p = input();
        assert_eq!(p.unit_price(PriceTier::Wholesale, 1), dec!(90));
        assert_eq!(p.unit_price(PriceTier::Wholesale, 3), dec!(85));
        assert_eq!(p.unit_price(PriceTier::Wholesale, 9), dec!(85));
        assert_eq!(p.unit_price(PriceTier::Wholesale, 10), dec!(70));
    }

    #[test]
    fn half_tier_uses_the_same_ranges() {
        let p = input();
        assert_eq!(p.unit_price(PriceTier::Half, 2), dec!(90));
        assert_eq!(p.unit_price(PriceTier::Half, 4), dec!(85));
        assert_eq!(p.unit_price(PriceTier::Half, 12), dec!(70));
    }

    #[test]
    fn amount_discount_does_not_go_below_zero() {
        let p = PricingInput {
            price: dec!(10),
            discount: Some(Discount { kind: DiscountKind::Amount, value: dec!(15) }),
            half_wholesale_price: None,
            wholesale_price: None,
            half_min_qty: 1,
            wholesale_min_qty: 10,
        };
        assert_eq!(p.retail_unit(), dec!(0));
    }

    #[test]
    fn line_discount_percentage_is_vs_list_price() {
        assert_eq!(discount_pct(dec!(100), dec!(90)), 10);
        assert_eq!(discount_pct(dec!(0), dec!(10)), 0);
    }

    #[test]
    fn coupon_and_commission_round_to_two_decimals() {
        let (discount, total) = apply_coupon(dec!(30.50), dec!(10));
        assert_eq!(discount, dec!(3.05));
        assert_eq!(total, dec!(27.45));
        assert_eq!(commission(dec!(27.45), dec!(5)), dec!(1.37));
    }

    #[test]
    fn total_with_wholesale_lines() {
        let p = input();
        let mut total = dec!(0);
        for (qty, tier) in [(2, PriceTier::Wholesale), (10, PriceTier::Wholesale), (1, PriceTier::Retail)] {
            total += p.unit_price(tier, qty) * Decimal::from(qty);
        }
        assert_eq!(total, dec!(970));
    }
}
