import crypto from "node:crypto";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { hashPassword } from "./auth";

declare global {
  var __mrYummyPgPool: Pool | undefined;
  var __mrYummyInitPromise: Promise<void> | undefined;
}

function getPool(): Pool {
  if (!globalThis.__mrYummyPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is missing");
    }
    globalThis.__mrYummyPgPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 20000,
    });
  }
  return globalThis.__mrYummyPgPool;
}

export async function ensureDb(): Promise<Pool> {
  const pool = getPool();
  if (!globalThis.__mrYummyInitPromise) {
    globalThis.__mrYummyInitPromise = (async () => {
      await initSchema(pool);
      await ensureSeeded(pool);
    })().catch((err) => {
      globalThis.__mrYummyInitPromise = undefined;
      throw err;
    });
  }
  await globalThis.__mrYummyInitPromise;
  return pool;
}

export async function queryAll<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const pool = await ensureDb();
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await queryAll<T>(text, params);
  return rows[0];
}

export async function execute(
  text: string,
  params: unknown[] = []
): Promise<number> {
  const pool = await ensureDb();
  const res = await pool.query(text, params);
  return res.rowCount ?? 0;
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = await ensureDb();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function initSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS branches (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_fr TEXT NOT NULL,
      address_ar TEXT NOT NULL,
      address_fr TEXT NOT NULL,
      maps_url TEXT NOT NULL DEFAULT '',
      phones_json TEXT NOT NULL DEFAULT '[]',
      weekday_hours TEXT NOT NULL DEFAULT '11:00 - 22:30',
      friday_hours TEXT NOT NULL DEFAULT '16:00 - 22:30',
      is_open INTEGER NOT NULL DEFAULT 1,
      delivery_enabled INTEGER NOT NULL DEFAULT 1,
      pickup_enabled INTEGER NOT NULL DEFAULT 1,
      dine_in_enabled INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categories (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_fr TEXT NOT NULL,
      description_ar TEXT NOT NULL DEFAULT '',
      icon TEXT NOT NULL DEFAULT 'utensils',
      image_url TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_fr TEXT NOT NULL,
      description_ar TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      base_price INTEGER NOT NULL,
      discount_price INTEGER,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_visible INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      badge_text TEXT,
      variants_json TEXT NOT NULL DEFAULT '[]',
      addons_json TEXT NOT NULL DEFAULT '[]',
      branch_ids_json TEXT NOT NULL DEFAULT '[1,2]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (NOW()::TEXT)
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id SERIAL PRIMARY KEY,
      title_ar TEXT NOT NULL,
      subtitle_ar TEXT NOT NULL DEFAULT '',
      badge_text TEXT NOT NULL DEFAULT 'عرض خاص',
      promo_type TEXT NOT NULL DEFAULT 'percentage',
      discount_value INTEGER NOT NULL DEFAULT 0,
      bundle_price INTEGER,
      target_category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      target_product_ids_json TEXT NOT NULL DEFAULT '[]',
      image_url TEXT NOT NULL DEFAULT '',
      starts_at TEXT,
      ends_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      show_on_home INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      description_ar TEXT NOT NULL DEFAULT '',
      discount_type TEXT NOT NULL DEFAULT 'percentage',
      discount_value INTEGER NOT NULL DEFAULT 0,
      min_order_amount INTEGER NOT NULL DEFAULT 0,
      max_discount_amount INTEGER,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
      starts_at TEXT,
      ends_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (NOW()::TEXT)
    );

    CREATE TABLE IF NOT EXISTS banners (
      id SERIAL PRIMARY KEY,
      title_ar TEXT NOT NULL,
      subtitle_ar TEXT NOT NULL DEFAULT '',
      cta_text_ar TEXT NOT NULL DEFAULT 'اطلب الآن',
      cta_link TEXT NOT NULL DEFAULT '#menu',
      image_url TEXT NOT NULL DEFAULT '',
      badge_text TEXT NOT NULL DEFAULT '',
      theme_style TEXT NOT NULL DEFAULT 'crimson',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS delivery_zones (
      id SERIAL PRIMARY KEY,
      name_ar TEXT NOT NULL,
      fee INTEGER NOT NULL DEFAULT 0,
      estimated_minutes INTEGER NOT NULL DEFAULT 30,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      tracking_code TEXT UNIQUE NOT NULL,
      branch_id INTEGER NOT NULL REFERENCES branches(id),
      order_type TEXT NOT NULL,
      table_number TEXT,
      delivery_zone_id INTEGER,
      delivery_zone_name TEXT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_address TEXT,
      notes TEXT,
      items_json TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL,
      coupon_code TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (NOW()::TEXT),
      updated_at TEXT NOT NULL DEFAULT (NOW()::TEXT)
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin'
    );
  `);
}

async function ensureSeeded(pool: Pool): Promise<void> {
  const check = await pool.query<{ c: string }>(
    "SELECT COUNT(*) as c FROM branches"
  );
  if (Number(check.rows[0]?.c || 0) > 0) return;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. Hardened Admin User (Strong username + scrypt-hashed password)
    const adminUser = process.env.ADMIN_USERNAME || "mryummy_owner_05";
    const adminPass =
      process.env.ADMIN_PASSWORD || crypto.randomBytes(18).toString("base64url");
    await client.query(
      "INSERT INTO admin_users (username, name, password_hash, role) VALUES ($1, $2, $3, $4) ON CONFLICT (username) DO NOTHING",
      [adminUser, "مدير Mr. Yummy", hashPassword(adminPass), "super_admin"]
    );

    // 2. Site Settings
    const settings: [string, string][] = [
      ["store_name", "Mr. Yummy Batna"],
      ["tagline", "Fresh & Tasty • Put the YUMMY in your TUMMY"],
      ["announcement_enabled", "1"],
      [
        "announcement_text",
        "🔥 عروض #جمعة_يمي كل جمعة ابتداءً من 16:00 | خصم 15% للطلبة بكود STUDENT15 | اطلب الآن من أقرب فرع في باتنة!",
      ],
      ["announcement_bg", "#E42E1B"],
      ["hero_show_logo", "1"],
      ["show_promos_section", "1"],
      ["show_coupons_section", "1"],
      ["show_best_sellers", "1"],
      ["show_branches_section", "1"],
      ["show_menu_sheets_gallery", "1"],
      ["accepting_orders", "1"],
      [
        "pause_message",
        "نعتذر، استقبال الطلبات الإلكترونية متوقف مؤقتاً بسبب الضغط. يمكنكم الاتصال مباشرة بأرقام المطعم.",
      ],
      ["instagram_url", "https://www.instagram.com/mr_yummy_batna"],
      ["threads_url", "https://www.threads.com/@mr_yummy_batna"],
      ["loyalty_note", "بطاقة الوفاء (Fidelity Card): 50 نقطة = خصم 500 دج"],
      [
        "student_discount_note",
        "خصم 15% للطلبة عند إظهار بطاقة الطالب أو استخدام كود STUDENT15",
      ],
    ];
    for (const [k, v] of settings) {
      await client.query(
        "INSERT INTO site_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING",
        [k, v]
      );
    }

    // 3. Branches
    await client.query(
      `INSERT INTO branches (slug, name_ar, name_fr, address_ar, address_fr, maps_url, phones_json, weekday_hours, friday_hours, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        "branch-1",
        "الفرع الأول — طريق بسكرة (عمارات بوزغاية / سنتر مداسي)",
        "Branche 1 — Route de Biskra (Bouzghaia / Madaci Center)",
        "طريق بسكرة مقابل عمارات بوزغاية، حي المجاهدين (سنتر مداسي)، باتنة 05000",
        "Lotissement des Moujahidines, Route de Biskra face Bouzghaia, Batna 05000",
        "https://maps.app.goo.gl/dstVDyQCzsoxSL3E7",
        JSON.stringify(["0676818999", "0556651087", "0776833335", "0697788550"]),
        "الأحد - الخميس: 11:00 - 22:30",
        "الجمعة: 16:00 - 22:30",
        1,
      ]
    );
    await client.query(
      `INSERT INTO branches (slug, name_ar, name_fr, address_ar, address_fr, maps_url, phones_json, weekday_hours, friday_hours, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        "branch-2",
        "الفرع الثاني (#02) — طريق بسكرة (مقابل فيستيفال سيتي)",
        "Branche 2 (#02) — Route de Biskra (Festival City)",
        "طريق بسكرة مقابل فيستيفال سيتي / مقابل إذاعة باتنة، باتنة",
        "Route de Biskra, face Festival City / Radio Batna, Batna",
        "https://maps.app.goo.gl/dstVDyQCzsoxSL3E7",
        JSON.stringify(["0799968020", "0540746402", "0652610530"]),
        "يومياً: 11:00 - 22:30",
        "الجمعة: 16:00 - 22:30",
        2,
      ]
    );

    // 4. Delivery Zones
    const zones: [string, number, number, number][] = [
      ["طريق بسكرة / عمارات بوزغاية / فيستيفال سيتي", 150, 20, 1],
      ["وسط المدينة / الكور / لارين", 200, 25, 2],
      ["بوعقال / حي 1200 مسكن / بوزوران", 200, 30, 3],
      ["الشعبة / تامشيط / الأقطاب الجامعية", 250, 35, 4],
      ["حملة 1 / حملة 2 / حملة 3", 300, 40, 5],
      ["فسديس / المناطق المجاورة", 400, 45, 6],
    ];
    for (const z of zones) {
      await client.query(
        "INSERT INTO delivery_zones (name_ar, fee, estimated_minutes, sort_order) VALUES ($1,$2,$3,$4)",
        z
      );
    }

    // 5. Banners
    const banners: [string, string, string, string, string, string, string, number][] = [
      [
        "قرمشة اليوم وطعم لا يُقاوم في باتنة!",
        "اكتشف وجبات الدجاج البروستد والمشوي، البرغر، الطاكوس، والبيتزا المحضرة طازجة يومياً من Mr. Yummy.",
        "تصفح المنيو واطلب الآن",
        "#menu",
        "/images/food/hero-feast.jpg",
        "Fresh & Tasty",
        "crimson",
        1,
      ],
      [
        "سماش برغر & طاكوس سيجنيتشر بخلطة يمي الخاصة",
        "لحم طازج 100%، جبن شيدار ذائب، وصلصة يمي السرية مع بوكسات ووجبات اقتصادية وعائلية.",
        "اطلب البرغر والطاكوس",
        "#menu",
        "/images/food/smash-burger.jpg",
        "الأكثر طلباً",
        "obsidian",
        2,
      ],
      [
        "عروض الطلبة وبطاقة الوفاء + #جمعة_يمي",
        "خصم 15% للطلبة مع كود STUDENT15، وخصم 10% على طلبك الأول بكود YUMMY10.",
        "استخدم الكوبونات الآن",
        "#coupons",
        "/images/food/french-tacos.jpg",
        "عروض حصرية",
        "gold",
        3,
      ],
    ];
    for (const b of banners) {
      await client.query(
        `INSERT INTO banners (title_ar, subtitle_ar, cta_text_ar, cta_link, image_url, badge_text, theme_style, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        b
      );
    }

    // 6. Categories
    const insertCat = async (
      slug: string,
      nameAr: string,
      nameFr: string,
      descAr: string,
      icon: string,
      img: string,
      order: number,
      featured: number
    ) => {
      const r = await client.query<{ id: number }>(
        `INSERT INTO categories (slug, name_ar, name_fr, description_ar, icon, image_url, sort_order, is_visible, is_featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7,1,$8) RETURNING id`,
        [slug, nameAr, nameFr, descAr, icon, img, order, featured]
      );
      return r.rows[0].id;
    };

    const catBroasted = await insertCat("broasted-chicken", "الدجاج المقلي (البروستد)", "Broasted Chicken Meal", "تندرز، بونلس، بروستد، ووجبات عائلية مقرمشة", "flame", "/images/food/broasted-chicken.jpg", 1, 1);
    const catGrilled = await insertCat("grilled-chicken", "الدجاج المشوي", "Grilled Chicken Meal", "جوانح مشوية، بيري بيري، بوراك، ووجبات عائلية مشوية", "utensils", "/images/food/grilled-chicken.jpg", 2, 0);
    const catBurgers = await insertCat("burgers", "البرغر وبوكسات البرغر", "Our Burger", "سماش برغر، زينغر، تاور، تشيلي لايم وبوكسات متكاملة", "sandwich", "/images/food/smash-burger.jpg", 3, 1);
    const catTacos = await insertCat("tacos", "الطاكوس وسيجنيتشر يمي", "Our Tacos & Signatures", "طاكوس سامبل ودوبل + توقيعات Mr. Yummy الغراتيني", "sparkles", "/images/food/french-tacos.jpg", 4, 1);
    const catSandwiches = await insertCat("sandwiches-boxes", "السندويشات والبوكسات", "Sandwiches & Boxes", "تويستر راب، مكسيكان تشيكن، هابي بوكس ومنيو الأطفال", "package", "/images/food/zinger-burger.jpg", 5, 0);
    const catPizzaTomato = await insertCat("pizza-tomato", "بيتزا صلصة طماطم", "Pizza Sauce Tomate", "بيتزا بصلصة الطماطم الإيطالية بمقاسات L و XL و XXL", "pizza", "/images/food/pizza-4saisons.jpg", 6, 1);
    const catPizzaCream = await insertCat("pizza-cream", "بيتزا كرام فراش وميزون", "Pizza Crème Fraîche & Maison", "بيتزا بالكرام فراش، 4 فصول، وبيتزا يمي الخاصة", "pizza", "/images/food/pizza-4saisons.jpg", 7, 0);
    const catSnacks = await insertCat("snacks", "الوجبات الخفيفة والأرز", "Our Snacks", "تشيز فرايز، بوتين دجاج، بوبكورن دجاج وأطباق الأرز البسمتي", "cookie", "/images/food/crispy-fries.jpg", 8, 0);
    const catCafe = await insertCat("mr-cafe", "ركن Mr. Café", "Mr. Café", "مشروبات ساخنة وباردة وحلويات مثل هوت شوكليت مارشميلو", "coffee", "/images/logo.png", 9, 0);

    const burgerAddons = [
      { id: "combo-meal", name_ar: "إضافة وجبة (بطاطا + مشروب)", name_fr: "Frites + Boisson", price: 150 },
      { id: "soudjouk-poulet", name_ar: "إضافة سجوق دجاج", name_fr: "Soudjouk Poulet", price: 50 },
      { id: "soudjouk-viande", name_ar: "إضافة سجوق لحم", name_fr: "Soudjouk Viande", price: 50 },
      { id: "onion-crispy", name_ar: "إضافة بصل مقرمش", name_fr: "Onion Crispy", price: 50 },
    ];
    const tacosAddons = [
      { id: "gratine-cheddar", name_ar: "غراتيني شيدار", name_fr: "Gratiné Cheddar", price: 150 },
      { id: "gratine-mozzarella", name_ar: "غراتيني موزريلا", name_fr: "Gratiné Mozzarella", price: 150 },
      { id: "gratine-camembert", name_ar: "غراتيني كاممبير", name_fr: "Gratiné Camembert", price: 150 },
      { id: "gratine-gouda", name_ar: "غراتيني غودا", name_fr: "Gratiné Gouda", price: 150 },
      { id: "gratine-spicy", name_ar: "غراتيني شيدار سبيسي", name_fr: "Gratiné Cheddar Spicy", price: 150 },
      { id: "tacos-combo", name_ar: "وجبة (بطاطا + مشروب)", name_fr: "Frites + Boisson", price: 150 },
      { id: "hamis-machwi", name_ar: "إضافة حميص مشوي", name_fr: "Hamis Machwi", price: 50 },
      { id: "onion-crispy", name_ar: "إضافة بصل مقرمش", name_fr: "Onion Crispy", price: 50 },
    ];
    const pizzaAddons = [
      { id: "extra-mushroom", name_ar: "إضافة فطر (Mushroom)", name_fr: "Extra Mushroom", price: 200 },
      { id: "extra-soudjouk", name_ar: "إضافة سجوق (Soudjouk)", name_fr: "Extra Soudjouk", price: 250 },
    ];
    const chickenExtras = [
      { id: "extra-frite", name_ar: "بطاطا إضافية", name_fr: "Frites", price: 100 },
      { id: "extra-coleslaw", name_ar: "سلطة كوليسلو", name_fr: "Coleslaw", price: 150 },
      { id: "extra-hamis", name_ar: "حميص", name_fr: "Hamis", price: 100 },
      { id: "extra-olives", name_ar: "زيتون مشكل", name_fr: "Olives", price: 200 },
      { id: "extra-4tenders", name_ar: "4 تندرز إضافي", name_fr: "4 Tenders", price: 550 },
    ];

    let pOrder = 1;
    const addProd = async (
      catId: number,
      slug: string,
      nameAr: string,
      nameFr: string,
      descAr: string,
      img: string,
      basePrice: number,
      discountPrice: number | null,
      featured: number,
      badge: string | null,
      variants: { id: string; label_ar: string; label_fr?: string; price: number }[],
      addons: { id: string; name_ar: string; name_fr?: string; price: number }[]
    ) => {
      await client.query(
        `INSERT INTO products (
          category_id, slug, name_ar, name_fr, description_ar, image_url,
          base_price, discount_price, is_available, is_visible, is_featured,
          badge_text, variants_json, addons_json, branch_ids_json, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,1,$9,$10,$11,$12,'[1,2]',$13)`,
        [
          catId,
          slug,
          nameAr,
          nameFr,
          descAr,
          img,
          basePrice,
          discountPrice,
          featured,
          badge,
          JSON.stringify(variants),
          JSON.stringify(addons),
          pOrder++,
        ]
      );
    };

    // 1. Broasted Chicken
    await addProd(catBroasted, "tenders-meal", "وجبة تندرز (Tenders Meal)", "TENDERS MEAL", "4 قطع تندرز، بطاطا، سلطة كوليسلو، صلصة يمي، مشروب", "/images/food/crispy-tenders.jpg", 800, null, 1, "الأكثر طلباً", [], chickenExtras);
    await addProd(catBroasted, "chilli-lime-meal", "وجبة تشيلي لايم (Chilli Lime Meal)", "CHILLI LIME MEAL", "4 تندرز متبل بصلصة الفلفل الحار والليمون، بطاطا، سلطة كوليسلو، صلصة يمي، مشروب", "/images/food/crispy-tenders.jpg", 800, null, 1, "حار ومنعش", [], chickenExtras);
    await addProd(catBroasted, "boneless-meal", "وجبة بونلس (Boneless Meal)", "BONELESS MEAL", "7 قطع مسحب أفخاذ، بطاطا، سلطة كوليسلو، صلصة يمي، مشروب", "/images/food/broasted-chicken.jpg", 750, null, 0, null, [], chickenExtras);
    await addProd(catBroasted, "pcs-broasted", "وجبة قطع البروستد (PCS Broasted)", "PCS BROASTED", "دجاج بروستد، بطاطا، سلطة كوليسلو، صلصة يمي، مشروب", "/images/food/broasted-chicken.jpg", 800, null, 0, null, [
      { id: "2pcs", label_ar: "قطعتان (2 pcs)", label_fr: "2 pcs", price: 800 },
      { id: "3pcs", label_ar: "3 قطع (3 pcs)", label_fr: "3 pcs", price: 900 },
    ], chickenExtras);
    await addProd(catBroasted, "smart-meal", "سمارت ميل (Smart Meal)", "SMART MEAL", "2 تندرز، 2 بونلس، 2 بوراك، سلطة كوليسلو، بطاطا، صلصة يمي، مشروب", "/images/food/broasted-chicken.jpg", 800, null, 1, "تشكيلة ذكية", [], chickenExtras);
    await addProd(catBroasted, "super-mega-deal", "سوبر ميغا ديل (Super Méga Deal)", "SUPER MÉGA DEAL", "5 تندرز، 7 بونلس، 3 بوراك، سلطة كوليسلو، بطاطا، صلصات يمي، مشروب كبير", "/images/food/broasted-chicken.jpg", 1600, null, 1, "عرض ثنائي", [], chickenExtras);
    await addProd(catBroasted, "dream-box", "دريم بوكس (Dream Box)", "DREAM BOX", "2 أفخاذ، 3 بوراك، 3 تندرز، 4 بونلس، سلطة كوليسلو، بطاطا، صلصات يمي، مشروب كبير", "/images/food/hero-feast.jpg", 1600, null, 0, null, [], chickenExtras);
    await addProd(catBroasted, "family-broasted-combo", "وجبة الدجاج المقلي العائلية", "FAMILY MEAL COMBO (BROASTED)", "8 قطع دجاج، 3 بوراك، 4 تندر، زيتون مشكل، 2 بطاطا، صلصات يمي، سلطة كوليسلو، حميص، مشروب عائلي", "/images/food/broasted-chicken.jpg", 3150, null, 1, "عائلي", [], chickenExtras);

    // 2. Grilled Chicken
    await addProd(catGrilled, "wings-meal", "وجبة أجنحة مشوية (Wings Meal)", "WINGS MEAL", "5 جوانح كاملة، بطاطا، صلصة يمي، حميص، مشروب", "/images/food/grilled-chicken.jpg", 750, null, 0, null, [], chickenExtras);
    await addProd(catGrilled, "pcs-peri-peri", "دجاج بيري بيري (PCS Peri Peri)", "PCS PERI PERI", "قطع دجاج مشوي متبلة، بطاطا، حميص، صلصة يمي، مشروب", "/images/food/grilled-chicken.jpg", 800, null, 0, null, [
      { id: "2pcs", label_ar: "قطعتان (2 pcs)", label_fr: "2 pcs", price: 800 },
      { id: "3pcs", label_ar: "3 قطع (3 pcs)", label_fr: "3 pcs", price: 900 },
    ], chickenExtras);
    await addProd(catGrilled, "mixte-bourak", "ميكست بوراك (Mixte Bourak)", "MIXTE BOURAK", "قطعة دجاج بروستد أو مشوية، 4 بوراك، بطاطا، سلطة كوليسلو، صلصة يمي، مشروب", "/images/food/grilled-chicken.jpg", 800, null, 0, null, [], chickenExtras);
    await addProd(catGrilled, "bourak-plate", "بوراك يمي (Bourak)", "BOURAK", "قطع بوراك مقرمشة مع صلصة يمي", "/images/food/broasted-chicken.jpg", 500, null, 0, null, [
      { id: "5pcs", label_ar: "5 قطع (5 pcs)", label_fr: "5 pcs", price: 500 },
      { id: "10pcs", label_ar: "10 قطع (10 pcs)", label_fr: "10 pcs", price: 950 },
    ], []);
    await addProd(catGrilled, "friendship-meal", "فريندشيب ميل (Friendship Meal)", "FRIENDSHIP MEAL", "3 قطع دجاج، 3 جوانح كاملة، 3 بوراك، سلطة، بطاطا، مشروب، صلصات يمي", "/images/food/grilled-chicken.jpg", 1450, null, 0, "للأصدقاء", [], chickenExtras);
    await addProd(catGrilled, "happy-wings", "هابي وينغز (Happy Wings)", "HAPPY WINGS", "8 جوانح كاملة، 3 بوراك، بطاطا، سلطة، صلصات يمي", "/images/food/grilled-chicken.jpg", 1300, null, 0, null, [], chickenExtras);
    await addProd(catGrilled, "family-grilled-combo", "وجبة الدجاج المشوي العائلية", "FAMILY MEAL COMBO (GRILLED)", "10 قطع دجاج، 4 أجنحة كاملة، 3 بوراك، زيتون مشكل، 2 بطاطا، صلصات يمي، سلطة، حميص، صلصة، مشروب", "/images/food/grilled-chicken.jpg", 3150, null, 0, "عائلي", [], chickenExtras);
    await addProd(catGrilled, "mixte-family-combo", "وجبة العائلة الميكست (مقلي + مشوي)", "MIXTE FAMILY MEAL COMBO", "5 قطع دجاج مشوي، 5 قطع دجاج بروستد، 3 جوانح مشوية، 3 تندرز، 3 بوراك، زيتون مشكل، 2 بطاطا، صلصات يمي، سلطة، حميص، مشروب", "/images/food/grilled-chicken.jpg", 3300, null, 1, "الأضخم للعائلة", [], chickenExtras);

    // 3. Burgers
    await addProd(catBurgers, "smash-burger", "سماش برغر (Smash Burger)", "SMASH BURGER", "2 لحم 100 غرام، سلطة، شيدار، كورنيشو، بصل، صلصة يمي", "/images/food/smash-burger.jpg", 450, null, 1, "100 غ لحم", [], burgerAddons);
    await addProd(catBurgers, "double-smash", "دوبل سماش (Double Smash)", "DOUBLE SMASH", "3 لحم 150 غرام، سلطة، 2 شيدار، كورنيشو، بصل، صلصة يمي", "/images/food/smash-burger.jpg", 500, null, 1, "150 غ لحم", [], burgerAddons);
    await addProd(catBurgers, "zinger-burger", "برغر زينغر (Zinger)", "ZINGER BURGER", "دجاج بروستد، سلطة، شيدار، كورنيشو، بصل، صلصة يمي", "/images/food/zinger-burger.jpg", 450, null, 1, "الأكثر طلباً", [], burgerAddons);
    await addProd(catBurgers, "grilled-chicken-burger", "غريلد تشيكن (Grilled Chicken)", "GRILLED CHICKEN", "دجاج بصلصة بيري بيري، سلطة، شيدار، كورنيشو، بصل، صلصة يمي", "/images/food/zinger-burger.jpg", 400, null, 0, null, [], burgerAddons);
    await addProd(catBurgers, "smoky-burger", "سموكي برغر (Smoky)", "SMOKY BURGER", "100 غرام لحم، بصل مكرمل، سجوق لحم، صلصة يمي، شيدار، سلطة، كورنيشو", "/images/food/smash-burger.jpg", 500, null, 0, null, [], burgerAddons);
    await addProd(catBurgers, "yummy-burger", "يمي برغر (Yummy)", "YUMMY BURGER", "100 غرام لحم، فطر، سجوق لحم، شيدار، صلصة يمي، كورنيشو، بصل", "/images/food/smash-burger.jpg", 500, null, 1, "سيجنيتشر", [], burgerAddons);
    await addProd(catBurgers, "tower-burger", "تاور برغر (Tower)", "TOWER BURGER", "دجاج بروستد، دجاج روستي، سلطة، شيدار، كورنيشو، صلصة يمي", "/images/food/zinger-burger.jpg", 500, null, 0, null, [], burgerAddons);
    await addProd(catBurgers, "chilli-lime-burger", "تشيلي لايم برغر (Chilli Lime)", "CHILLI LIME BURGER", "تندرز متبل بصلصة الفلفل الحار والليمون، سلطة، شيدار، كورنيشو، بصل، صلصة يمي", "/images/food/zinger-burger.jpg", 450, null, 0, null, [], burgerAddons);
    await addProd(catBurgers, "cheese-box", "تشيز بوكس (Cheese Box)", "CHEESE BOX", "برغر لحم، بطاطا، لحم، صلصة يمي، قطعة دجاج بروستد، مشروب", "/images/food/smash-burger.jpg", 850, null, 1, "بوكس متكامل", [], burgerAddons);
    await addProd(catBurgers, "burger-fries", "برغر فرايز (Burger Fries)", "BURGER FRIES", "برغر لحم، بطاطا، صلصة يمي، بصل كريسبي، سجوق دجاج", "/images/food/zinger-burger.jpg", 650, null, 0, null, [], burgerAddons);
    await addProd(catBurgers, "zinger-box", "زينغر بوكس (Zinger Box)", "ZINGER BOX", "برغر زينغر، بطاطا، دجاج بروستد، صلصة يمي، مشروب", "/images/food/zinger-burger.jpg", 850, null, 0, "بوكس متكامل", [], burgerAddons);

    // 4. Tacos & Signatures
    const tacosStandardVariants = (s: number, d: number) => [
      { id: "simple", label_ar: "سامبل (Simple)", label_fr: "Simple", price: s },
      { id: "double", label_ar: "دوبل (Double)", label_fr: "Double", price: d },
    ];
    await addProd(catTacos, "tacos-poulet", "طاكوس دجاج (Tacos Poulet)", "TACOS POULET", "دجاج، صلصة يمي، بطاطا", "/images/food/french-tacos.jpg", 450, null, 0, null, tacosStandardVariants(450, 550), tacosAddons);
    await addProd(catTacos, "tacos-viande", "طاكوس لحم (Tacos Viande)", "TACOS VIANDE", "لحم مفروم، صلصة يمي، بطاطا", "/images/food/french-tacos.jpg", 450, null, 0, null, tacosStandardVariants(450, 550), tacosAddons);
    await addProd(catTacos, "tacos-merguez", "طاكوس مرقاز (Tacos Merguez)", "TACOS MERGUEZ", "مرقاز، صلصة يمي، بطاطا", "/images/food/french-tacos.jpg", 450, null, 0, null, tacosStandardVariants(450, 550), tacosAddons);
    await addProd(catTacos, "tacos-tanders", "طاكوس تندرز (Tacos Tenders)", "TACOS TENDERS", "تندرز مقرمش، صلصة يمي، بطاطا", "/images/food/french-tacos.jpg", 450, null, 1, "الأكثر طلباً", tacosStandardVariants(450, 550), tacosAddons);
    await addProd(catTacos, "tacos-yummy", "طاكوس يمي (Tacos Yummy)", "TACOS YUMMY", "دجاج، بصل كريسبي، سجوق لحم، بطاطا، صلصة يمي", "/images/food/french-tacos.jpg", 500, null, 1, "خاص بالمطعم", tacosStandardVariants(500, 600), tacosAddons);
    await addProd(catTacos, "tacos-the-king", "طاكوس ذا كينغ (The King)", "TACOS THE KING", "مرقاز، سجوق لحم، كسمبار، بطاطا، صلصة يمي", "/images/food/french-tacos.jpg", 500, null, 0, null, tacosStandardVariants(500, 600), tacosAddons);
    await addProd(catTacos, "tacos-happy", "طاكوس هابي (Tacos Happy)", "TACOS HAPPY", "لحم، جبن، سجوق لحم، بطاطا، صلصة يمي", "/images/food/french-tacos.jpg", 500, null, 0, null, tacosStandardVariants(500, 600), tacosAddons);
    await addProd(catTacos, "tacos-mixed-poulet", "طاكوس ميكسد دجاج", "TACOS MIXED POULET", "لحم مفروم، دجاج، صلصة يمي، بطاطا", "/images/food/french-tacos.jpg", 450, null, 0, null, tacosStandardVariants(450, 550), tacosAddons);
    await addProd(catTacos, "tacos-mixed-merguez", "طاكوس ميكسد مرقاز", "TACOS MIXED MERGUEZ", "لحم مفروم، مرقاز، صلصة يمي، بطاطا", "/images/food/french-tacos.jpg", 500, null, 0, null, tacosStandardVariants(500, 600), tacosAddons);
    await addProd(catTacos, "signature-crisps", "سيجنيتشر كريسبي (Crisps)", "SIGNATURE CRISPS", "لحم اختياري، سجوق دجاج، بطاطا، صلصة يمي، مغطى بالجبن وبصل كريسبي", "/images/food/french-tacos.jpg", 650, null, 1, "Signature", [], tacosAddons);
    await addProd(catTacos, "signature-vegi", "سيجنيتشر فيجي (Vegi)", "SIGNATURE VEGI", "تندرز، سجوق دجاج، بطاطا، صلصة يمي، مغطى بالجبن والفلفل وطماطم", "/images/food/french-tacos.jpg", 650, null, 0, "Signature", [], tacosAddons);
    await addProd(catTacos, "signature-tom-yum-crunch", "توم يم كرانش (Tom Yum Crunch)", "TOM YUM CRUNCH", "تندرز سبيسي، سجوق لحم، بطاطا، صلصة ألجيريان، صلصة يمي، مغطى بشيدار سبيسي", "/images/food/french-tacos.jpg", 650, null, 1, "Signature حار", [], tacosAddons);

    // 5. Sandwiches & Boxes
    await addProd(catSandwiches, "twister-box", "تويستر بوكس (Twister Box)", "TWISTER BOX", "سندويتش تويستر، بطاطا، دجاج بروستد، مشروب", "/images/food/hero-feast.jpg", 850, null, 1, "بوكس", [], burgerAddons);
    await addProd(catSandwiches, "taco-box", "طاكو بوكس (Taco Box)", "TACO BOX", "طاكوس دجاج، دجاج بروستد، بطاطا، مشروب", "/images/food/french-tacos.jpg", 850, null, 1, "بوكس", [], burgerAddons);
    await addProd(catSandwiches, "twister-wrap", "تويستر راب (Twister Wrap)", "TWISTER WRAP", "دجاج مقرمش، سلطة، طماطم، جبن، صلصة يمي مع بطاطا", "/images/food/crispy-tenders.jpg", 550, null, 0, null, [], burgerAddons);
    await addProd(catSandwiches, "mexican-chicken", "مكسيكان تشيكن (Mexican Chicken)", "MEXICAN CHICKEN", "دجاج متبل مع الفلفل المشوي، صلصة يمي، بطاطا", "/images/food/crispy-tenders.jpg", 550, null, 0, null, [], burgerAddons);
    await addProd(catSandwiches, "happy-box", "هابي بوكس (Happy Box)", "HAPPY BOX", "قطع سندويتش، بطاطا، 2 تندرز، سلطة، صلصات يمي", "/images/food/hero-feast.jpg", 1350, null, 0, "بوكس", [], []);
    await addProd(catSandwiches, "happy-tenders", "هابي تندرز (Happy Tenders)", "HAPPY TENDERS", "10 قطع ستريبس، 3 بوراك، بطاطا، سلطة كوليسلو، صلصات يمي، مشروب", "/images/food/crispy-tenders.jpg", 1700, null, 0, "مشاركة", [], []);
    await addProd(catSandwiches, "menu-kids", "منيو الأطفال (Menu Kids)", "MENU KIDS", "تختار إما طاكوس أو برغر أو ستريبس مع بطاطا وهدية للأطفال", "/images/food/zinger-burger.jpg", 450, null, 1, "للأطفال", [
      { id: "kids-tacos", label_ar: "اختيار طاكوس", label_fr: "Tacos", price: 450 },
      { id: "kids-burger", label_ar: "اختيار برغر", label_fr: "Burger", price: 450 },
      { id: "kids-strips", label_ar: "اختيار ستريبس", label_fr: "Strips", price: 450 },
    ], []);

    // 6 & 7. Pizzas
    const pizzaSizes = (l: number, xl: number, xxl: number) => [
      { id: "L", label_ar: "حجم L", label_fr: "L", price: l },
      { id: "XL", label_ar: "حجم XL", label_fr: "XL", price: xl },
      { id: "XXL", label_ar: "حجم XXL", label_fr: "XXL", price: xxl },
    ];
    await addProd(catPizzaTomato, "pizza-t-marghrita", "بيتزا مارغريتا (طماطم)", "MARGHRITA (SAUCE TOMATE)", "صلصة بيتزا، جبن، زيتون", "/images/food/pizza-4saisons.jpg", 350, null, 0, null, pizzaSizes(350, 650, 900), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-viande", "بيتزا لحم مفروم (طماطم)", "VIANDE HACHÉ (SAUCE TOMATE)", "صلصة بيتزا، جبن، لحم مفروم، زيتون", "/images/food/pizza-4saisons.jpg", 550, null, 0, null, pizzaSizes(550, 1100, 1500), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-poulet", "بيتزا دجاج (طماطم)", "POULET (SAUCE TOMATE)", "صلصة بيتزا، جبن، دجاج، زيتون", "/images/food/pizza-4saisons.jpg", 550, null, 0, null, pizzaSizes(550, 1050, 1450), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-merguez", "بيتزا مرقاز (طماطم)", "MERGUEZ (SAUCE TOMATE)", "صلصة بيتزا، جبن، مرقاز، زيتون", "/images/food/pizza-4saisons.jpg", 550, null, 0, null, pizzaSizes(550, 1100, 1500), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-vegetarienne", "بيتزا نباتية (Végétarienne)", "VÉGÉTARIENNE", "صلصة بيتزا، جبن، فطر، فلفل، طماطم، زيتون", "/images/food/pizza-4saisons.jpg", 500, null, 0, null, pizzaSizes(500, 950, 1350), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-thon", "بيتزا تونة (Thon)", "THON (SAUCE TOMATE)", "صلصة بيتزا، جبن، زيتون، تونة", "/images/food/pizza-4saisons.jpg", 600, null, 0, null, pizzaSizes(600, 1200, 1600), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-3fromage", "بيتزا 3 أجبان (طماطم)", "3 FROMAGE", "صلصة بيتزا، 3 أجبان، زيتون", "/images/food/pizza-4saisons.jpg", 650, null, 0, null, pizzaSizes(650, 1200, 1600), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-poulet-fumee", "بيتزا دجاج مدخن (طماطم)", "POULET FUMÉE (TOMATE)", "صلصة بيتزا، دجاج مدخن، جبن، زيتون", "/images/food/pizza-4saisons.jpg", 650, null, 0, null, pizzaSizes(650, 1200, 1600), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-zinger", "بيتزا زينغر (طماطم)", "ZINGER PIZZA (TOMATE)", "صلصة بيتزا، جبن، زيتون، دجاج مقرمش", "/images/food/pizza-4saisons.jpg", 600, null, 1, "مقرمشة", pizzaSizes(600, 1150, 1600), pizzaAddons);
    await addProd(catPizzaTomato, "pizza-t-regina", "بيتزا ريجينا (طماطم)", "REGINA (TOMATE)", "صلصة بيتزا، جبن، فطر، لحم، موزريلا، زيتون", "/images/food/pizza-4saisons.jpg", 750, null, 0, null, pizzaSizes(750, 1400, 1750), pizzaAddons);

    await addProd(catPizzaCream, "pizza-c-marghrita", "بيتزا مارغريتا (كرام فراش)", "MARGHRITA (CRÈME FRAÎCHE)", "كرام فراش، جبن، صلصة جبن، زيتون", "/images/food/pizza-4saisons.jpg", 400, null, 0, null, pizzaSizes(400, 750, 950), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-viande", "بيتزا لحم مفروم (كرام فراش)", "VIANDE HACHÉ (CRÈME)", "كرام فراش، جبن، صلصة جبن، زيتون، لحم مفروم", "/images/food/pizza-4saisons.jpg", 600, null, 0, null, pizzaSizes(600, 1150, 1600), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-poulet", "بيتزا دجاج (كرام فراش)", "POULET (CRÈME)", "كرام فراش، جبن، صلصة جبن، زيتون، دجاج", "/images/food/pizza-4saisons.jpg", 600, null, 0, null, pizzaSizes(600, 1150, 1600), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-merguez", "بيتزا مرقاز (كرام فراش)", "MERGUEZ (CRÈME)", "كرام فراش، جبن، صلصة جبن، زيتون، مرقاز", "/images/food/pizza-4saisons.jpg", 600, null, 0, null, pizzaSizes(600, 1150, 1600), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-4fromage", "بيتزا 4 أجبان (كرام فراش)", "4 FROMAGE (CRÈME)", "كرام فراش، 4 أجبان، صلصة جبن، زيتون", "/images/food/pizza-4saisons.jpg", 700, null, 1, "عشاق الجبن", pizzaSizes(700, 1350, 1800), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-poulet-fumee", "بيتزا دجاج مدخن (كرام فراش)", "POULET FUMÉE (CRÈME)", "كرام فراش، صلصة جبن، جبن، دجاج مدخن، زيتون", "/images/food/pizza-4saisons.jpg", 700, null, 0, null, pizzaSizes(700, 1350, 1700), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-zinger", "بيتزا زينغر (كرام فراش)", "ZINGER PIZZA (CRÈME)", "كرام فراش، جبن، زيتون، صلصة جبن، دجاج مقرمش", "/images/food/pizza-4saisons.jpg", 650, null, 0, null, pizzaSizes(650, 1250, 1700), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-panache-1", "بيتزا باناشي 1", "PANACHÉ 1", "نصف دجاج بوازي، صلصة جبن، نصف لحم مفروم", "/images/food/pizza-4saisons.jpg", 600, null, 0, null, pizzaSizes(600, 1150, 1650), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-panache-2", "بيتزا باناشي 2", "PANACHÉ 2", "نصف دجاج بوازي ونصف 3 أجبان", "/images/food/pizza-4saisons.jpg", 600, null, 0, null, pizzaSizes(600, 1150, 1650), pizzaAddons);
    await addProd(catPizzaCream, "pizza-c-regina", "بيتزا ريجينا (كرام فراش)", "REGINA (CRÈME)", "كرام فراش، جبن، فطر، صلصة جبن، لحم، موزريلا، زيتون", "/images/food/pizza-4saisons.jpg", 800, null, 0, null, pizzaSizes(800, 1500, 1850), pizzaAddons);
    await addProd(catPizzaCream, "pizza-yummy", "بيتزا يمي الخاصة (Pizza Yummy)", "PIZZA YUMMY", "صلصة بيتزا، جبن، لحم، سجوق لحم، موزريلا", "/images/food/pizza-4saisons.jpg", 850, null, 1, "سيجنيتشر", pizzaSizes(850, 1550, 1950), pizzaAddons);
    await addProd(catPizzaCream, "pizza-4-saison-1", "بيتزا 4 فصول (1)", "4 SAISON (1)", "ربع دجاج بوازي، ربع لحم مفروم، صلصة جبن، ربع تونة، ربع 3 أجبان", "/images/food/pizza-4saisons.jpg", 1200, null, 0, "Pizza Maison", [
      { id: "XL", label_ar: "حجم XL", label_fr: "XL", price: 1200 },
      { id: "XXL", label_ar: "حجم XXL", label_fr: "XXL", price: 1700 },
    ], pizzaAddons);
    await addProd(catPizzaCream, "pizza-4-saison-2", "بيتزا 4 فصول (2)", "4 SAISON (2)", "ربع دجاج بوازي، ربع لحم مفروم، ربع تونة، ربع دجاج مدخن، صلصة جبن", "/images/food/pizza-4saisons.jpg", 1200, null, 0, "Pizza Maison", [
      { id: "XL", label_ar: "حجم XL", label_fr: "XL", price: 1200 },
      { id: "XXL", label_ar: "حجم XXL", label_fr: "XXL", price: 1700 },
    ], pizzaAddons);
    await addProd(catPizzaCream, "pizza-3-saison-thon", "بيتزا 3 فصول تونة", "3 SAISON THON", "نصف دجاج بوازي، ربع لحم مفروم، ربع تونة، صلصة جبن", "/images/food/pizza-4saisons.jpg", 1200, null, 0, "Pizza Maison", [
      { id: "XL", label_ar: "حجم XL", label_fr: "XL", price: 1200 },
      { id: "XXL", label_ar: "حجم XXL", label_fr: "XXL", price: 1700 },
    ], pizzaAddons);
    await addProd(catPizzaCream, "pizza-3-saison-merguez", "بيتزا 3 فصول مرقاز", "3 SAISON MERGUEZ", "نصف دجاج بوازي، ربع لحم مفروم، ربع مرقاز، صلصة جبن", "/images/food/pizza-4saisons.jpg", 1200, null, 0, "Pizza Maison", [
      { id: "XL", label_ar: "حجم XL", label_fr: "XL", price: 1200 },
      { id: "XXL", label_ar: "حجم XXL", label_fr: "XXL", price: 1700 },
    ], pizzaAddons);

    // 8. Snacks
    const snackSupps = burgerAddons.slice(1);
    await addProd(catSnacks, "cheese-fries", "تشيز فرايز (Cheese Fries)", "CHEESE FRIES", "بطاطا مقلية، صلصة جبن", "/images/food/crispy-fries.jpg", 250, null, 0, null, [], snackSupps);
    await addProd(catSnacks, "chililime-fries", "تشيلي لايم فرايز", "CHILILIME FRIES", "تندرز متبل بصلصة الفلفل الحار والليمون، بطاطا، صلصة جبن، صلصة يمي", "/images/food/crispy-fries.jpg", 550, null, 0, null, [], snackSupps);
    await addProd(catSnacks, "chicken-popcorn", "تشيكن بوبكورن", "CHICKEN POPCORN", "بوبكورن دجاج مقرمش، بطاطا، صلصات يمي", "/images/food/crispy-tenders.jpg", 550, null, 1, "مقرمش", [], snackSupps);
    await addProd(catSnacks, "jalapeno-fries", "هالابينو فرايز", "JALAPENO FRIES", "لحم، فلفل سبيسي، بطاطا، صلصات يمي", "/images/food/crispy-fries.jpg", 550, null, 0, "حار", [], snackSupps);
    await addProd(catSnacks, "chicken-fries", "تشيكن فرايز", "CHICKEN FRIES", "دجاج بروستد، بطاطا، صلصات يمي", "/images/food/crispy-fries.jpg", 550, null, 0, null, [], snackSupps);
    await addProd(catSnacks, "chicken-rizo", "تشيكن ريزو (Chicken Rizo)", "CHICKEN RIZO", "أرز بسمتي، دجاج بروستد، صلصة يمي", "/images/food/broasted-chicken.jpg", 550, null, 1, "أرز يمي", [], snackSupps);
    await addProd(catSnacks, "sauce-fries", "صوص فرايز (جديد)", "NEW SAUCE FRIES", "بطاطا مقلية مع 2 صلصة يمي", "/images/food/crispy-fries.jpg", 250, null, 0, "جديد", [], snackSupps);
    await addProd(catSnacks, "sauce-fries-extra-cheese", "صوص فرايز إكسترا تشيز (جديد)", "NEW SAUCE FRIES EXTRA CHEESE", "بطاطا مقلية، جبن شيدار، صلصات يمي", "/images/food/crispy-fries.jpg", 450, null, 0, "جديد", [], snackSupps);
    await addProd(catSnacks, "chicken-salad", "سلطة الدجاج (Chicken Salad)", "CHICKEN SALAD", "دجاج بروستد، سلطة مشكلة طازجة", "/images/food/grilled-chicken.jpg", 500, null, 0, null, [], []);
    await addProd(catSnacks, "chicken-poutine", "تشيكن بوتين (Chicken Poutine)", "CHICKEN POUTINE", "بطاطا مقلية، دجاج متبل، صلصة جبن، صلصات يمي", "/images/food/crispy-fries.jpg", 550, null, 0, null, [], snackSupps);
    await addProd(catSnacks, "peri-peri-rice", "أرز بيري بيري (Peri Peri Rice)", "PERI PERI RICE", "أرز بسمتي متبل، 2 قطع دجاج مشوي، بصل كريسبي", "/images/food/grilled-chicken.jpg", 600, null, 0, null, [], snackSupps);
    await addProd(catSnacks, "seasoned-rice", "أرز بسمتي متبل (Rice)", "RICE", "أرز بسمتي متبل بخلطة يمي", "/images/food/grilled-chicken.jpg", 300, null, 0, null, [], []);

    // 9. Mr. Café
    await addProd(catCafe, "hot-chocolate-marshmallow", "هوت شوكليت مارشميلو", "Hot Chocolate Marshmallow", "مشروب شوكولاتة ساخنة كريمي مع قطع المارشميلو — إصدار Mr. Café الشتوي", "/images/logo.png", 350, null, 1, "Mr. Café", [], []);

    // 7. Promotions
    await client.query(
      `INSERT INTO promotions (title_ar, subtitle_ar, badge_text, promo_type, discount_value, bundle_price, target_category_id, target_product_ids_json, image_url, is_active, show_on_home, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,1,1,$10)`,
      [
        "عروض #جمعة_يمي الأسبوعية",
        "كل يوم جمعة ابتداءً من 16:00: عروض نارية داخل الصالة وفي التوصيل + بوكس أطفال مجاني داخل الصالة!",
        "#جمعة_يمي",
        "bundle",
        0,
        1600,
        catBroasted,
        JSON.stringify([]),
        "/images/food/broasted-chicken.jpg",
        1,
      ]
    );
    await client.query(
      `INSERT INTO promotions (title_ar, subtitle_ar, badge_text, promo_type, discount_value, bundle_price, target_category_id, target_product_ids_json, image_url, is_active, show_on_home, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,1,1,$10)`,
      [
        "تخفيض الطلبة الدائم (-15%)",
        "خصم 15% مخصص للطلبة على جميع الوجبات عند الطلب بكود STUDENT15",
        "-15% للطلبة",
        "percentage",
        15,
        null,
        null,
        JSON.stringify([]),
        "/images/food/french-tacos.jpg",
        2,
      ]
    );

    // 8. Coupons
    await client.query(
      `INSERT INTO coupons (code, description_ar, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,1)`,
      ["YUMMY10", "خصم 10% على طلبك من Mr. Yummy (الحد الأدنى 1000 دج)", "percentage", 10, 1000, 500, 500]
    );
    await client.query(
      `INSERT INTO coupons (code, description_ar, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,1)`,
      ["STUDENT15", "خصم 15% خاص بالطلبة (الحد الأدنى 700 دج)", "percentage", 15, 700, 600, 1000]
    );
    await client.query(
      `INSERT INTO coupons (code, description_ar, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,1)`,
      ["YUMMYFREE", "توصيل مجاني للطلبات فوق 2500 دج", "free_delivery", 0, 2500, null, 300]
    );
    await client.query(
      `INSERT INTO coupons (code, description_ar, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,1)`,
      ["FRIYUMMY", "خصم 300 دج على الطلبات العائلية فوق 2000 دج", "fixed", 300, 2000, null, 200]
    );

    // 9. Sample initial order
    await client.query(
      `INSERT INTO orders (
        tracking_code, branch_id, order_type, delivery_zone_id, delivery_zone_name,
        customer_name, customer_phone, customer_address, notes,
        items_json, subtotal, discount_amount, delivery_fee, total, coupon_code, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        "YUM-1001",
        1,
        "delivery",
        1,
        "طريق بسكرة / عمارات بوزغاية / فيستيفال سيتي",
        "أمين بن سالم",
        "0661000000",
        "عمارات بوزغاية بلوك B",
        "صلصة يمي إضافية من فضلكم",
        JSON.stringify([
          {
            productId: 1,
            name_ar: "وجبة تندرز (Tenders Meal)",
            name_fr: "TENDERS MEAL",
            image_url: "/images/food/crispy-tenders.jpg",
            variantId: null,
            variantLabel: null,
            unitBasePrice: 800,
            addons: [],
            quantity: 2,
            lineTotal: 1600,
          },
        ]),
        1600,
        160,
        150,
        1590,
        "YUMMY10",
        "preparing",
      ]
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
