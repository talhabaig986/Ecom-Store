# ECOM Store

Dual-portal e-commerce web application built for coursework / assignment demonstration.

## Structure
- `index.html` — Landing portal selector (Customer Storefront & Admin Console)
- `User App/` — Storefront, product catalog, product details, shopping cart (`AddToCard.html`), checkout, order history, and account pages
- `Admin Dashboard/` — Protected Admin Login (`login.html`), dashboard overview, products, categories, customers, orders, and store settings
- `favicons/` — Page-specific store & admin icons

## Features
- Customer storefront with category filtering, cart management, checkout flow, and order history
- Animated vector PNG loader (outer ring spinner + soft pulse) on main storefront pages
- Slim responsive footer and right-edge safe dropdown navigation menu
- Smooth GPU-friendly transitions and staggered card/KPI animations
- Protected Admin Dashboard (`guard.js`) with logout (`signOut`), show/hide password eye icon, and clean vector admin avatar

## Admin Login
- **Email:** `admin@ecomstore.com`
- **Password:** `Admin@12345`

## Notes
- For placing orders during demo, sign in with a customer account first (if Firestore rules require authentication).
- Serve via a local HTTP server (e.g., VS Code Live Server) or GitHub Pages because ES modules are used.
