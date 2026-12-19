use crate::infrastructure::security::hash_secret;
use sqlx::PgPool;
use uuid::Uuid;

struct SeedProduct {
    slug: &'static str,
    name_ar: &'static str,
    name_en: &'static str,
    category: &'static str,
    price: f64,
    hues: [i32; 2],
    availability: &'static str,
    featured: bool,
    is_new: bool,
    discount: Option<(&'static str, f64)>,
}

const CATEGORIES: [(&str, &str, &str, i32); 6] = [
    ("audio", "سماعات وصوتيات", "Headphones & audio", 0),
    ("watches", "ساعات ذكية", "Smart watches", 1),
    ("home", "المنزل الذكي", "Smart home", 2),
    ("charging", "شواحن وطاقة", "Charging & power", 3),
    ("gadgets", "إكسسوارات ذكية", "Smart gadgets", 4),
    ("lighting", "إضاءة ذكية", "Smart lighting", 5),
];

const PRODUCTS: [SeedProduct; 12] = [
    SeedProduct {
        slug: "airbeat-pro",
        name_ar: "سماعات AirBeat Pro اللاسلكية",
        name_en: "AirBeat Pro wireless earbuds",
        category: "audio",
        price: 39.0,
        hues: [142, 86],
        availability: "available",
        featured: true,
        is_new: false,
        discount: Some(("percent", 20.0)),
    },
    SeedProduct {
        slug: "bass-box-mini",
        name_ar: "مكبر صوت Bass Box Mini",
        name_en: "Bass Box Mini speaker",
        category: "audio",
        price: 25.0,
        hues: [160, 120],
        availability: "limited",
        featured: false,
        is_new: true,
        discount: None,
    },
    SeedProduct {
        slug: "studio-over-ear",
        name_ar: "سماعة رأس Studio",
        name_en: "Studio over-ear headphones",
        category: "audio",
        price: 55.0,
        hues: [96, 60],
        availability: "available",
        featured: false,
        is_new: false,
        discount: None,
    },
    SeedProduct {
        slug: "fit-watch-s8",
        name_ar: "ساعة Fit Watch S8",
        name_en: "Fit Watch S8",
        category: "watches",
        price: 45.0,
        hues: [210, 170],
        availability: "available",
        featured: true,
        is_new: true,
        discount: Some(("percent", 24.0)),
    },
    SeedProduct {
        slug: "kids-gps-watch",
        name_ar: "ساعة أطفال بتتبع GPS",
        name_en: "Kids GPS watch",
        category: "watches",
        price: 35.0,
        hues: [320, 280],
        availability: "limited",
        featured: false,
        is_new: false,
        discount: None,
    },
    SeedProduct {
        slug: "smart-plug-wifi",
        name_ar: "قابس ذكي WiFi",
        name_en: "WiFi smart plug",
        category: "home",
        price: 12.0,
        hues: [110, 70],
        availability: "available",
        featured: false,
        is_new: false,
        discount: Some(("amount", 3.0)),
    },
    SeedProduct {
        slug: "robot-vacuum-x1",
        name_ar: "مكنسة روبوت X1",
        name_en: "Robot vacuum X1",
        category: "home",
        price: 149.0,
        hues: [60, 100],
        availability: "limited",
        featured: true,
        is_new: false,
        discount: Some(("amount", 30.0)),
    },
    SeedProduct {
        slug: "gan-charger-65w",
        name_ar: "شاحن GaN بقوة 65 واط",
        name_en: "GaN charger 65W",
        category: "charging",
        price: 28.0,
        hues: [40, 80],
        availability: "available",
        featured: false,
        is_new: true,
        discount: None,
    },
    SeedProduct {
        slug: "power-bank-20k",
        name_ar: "باور بانك 20000mAh",
        name_en: "Power bank 20000mAh",
        category: "charging",
        price: 24.0,
        hues: [170, 130],
        availability: "available",
        featured: false,
        is_new: false,
        discount: Some(("percent", 15.0)),
    },
    SeedProduct {
        slug: "phone-gimbal",
        name_ar: "مثبت تصوير Gimbal",
        name_en: "Phone gimbal",
        category: "gadgets",
        price: 42.0,
        hues: [10, 40],
        availability: "available",
        featured: true,
        is_new: false,
        discount: None,
    },
    SeedProduct {
        slug: "mini-projector",
        name_ar: "بروجكتر صغير محمول",
        name_en: "Mini projector",
        category: "gadgets",
        price: 89.0,
        hues: [240, 270],
        availability: "limited",
        featured: false,
        is_new: true,
        discount: Some(("percent", 18.0)),
    },
    SeedProduct {
        slug: "sunset-lamp",
        name_ar: "مصباح الغروب",
        name_en: "Sunset lamp",
        category: "lighting",
        price: 15.0,
        hues: [20, 340],
        availability: "available",
        featured: false,
        is_new: true,
        discount: Some(("percent", 25.0)),
    },
];

/// Insert demo catalog rows and the admin account. Safe to run on every start.
pub async fn seed(pool: &PgPool, admin_email: &str, admin_password: &str) -> Result<(), String> {
    for (slug, ar, en, order) in CATEGORIES {
        sqlx::query(
            "INSERT INTO categories (slug, name_ar, name_en, sort_order) VALUES ($1, $2, $3, $4) ON CONFLICT (slug) DO NOTHING",
        )
        .bind(slug)
        .bind(ar)
        .bind(en)
        .bind(order)
        .execute(pool)
        .await
        .map_err(|err| err.to_string())?;
    }

    let existing: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM products")
        .fetch_one(pool)
        .await
        .map_err(|err| err.to_string())?;

    if existing == 0 {
        for p in PRODUCTS {
            let (discount_type, discount_value) = match p.discount {
                Some((kind, value)) => (Some(kind), Some(value)),
                None => (None, None),
            };
            sqlx::query(
                "INSERT INTO products (id, slug, name_ar, name_en, description_ar, description_en, details_ar, details_en, category_slug, price_usd, discount_type, discount_value, availability, featured, is_new, hues, stock)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)",
            )
            .bind(Uuid::new_v4())
            .bind(p.slug)
            .bind(p.name_ar)
            .bind(p.name_en)
            .bind("منتج ذكي مختار بعناية، مناسب للاستخدام اليومي مع ضمان المتجر.")
            .bind("A carefully picked smart product for everyday use, backed by our store.")
            .bind("يُشحن من مستودعنا في دمشق. الدفع عند الاستلام.")
            .bind("Shipped from our Damascus warehouse. Cash on delivery.")
            .bind(p.category)
            .bind(p.price)
            .bind(discount_type)
            .bind(discount_value)
            .bind(p.availability)
            .bind(p.featured)
            .bind(p.is_new)
            .bind(p.hues.to_vec())
            .bind(20)
            .execute(pool)
            .await
            .map_err(|err| err.to_string())?;
        }
    }

    seed_admin(pool, admin_email, admin_password).await?;
    Ok(())
}

async fn seed_admin(pool: &PgPool, email: &str, password: &str) -> Result<(), String> {
    let exists: Option<Uuid> = sqlx::query_scalar("SELECT id FROM users WHERE email = $1")
        .bind(email)
        .fetch_optional(pool)
        .await
        .map_err(|err| err.to_string())?;

    if exists.is_some() {
        return Ok(());
    }
    if !crate::infrastructure::security::password_length_ok(password) {
        return Err(
            "ADMIN_PASSWORD must be 8 to 128 characters before the admin account can be created"
                .to_string(),
        );
    }
    let hash = hash_secret(password)?;
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES ($1,$2,$3,$4,$5,'admin')",
    )
    .bind(Uuid::new_v4())
    .bind(email)
    .bind(hash)
    .bind("Store Admin")
    .bind("+963947986971")
    .execute(pool)
    .await
    .map_err(|err| err.to_string())?;
    Ok(())
}
