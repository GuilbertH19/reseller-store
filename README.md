# STUDIO / SUPPLY — Reseller Store

A responsive, monochrome storefront starter for a multi-department reseller shop.

## Current experience
- Departments: Streetwear, Luxury, Sneakers / Shoes, and Vintage (Coming Soon).
- Independent department navigation and filter UI.
- Shopping bag with quantity controls and local browser persistence.
- Size Finder that compares a customer's measurements against a product-specific chart when one is supplied. It does not invent a size when a chart is missing.
- Checkout preview only. No payment processing, order submission, or storage of shipping details.
- Responsive layout, reduced-motion support, and subtle reveal animations.
- Product inventory starts empty intentionally. No fake listings are shown.

## Add inventory
Edit the `PRODUCTS` array near the bottom of `index.html`. Each product can use this shape:

```js
{
  id: "unique-product-id",
  name: "Product name",
  brand: "Brand",
  category: "Streetwear", // Streetwear | Luxury | Sneakers / Shoes
  type: "Hoodies",
  color: "Black",
  sizes: ["S", "M", "L"],
  defaultSize: "M",
  price: 85,
  image: "https://your-image-url",
  sizeChart: [
    { size: "S", chest: 96, waist: 0, hips: 0, length: 68 },
    { size: "M", chest: 102, waist: 0, hips: 0, length: 71 }
  ]
}
```

For size charts, enter real garment measurements in centimeters. The Size Finder compares the customer's chest measurement for tops or waist measurement for pants. Height and weight are context only and are not used to claim an exact size.

## Publish with GitHub Pages
1. Open the repository Settings.
2. Select **Pages** in the left navigation.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose branch **main** and folder **/(root)**, then Save.
5. Wait for the Pages deployment to finish. The public URL will be shown in Settings → Pages.

This is a static site and does not require a build step. For custom domains or payment processing, configure those separately. Do not collect real customer payments until a secure payment provider and server-side order workflow have been integrated.

## Important
The current brand name, contact address, imagery and product inventory are placeholders. Replace them with approved brand assets and real business contact details before promoting the store.
