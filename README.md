# Kivo

A full-stack marketplace where independent sellers open their own storefronts and shoppers buy across all of them in a single cart and a single checkout. The platform serves three audiences — shoppers, sellers, and admins — from one coherent design system across desktop and mobile, in both light and dark themes.

## Screenshots

| Catalog | Product page |
| --- | --- |
| ![Product catalog with category filters](docs/screenshots/products.jpg) | ![Product page with stock, seller, and a cheaper listing from another store](docs/screenshots/product.jpg) |

![Cart holding items from three different sellers](docs/screenshots/cart.jpg)

*One cart across multiple stores — shipping and tax are calculated over the whole basket.*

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
- [Docker](https://docker.com/) and Docker Compose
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
