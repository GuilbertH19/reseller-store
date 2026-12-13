# 809

A monochrome, editorial-style reseller storefront for Streetwear, Luxury, Sneakers / Shoes, and a Vintage department marked Coming Soon.

## What's in the repository

- `index.html` + `style.css`: responsive storefront and visual design.
- `storefront.js`: category navigation, search, filters, product details, wishlist, recently viewed, shopping bag, Size Finder, newsletter, customer sign-in and order status display.
- `admin.html` + `admin.js`: product inventory and drop-management dashboard.
- `config.js`: public Supabase project URL and publishable key configuration. Keep all secret keys server-side.
- `supabase-schema.sql`: starter database schema, Row Level Security policies and product image bucket.
- `.nojekyll`: GitHub Pages configuration.

## 809 welcome email and 10% ticket

The storefront account form collects a name, email and password. After the email address is verified and the customer signs in, the storefront calls the authenticated \`send-welcome-email\` Supabase Edge Function. The function verifies the signed-in account server-side, issues one unique 10% coupon per account and sends a branded 809 HTML welcome email through Resend. It stores the delivery timestamp and uses a Resend idempotency key so repeat sign-ins do not send another welcome coupon.

The email is deliberately organized: 809 wordmark and subject line, personal greeting, a gold ticket with large **10% OFF**, the personal code, a shop link and the real business postal-address footer. The coupon is intended for any 809 purchase, with one use per customer. Since checkout is not active yet, the code is issued but cannot be redeemed until secure checkout is added.

### Activate account registration and email sending

1. Create a Supabase project and run \`supabase-schema.sql\` in its SQL Editor.
2. In \`config.js\`, fill in the Supabase Project URL and the public anon/publishable key only.
3. Create a Resend account and verify a sending domain you own.
4. Create a Resend API key.
5. From the repository root, link the project: \`supabase link --project-ref YOUR_PROJECT_REF\`.
6. Set Edge Function secrets in the linked project:
   \`supabase secrets set RESEND_API_KEY=YOUR_RESEND_KEY EMAIL_FROM="809 <welcome@your-verified-domain.com>" STOREFRONT_URL="https://guilberth19.github.io/reseller-store/" BUSINESS_POSTAL_ADDRESS="YOUR_REAL_BUSINESS_POSTAL_ADDRESS"\`
7. Deploy the function: \`supabase functions deploy send-welcome-email\`.
8. Test with a new account, verify its email address, then sign in. The welcome coupon email is sent after verification.

Supabase provides server-side credentials to Edge Functions. The function reads the service key only on the server. Never put a service-role/secret key, Resend API key or other private secret in \`config.js\`, HTML, JavaScript or GitHub Pages. The \`EMAIL_FROM\` address must use the domain verified in Resend. The real postal address must be supplied before sending; it is deliberately not invented or hard-coded.

## Current limitations — read before launch

This repository is a static GitHub Pages site. Until Supabase is configured, the storefront intentionally has no real inventory and local product entries are only stored in the current browser. They will not appear to other visitors or devices.

Checkout is deliberately disabled. No payments are collected and no orders are submitted. Do not advertise the store as accepting orders until a secure server-side checkout and payment verification workflow is implemented.

Customer accounts, shared inventory, synced wishlists, newsletter signups, back-in-stock requests, published drops and order tracking require a configured Supabase project.

## Configure Supabase

1. Create a Supabase project.
2. Open SQL Editor and run all of `supabase-schema.sql` (this includes explicit Data API grants and RLS policies).
3. For an already-created project, run `supabase-api-grants.sql` once to grant the storefront its required Data API access. Run `supabase-add-customer-phone.sql` once to store the phone number collected during registration.
3. Create your account using the storefront Account window.
5. In the Supabase SQL Editor, promote your own account to admin by running:
   `update public.profiles set role = 'admin' where email = 'YOUR_ACCOUNT_EMAIL';`
6. The public Project URL and publishable key are already configured in `config.js`. Never put secret or service-role keys in this file.
7. Open `admin.html`, sign in, and manage inventory. Upload product images to the public `product-images` bucket or use approved image URLs.

The admin dashboard checks the `profiles.role = 'admin'` value before showing remote inventory controls. Keep the Supabase project owner's account secure.

## Demo sneakers

For a test collection, open `demo-sneakers-seed.sql` in GitHub, copy the full file into Supabase → SQL Editor → New Query, then run it. It inserts four clearly labeled demo shoe listings with images, details, US men's sizes 7–12 and six demo units per product. The script uses fixed IDs and `ON CONFLICT` so re-running it updates those same four sample rows rather than duplicating them.

These are not real inventory. Replace the demo prices, costs, sizes and stock with verified information before making any product available for sale.

## Add inventory

Use the admin page at `/admin.html`. Product records include name, brand, department, type, color, sizes, price, optional cost, stock, image URL, description and size chart.

Example size chart JSON (centimeters; values must come from the actual item's measurements):

```json
[
  {"size":"S","chest_min":90,"chest_max":96,"waist_min":0,"waist_max":0,"hips_min":0,"hips_max":0},
  {"size":"M","chest_min":97,"chest_max":103,"waist_min":0,"waist_max":0,"hips_min":0,"hips_max":0}
]
```

The Size Finder will not invent a size recommendation when a product-specific chart is missing.

## GitHub Pages

The site uses root-relative files and no build step. In repository Settings → Pages, select Deploy from a branch, branch `main`, folder `/(root)`. The public site is:

`https://guilberth19.github.io/reseller-store/`

Admin dashboard:

`https://guilberth19.github.io/reseller-store/admin.html`

## Before real selling

Add accurate business contact details, return/shipping policies, real inventory photographs and verified product descriptions. Configure a secure payment provider and server-side order workflow before accepting payments. Test the site on mobile and desktop.
