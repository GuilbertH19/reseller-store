-- 809 — demo sneaker inventory
-- Run once in Supabase SQL Editor. Re-running this script updates the same four demo rows.
-- IMPORTANT: These are TEST LISTINGS, not real stock and not available for purchase.
-- Prices/costs below are demonstration values. Confirm actual sourcing, condition and inventory before selling.
-- Sizes use US men's sizing. Stock is a total count (one demo unit for each listed size).

insert into public.products (
  id, name, brand, category, type, color, sizes, price, cost, stock,
  image_url, description, size_chart, featured, available
) values
(
  '80900000-0000-4000-8000-000000000001',
  'Air Force 1 ''07 — White/Black',
  'Nike',
  'Sneakers / Shoes',
  'Low-top lifestyle sneaker',
  'White / Black',
  array['US M 7','US M 8','US M 9','US M 10','US M 11','US M 12'],
  115.00,
  62.00,
  6,
  'https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cu_9ddf04c7-2a9a-4d76-add1-d15af8f0263d%2Cc_scale%2Cfl_relative%2Cw_1.0%2Ch_1.0%2Cfl_layer_apply/8861a585-43b0-491a-9229-14f9d1ebfb35/AIR%2BFORCE%2B1%2B%2707.png',
  'DEMO PRODUCT — TEST LISTING ONLY. Not real inventory and not available for purchase. Model: Nike Air Force 1 ''07. Style code: FJ4146-129. Colorway: White/Black. Construction: leather upper with perforations at the toe, Nike Air cushioning, foam midsole, rubber outsole and padded low-cut collar. Demo size selection: US men''s 7, 8, 9, 10, 11 and 12; one test unit per listed size (6 total). The displayed price and internal cost are placeholders for testing, not a live offer or supplier quote. Product reference: https://www.nike.com/t/air-force-1-07-mens-shoes-XVPIszaq/FJ4146-129',
  '[]'::jsonb,
  true,
  true
),
(
  '80900000-0000-4000-8000-000000000002',
  'Samba OG — Cloud White / Core Black / Gum',
  'adidas',
  'Sneakers / Shoes',
  'Low-profile terrace sneaker',
  'Cloud White / Core Black / Gum',
  array['US M 7','US M 8','US M 9','US M 10','US M 11','US M 12'],
  100.00,
  55.00,
  6,
  'https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/3bbecbdf584e40398446a8bf0117cf62_9366/Samba_OG_Shoes_White_B75806_01_00_standard.jpg',
  'DEMO PRODUCT — TEST LISTING ONLY. Not real inventory and not available for purchase. Model: adidas Samba OG. Article/color reference: B75806, Cloud White / Core Black / Gum. Construction: soft leather upper, suede overlays and a gum rubber outsole; classic low-profile terrace silhouette with lace closure. Fit note from adidas: generally true to size. Demo size selection: US men''s 7, 8, 9, 10, 11 and 12; one test unit per listed size (6 total). The displayed price and internal cost are placeholders for testing, not a live offer or supplier quote. Product reference: https://www.adidas.com/us/samba-og-shoes/B75806.html',
  '[]'::jsonb,
  true,
  true
),
(
  '80900000-0000-4000-8000-000000000003',
  '9060 — Rain Cloud / Castlerock / White',
  'New Balance',
  'Sneakers / Shoes',
  'Lifestyle runner',
  'Rain Cloud / Castlerock / White',
  array['US M 7','US M 8','US M 9','US M 10','US M 11','US M 12'],
  159.99,
  94.00,
  6,
  'https://nb.scene7.com/is/image/NB/u9060gry_nb_02_i?%24pdpflexf2%24=&hei=440&wid=440',
  'DEMO PRODUCT — TEST LISTING ONLY. Not real inventory and not available for purchase. Model: New Balance 9060. Style reference: U9060GRY. Colorway: Rain Cloud with Castlerock and White. Construction: mesh upper with pigskin suede overlays, dual-density midsole with ABZORB and SBS cushioning, translucent CR heel device and diamond-pattern outsole. Standard width reference: D. Demo size selection: US men''s 7, 8, 9, 10, 11 and 12; one test unit per listed size (6 total). The displayed price and internal cost are placeholders for testing, not a live offer or supplier quote. Product reference: https://www.newbalance.com/pd/9060/U9060GRY-D-045.html',
  '[]'::jsonb,
  true,
  true
),
(
  '80900000-0000-4000-8000-000000000004',
  'Dunk Low Retro — Varsity Maize / Midnight Navy',
  'Nike',
  'Sneakers / Shoes',
  'Low-top basketball-inspired sneaker',
  'Varsity Maize / Midnight Navy / White',
  array['US M 7','US M 8','US M 9','US M 10','US M 11','US M 12'],
  115.00,
  63.00,
  6,
  'https://static.nike.com/a/images/t_PDP_1728_v1/f_auto%2Cq_auto%3Aeco%2Cu_9ddf04c7-2a9a-4d76-add1-d15af8f0263d%2Cc_scale%2Cfl_relative%2Cw_1.0%2Ch_1.0%2Cfl_layer_apply/48ca361b-7c73-4e41-a83d-e53c10d103bc/NIKE%2BDUNK%2BLOW%2BRETRO.png',
  'DEMO PRODUCT — TEST LISTING ONLY. Not real inventory and not available for purchase. Model: Nike Dunk Low Retro. Style code: JF8004-741. Colorway: Varsity Maize / Midnight Navy / White. Construction details: padded collar, foam midsole and rubber outsole with classic pivot-circle traction. Demo size selection: US men''s 7, 8, 9, 10, 11 and 12; one test unit per listed size (6 total). The displayed price and internal cost are placeholders for testing, not a live offer or supplier quote. Product reference: https://www.nike.com/t/dunk-low-retro-mens-shoes-RrfSUR27',
  '[]'::jsonb,
  true,
  true
)
on conflict (id) do update set
  name = excluded.name,
  brand = excluded.brand,
  category = excluded.category,
  type = excluded.type,
  color = excluded.color,
  sizes = excluded.sizes,
  price = excluded.price,
  cost = excluded.cost,
  stock = excluded.stock,
  image_url = excluded.image_url,
  description = excluded.description,
  size_chart = excluded.size_chart,
  featured = excluded.featured,
  available = excluded.available;

-- Verify the four demo listings:
select name, brand, color, price, sizes, stock, available
from public.products
where id in (
  '80900000-0000-4000-8000-000000000001',
  '80900000-0000-4000-8000-000000000002',
  '80900000-0000-4000-8000-000000000003',
  '80900000-0000-4000-8000-000000000004'
)
order by brand, name;
