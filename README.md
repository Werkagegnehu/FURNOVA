# FURNOVA — World-Class Luxury Furniture E-Commerce Platform

FURNOVA is a full-stack luxury Scandinavian & Ethiopian modern furniture e-commerce platform built with Next.js App Router, TypeScript, Tailwind CSS v4, Framer Motion, Prisma ORM, and PostgreSQL.

---

## Core Architecture & Features

- **Design System**: Editorial Scandinavian minimalism (`#F8F6F1` Warm Ivory, `#EFE9DE` Cream, `#A77B52` Natural Oak, `#242424` Charcoal, `#FFFFFF` Soft White, `#77736E` Muted Gray) paired with `Cormorant Garamond` and `Manrope` typography.
- **Storefront**: Announcement bar, sticky desktop/mobile navigation, full-bleed hero, 8 furniture categories, featured/new/bestseller rails, seasonal capsules, promotional banners, testimonials, inspiration gallery, newsletter signup, quick-view modal, smart live search, and side-by-side piece comparison.
- **Catalog & Product Experience**: Multi-facet filtering (category, room, collection, ETB/USD price range, color swatches, materials, stock availability, star rating), sorting, pagination, image zoom gallery, variant switching, verified customer reviews, related products, and PostgreSQL-persisted recently viewed history.
- **Shopping Cart & Checkout**: Persistent guest & authenticated PostgreSQL carts (with automatic guest-to-account merge on sign-in), discount codes (`FURNOVA10`, `ADDIS5000`), Ethiopian phone validation (`+251 9...` / `09...`), Addis Ababa sub-city & regional Ethiopia / international shipping options, and multi-provider payment initialization.
- **Ethiopian & International Payment Readiness**: Supports **Chapa**, **Telebirr**, **Stripe**, **Bank Deposit (CBE / Dashen)**, and **Cash on Delivery (Ethiopia)**. Payment verification strictly relies on server-side HMAC webhook signatures and gateway verify API calls—never fake client-side payment success.
- **Customer Account Portal (`/account`)**: Server-protected profile preferences, Ethiopian & international saved addresses CRUD, full order history & details, and synchronized wishlist.
- **Admin Dashboard (`/admin`)**: Strictly role-protected (`ADMIN`) executive overview with KPIs, sales analytics, low-stock inventory alerts, product & variant CRUD with Cloudinary/local image uploads, category management, order fulfillment & payment status management, customer management, coupons, promotional banners, review moderation, newsletter/inquiries inbox, and store settings.

---

## Prerequisites

- **Node.js** 20+ (tested on Node v24.22.1)
- **PostgreSQL** 15+ (local or managed)

---

## Setup & Installation

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and secrets:
```bash
cp .env.example .env
```

Required variables in `.env`:
- `DATABASE_URL`: PostgreSQL connection string, e.g. `postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/furnova?schema=public`
- `AUTH_SECRET`: Strong random secret (at least 16–32 chars) used for signing HTTP-only JWT session tokens.
- `NEXT_PUBLIC_APP_URL`: Public origin URL (`http://localhost:3000` in development).

Optional integration variables (clearly configured per environment):
- **Cloudinary Media Uploads** (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER`). When unset, `/api/admin/upload` safely stores validated images under `/public/uploads/`.
- **Chapa Payments** (`CHAPA_SECRET_KEY`, `CHAPA_WEBHOOK_SECRET`).
- **Telebirr Merchant Pay** (`TELEBIRR_APP_ID`, `TELEBIRR_APP_KEY`, `TELEBIRR_SHORT_CODE`, `TELEBIRR_PUBLIC_KEY`).
- **Stripe International Cards** (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).

### 3. Generate Prisma Client, Run Migrations & Seed Data
```bash
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
```

Seeded Accounts (development defaults from `prisma/seed.ts`):
- **Admin**: `admin@furnova.com` / `FurnovaAdmin!2026` (or `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
- **Customer**: `selam@furnova.com` / `Collector!2026`

### 4. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Verification & Quality Checks

```bash
npm run typecheck   # TypeScript strict verification
npm run lint        # ESLint Next.js & TypeScript checks
npm test            # Vitest unit & validation suite
npm run build       # Full production Next.js build
```
