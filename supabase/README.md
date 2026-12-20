# LogiTrack Supabase Setup Guide

These SQL migrations prepare the PostgreSQL schema, Row Level Security (RLS) policies, and private Storage buckets for LogiTrack without exposing any secrets in Git.

## Files
- `migrations/0001_initial_schema.sql` — Core tables, constraints, indexes, configurable shipment/LR numbering helper, and strict nullable financial columns.
- `migrations/0002_rls_and_storage.sql` — Role helpers, RLS enabled on every table, and private Storage buckets (`shipment-docs`, `expense-receipts`, `compliance-docs`).

## How to Apply Migrations (Supabase Dashboard)
1. Open your Supabase project (`yymvlwzailvhfybqlxkg`) → **SQL Editor**.
2. Review and run `migrations/0001_initial_schema.sql`.
3. Review and run `migrations/0002_rls_and_storage.sql`.
4. Confirm in **Table Editor** and **Storage** that all tables show **RLS enabled** and all 3 buckets show **Private**.

*(Or use the Supabase CLI with `supabase db push` once linked.)*

## Environment Setup (Never Commit Real Keys!)
1. **Frontend**: Copy `.env.example` → `.env.local` and set `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. **Backend**: Copy `server/.env.example` → `server/.env` and set `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`.
3. Start backend: `cd server && npm install && npm run dev`
4. Verify health check: open `http://localhost:4000/api/health` (never prints secret values).

## Creating the First Admin Account
1. In Supabase Dashboard → **Authentication → Users**, create your first user account.
2. Insert a matching profile row in `public.profiles` with `role_code = 'admin'`, using that user's UUID as `id`.

## Key Design Notes (Pending Company Confirmation)
- Roles are `admin`, `manager`, `office_employee`, and `driver` (`drivers.user_id` is nullable until driver login is confirmed).
- Shipments and trips are linked many-to-many via `trip_shipments`.
- Shipment/LR numbering prefix & format live in `public.app_settings` (`shipment_numbering`).
- Expired documents issue **warnings only** (`blockAssignmentOnExpiry: false`).
- Revenue (`shipments.revenue_amount`), `trip_expenses`, `driver_advances`, and `trip_settlements` are strictly separated; missing amounts stay `NULL` (never `0`).
