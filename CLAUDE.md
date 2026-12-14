# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn dev            # Start development server
yarn build          # prisma generate + next build
yarn lint           # ESLint check
yarn lint:fix       # ESLint auto-fix
yarn tsc --noEmit   # Type-check without emitting

# Database
yarn prisma generate   # Regenerate Prisma client after schema changes
yarn prisma db push    # Push schema changes to database (no migrations)
yarn prisma studio     # Open Prisma GUI for database inspection
```

There is no test suite configured.

## Architecture

Restura is a dual-mode Next.js 14 (App Router) application serving two distinct surfaces:

1. **Restaurant owner dashboard** — protected by Clerk auth, routes under `app/(dashboard)/[restaurantId]/(routes)/`
2. **Public customer-facing pages** — unauthenticated, at `app/restaurant/[slug]/` and `app/(root)/`

The `[restaurantId]` path segment is extracted from the URL via the `useBusiness` hook (`hooks/useBusiness.ts`), which reads `pathname.split("/")[1]`. This ID is the Prisma `Business.id` (UUID), not a slug — `app/restaurant/[slug]/page.tsx` also uses the business UUID as the slug for now.

### Route Groups

- `app/(auth)/` — Clerk sign-in/sign-up pages
- `app/(root)/` — Landing page with the `RegisterCard` that creates a new `Business` record
- `app/(dashboard)/[restaurantId]/(routes)/` — Dashboard pages (analytics, bookings, categories, menu, orders, profile, reviews, table-status, notifications, messages)
- `app/restaurant/[slug]/` — Public restaurant page (menu, booking, reviews, gallery)
- `app/api/` — REST API routes (orders, bookings, reviews, categories, tables, table-status, availabilities)

### Data Flow

**Server Actions** (`actions/`) — used for dashboard mutations (create/update business, menu, categories, orders, reviews). These are `"use server"` functions calling `prismadb` directly.

**API Routes** (`app/api/`) — used for public-facing operations (customer ordering, booking, reviews). Public routes are declared in `middleware.ts`.

**Custom hooks** (`hooks/`) — client-side data fetching wrappers (useMenu, useCategory, useProfile, useRegister). `useBusiness` extracts the current restaurant ID from the pathname.

### Key Files

| File | Purpose |
|------|---------|
| `lib/prismadb.ts` | Singleton Prisma client (globalThis pattern for dev HMR) |
| `lib/api.ts` | Cloudinary image upload helper |
| `middleware.ts` | Clerk auth middleware; lists all public API routes |
| `lib/schema/` | Zod validation schemas for forms |
| `lib/utils/` | error-handler, slugify, time helpers, toast utils |
| `providers/ThemeProvider.tsx` | next-themes wrapper |

### Database (Prisma + PostgreSQL)

Central entity is `Business` (owned by a Clerk `ownerId`). All other entities — `Category`, `Menu`, `Order`, `OrderItem`, `Table`, `TableStatus`, `Booking`, `Review`, `Availability`, `BankDetail`, `SocialAccounts` — belong to a Business via `businessId`. Note the Prisma table for menus is `menues` (plural typo in schema; the Prisma model is `Menu`).

### Authentication

Clerk handles auth. The `middleware.ts` protects all routes except the public list. Dashboard pages assume `auth()` returns a valid `userId`; API routes in `app/api/` use `auth()` from `@clerk/nextjs` for protected endpoints.

### Image Uploads

Images are uploaded to Cloudinary via `lib/api.ts::uploadImageToCloudinary`. The Cloudinary cloud name is read from `NEXT_PUBLIC_CLOUD_NAME`.

## Path Aliases

The project uses `@restura/` as the TypeScript path alias for the project root (configured in `tsconfig.json`). Always use `@restura/` imports, not relative paths.

## Environment Variables

```
DATABASE_URL                        # PostgreSQL connection string
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY   # Clerk public key
CLERK_SECRET_KEY                    # Clerk secret key
NEXT_PUBLIC_CLOUD_NAME              # Cloudinary cloud name
```
