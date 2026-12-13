# 809

A monochrome, editorial-style reseller storefront for Streetwear, Luxury, Sneakers / Shoes, and a Vintage department marked Coming Soon.

## What's in the repository

- `index.html` + `style.css`: responsive storefront and visual design.
- `storefront.js`: category navigation, search, filters, product details, wishlist, recently viewed, shopping bag, Size Finder, newsletter, customer sign-in and order status display.
- `admin.html` + `admin.js`: product inventory and drop-management dashboard.
- `config.js`: public Supabase project URL and anon key configuration (currently blank).
- `supabase-schema.sql`: starter database schema, Row Level Security policies and product image bucket.
- `.nojekyll`: GitHub Pages configuration.

## 809 welcome email and 10% ticket

The signup form asks for a customer's name, email and password. After the email address is verified and the customer signs in, the storefront calls the \`send-welcome-email\` Supabase Edge Function. The function verifies the signed-in user server-side, issues one unique 10% code per account, and emails a branded 809 HTML welcome message through Resend. It stores the send status and uses an idempotency key so repeated sign-ins do not send a second welcome coupon.

The email is deliberately clean and branded: 809 wordmark, personal greeting, a large gold-ticket block with **10% OFF**, the customer's code, a link to the shop, and the real business postal address in the footer. The offer is intended for any purchase from 809, once per customer. Checkout is still disabled, so the code cannot be redeemed until secure checkout is implemented.

### Activate email delivery

1. Create a Supabase project and run \`supabase-schema.sql\` in SQL Editor.
2. Create a Resend account and verify a domain that you own.
3. Create a Resend API key.
4. Set Supabase Edge Function secrets: \`RESEND_API_KEY\`, \`EMAIL_FROM\` (for example \`809 <welcome@your-verified-domain.com>\`), \`STOREFRONT_URL\`, and \`BUSINESS_POSTAL_ADDRESS\` (your real business mailing address).
5. Link the local Supabase project and deploy with \`supabase functions deploy send-welcome-email\`.
6. Put only the Supabase Project URL and public anon/publishable key in \`config.js\`. Never put a service-role/secret key or Resend API key in any public website file.

Supabase supplies its service-side credentials to Edge Functions. The function requires a verified email and a valid signed-in user token before it can send. The sender address must belong to a domain verified with Resend. See the Resend and Supabase documentation links in the project notes before deployment.

## Current limitations — read before launch

This repository is a static GitHub Pages site. Until Supabase is configured, the storefront intentionally has no real inventory and local product entries are only stored in the current browser. They will not appear to other visitors or devices.

Checkout is deliberately disabled. No payments are collected and no orders are submitted. Do not advertise the store as accepting orders until a secure server-side checkout and payment verification workflow is implemented.

Customer accounts, shared inventory, synced wishlists, newsletter signups, back-in-stock requests, published drops and order tracking require a configured Supabase project.

## Configure Supabase

1. Create a Supabase project.
2. Open SQL Editor and run all of `supabase-schema.sql`.
3. Create your account using the storefront Account window.
4. In the Supabase SQL Editor, promote your own account to admin by running:
   `update public.profiles set role = 'admin' where email = 'YOUR_ACCOUNT_EMAIL';`
5. In Supabase project settings, copy the Project URL and anon/public key.
6. Put those two public values into `config.js` as `supabaseUrl` and `supabaseAnonKey`.
7. Never put the `service_role` key or payment secrets in any website file.
8. Open `admin.html`, sign in, and manage inventory. Upload product images to the public `product-images` bucket or use approved image URLs.

The admin dashboard checks the `profiles.role = 'admin'` value before showing remote inventory controls. Keep the Supabase project owner's account secure.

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
