# Multi-Vendor E-Commerce Platform

A full-stack marketplace where independent sellers open their own storefronts and shoppers buy across all of them in a single cart and a single checkout. The platform serves three audiences — shoppers, sellers, and admins — from one coherent design system across desktop and mobile, in both light and dark themes.

![Marketplace home page](docs/screenshots/01-home.png)

## Screenshots

### Shopping

The catalog spans every seller on the platform. A product page surfaces the same item sold cheaper elsewhere on the marketplace, and the cart holds items from any number of stores behind one checkout.

| Catalog | Product page |
| --- | --- |
| [![Product catalog with filters](docs/screenshots/05-products.png)](docs/screenshots/05-products.png) | [![Product page showing a cheaper listing from another store](docs/screenshots/06-product-detail.png)](docs/screenshots/06-product-detail.png) |
| Category filters and sorting over every seller's products | "Same item, cheaper" compares listings across sellers |

[![Cart holding three items from three different sellers](docs/screenshots/07-cart.png)](docs/screenshots/07-cart.png)

*One cart, three sellers, one checkout — shipping and tax are calculated over the whole basket.*

<details>
<summary>More shopper screens</summary>

**Store directory**

[![Store directory](docs/screenshots/02-stores.png)](docs/screenshots/02-stores.png)

**Seller storefronts** — every store renders from its own saved customization, so no two look alike.

| Modern template | Classic template |
| --- | --- |
| [![VoltEdge Tech storefront](docs/screenshots/03-storefront.png)](docs/screenshots/03-storefront.png) | [![Daily Grocer storefront](docs/screenshots/04-storefront-classic.png)](docs/screenshots/04-storefront-classic.png) |

</details>

### Selling

Sellers manage several stores from one dashboard and design each storefront visually — no templates to fork, no code to write.

[![Storefront editor with the theme inspector open](docs/screenshots/13-storefront-editor.png)](docs/screenshots/13-storefront-editor.png)

*The storefront editor: sections on the left, live canvas in the middle, and property controls on the right. Premium-only properties are marked inline.*

| Catalog management | Per-store analytics |
| --- | --- |
| [![Seller product management](docs/screenshots/10-seller-products.png)](docs/screenshots/10-seller-products.png) | [![Per-store revenue breakdown](docs/screenshots/12-seller-analytics.png)](docs/screenshots/12-seller-analytics.png) |
| Products with status, verification state, and tags | Orders and revenue split across the seller's stores |

<details>
<summary>More seller screens</summary>

**Orders**

[![Seller order management](docs/screenshots/11-seller-orders.png)](docs/screenshots/11-seller-orders.png)

</details>

### Administration

Admins moderate the catalog and oversee every store, user, and order on the platform.

| Platform analytics | Product verification |
| --- | --- |
| [![Platform-wide analytics](docs/screenshots/15-admin-analytics.png)](docs/screenshots/15-admin-analytics.png) | [![Product verification queue](docs/screenshots/16-admin-verification.png)](docs/screenshots/16-admin-verification.png) |
| Revenue, order status, and most-bought products | Review queue for products awaiting approval |

<details>
<summary>More admin screens</summary>

| Store oversight | User management |
| --- | --- |
| [![Store oversight](docs/screenshots/17-admin-stores.png)](docs/screenshots/17-admin-stores.png) | [![User management](docs/screenshots/18-admin-users.png)](docs/screenshots/18-admin-users.png) |

**Full catalog moderation**

[![Admin catalog view](docs/screenshots/14-admin-products.png)](docs/screenshots/14-admin-products.png)

</details>

### Themes and responsive layout

Every surface ships in light and dark, and the shopper-facing pages are built mobile-first.

| Light | Dark |
| --- | --- |
| [![Home page in light theme](docs/screenshots/01-home.png)](docs/screenshots/01-home.png) | [![Home page in dark theme](docs/screenshots/08-home-dark.png)](docs/screenshots/08-home-dark.png) |
| [![Catalog in light theme](docs/screenshots/05-products.png)](docs/screenshots/05-products.png) | [![Catalog in dark theme](docs/screenshots/09-products-dark.png)](docs/screenshots/09-products-dark.png) |

<details>
<summary>Mobile screens</summary>

<p>
  <img src="docs/screenshots/19-mobile-home.png" alt="Home page on mobile" width="30%">
  <img src="docs/screenshots/20-mobile-storefront.png" alt="Storefront on mobile" width="30%">
  <img src="docs/screenshots/21-mobile-product.png" alt="Product page on mobile" width="30%">
</p>

</details>

## Features

### Shoppers
- Browse stores and products, search, and filter by category
- Single unified cart and checkout across multiple vendors
- Secure payments via Stripe
- AI-assisted product suggestions and in-app chat assistant
- Account management, password reset, and order history

### Sellers (Vendors)
- Seller application and onboarding flow
- Dashboard for managing products, images, tags, and orders
- Customizable storefront built with a drag-and-drop page builder (craft.js) and template themes
- Store analytics

### Admins
- Review and moderate seller applications
- Oversee vendors and monitor store status
- Operational dashboards over platform-wide data

## Tech Stack

**Backend**
- [NestJS](https://nestjs.com/) (TypeScript)
- [Prisma ORM](https://www.prisma.io/) with MariaDB
- [better-auth](https://www.better-auth.com/) for authentication
- [Stripe](https://stripe.com/) for payments
- Swagger API docs, Helmet, rate limiting (throttler)
- Nodemailer for transactional email

**Frontend**
- [React 19](https://react.dev/) + [Vite](https://vitejs.dev/) (TypeScript)
- [TanStack Query](https://tanstack.com/query) for server state
- [Tailwind CSS](https://tailwindcss.com/) with Radix UI / Base UI primitives
- [craft.js](https://craft.js.org/) drag-and-drop storefront editor
- [Stripe.js](https://stripe.com/docs/js) for the checkout flow

**Infrastructure & Automation**
- [Docker Compose](https://docs.docker.com/compose/) for local and production orchestration
- [Caddy](https://caddyserver.com/) as the reverse proxy
- [Terraform](https://www.terraform.io/) for infrastructure provisioning
- [n8n](https://n8n.io/) workflows for AI product suggestions, verification, and chat automation

## Project Structure

```
.
├── backend/          NestJS API (Prisma, auth, payments, products, orders, ...)
├── frontend/         React + Vite client (shopper, seller, and admin UIs)
├── n8n-workflows/    Automation workflows (AI suggestions, verification, chat)
├── terraform/        Infrastructure as code
├── docker-compose.yml
└── Caddyfile         Reverse proxy configuration
```

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS) and a package manager (pnpm/npm)
- [Docker](https://www.docker.com/) and Docker Compose
- A MariaDB instance (or use the provided Docker service)
- Stripe API keys

### Environment
Copy the example environment file and fill in the required values:

```bash
cp .env.production.example .env.production
```

Set database credentials, authentication secrets, Stripe keys, and SMTP settings as documented in the example file.

### Run with Docker Compose

```bash
docker compose up -d
```

### Run locally (development)

**Backend**
```bash
cd backend
npm install
npx prisma migrate dev
npm run start:dev
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

## Testing

**Backend** (Jest)
```bash
cd backend
npm test          # unit tests
npm run test:cov  # coverage
npm run test:e2e  # end-to-end tests
```

**Frontend** (Vitest)
```bash
cd frontend
npm test
```

## Linting

```bash
# backend
cd backend && npm run lint

# frontend
cd frontend && npm run lint
```

## License

This project is private and unlicensed for public use.
