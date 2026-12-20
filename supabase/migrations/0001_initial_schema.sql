-- ============================================================================
-- LogiTrack — Initial PostgreSQL Schema Migration (0001_initial_schema.sql)
-- ============================================================================
-- Design decisions reflected:
--   1. Roles: admin, manager, office_employee, driver (driver login optional).
--   2. Shipments <-> Trips: many-to-many via `trip_shipments` so both
--      multi-shipment trips (LTL) AND multi-trip shipments (split/legs) work.
--   3. Shipment/LR numbering: configurable via `app_settings` + sequence helper.
--   4. Flexible trip-wise driver-vehicle assignments; expired docs warn only.
--   5. Financial records strictly separated: revenue (nullable on shipments),
--      trip_expenses, driver_advances, and trip_settlements.
--      Missing financial amounts remain NULL — NEVER defaulted to 0.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Utility trigger: keep `updated_at` current on mutable tables
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. Roles
-- ----------------------------------------------------------------------------
create table if not exists public.roles (
  code text primary key check (code in ('admin', 'manager', 'office_employee', 'driver')),
  display_name text not null,
  description text,
  created_at timestamptz not null default now()
);

insert into public.roles (code, display_name, description)
values
  ('admin', 'Admin', 'Full system administration, user management, and configuration access.'),
  ('manager', 'Manager', 'Operational oversight across fleet, shipments, trips, approvals, and reports.'),
  ('office_employee', 'Office Employee', 'Day-to-day shipment booking, trip updates, and documentation.'),
  ('driver', 'Driver', 'Assigned trips, delivery updates, and own compliance documents (login pending confirmation).')
on conflict (code) do nothing;

-- ----------------------------------------------------------------------------
-- 2. Application User Profiles (1:1 with Supabase Auth `auth.users`)
--    Passwords and login flows live exclusively inside Supabase Auth.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role_code text not null default 'office_employee' references public.roles(code),
  full_name text not null,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_code on public.profiles(role_code);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Configurable Workspace Settings (shipment/LR numbering, alert windows)
-- ----------------------------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value, description)
values
  (
    'shipment_numbering',
    '{"prefix": "SHP", "includeYear": true, "padLength": 4, "lrPrefix": "LR"}'::jsonb,
    'Configurable shipment/LR code format pending confirmation of company numbering convention.'
  ),
  (
    'document_expiry_policy',
    '{"warningDays": 30, "criticalDays": 7, "blockAssignmentOnExpiry": false}'::jsonb,
    'Expired documents currently issue warnings only until company policy is confirmed.'
  ),
  (
    'maintenance_policy',
    '{"warningDays": 7, "warningKm": 500}'::jsonb,
    'Thresholds for preventive maintenance alerts.'
  )
on conflict (key) do nothing;

create sequence if not exists public.shipment_code_seq start 1;
create sequence if not exists public.trip_code_seq start 1;

create or replace function public.generate_shipment_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  cfg jsonb;
  prefix text;
  include_year boolean;
  pad_len integer;
  next_val bigint;
begin
  select value into cfg from public.app_settings where key = 'shipment_numbering';
  prefix := coalesce(cfg->>'prefix', 'SHP');
  include_year := coalesce((cfg->>'includeYear')::boolean, true);
  pad_len := coalesce((cfg->>'padLength')::integer, 4);
  next_val := nextval('public.shipment_code_seq');

  if include_year then
    return prefix || '-' || to_char(now(), 'YYYY') || '-' || lpad(next_val::text, pad_len, '0');
  else
    return prefix || '-' || lpad(next_val::text, pad_len, '0');
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Vehicles
-- ----------------------------------------------------------------------------
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  registration_number text not null unique,
  vehicle_type text not null,
  capacity_tons numeric(10, 2) not null check (capacity_tons > 0),
  status text not null default 'available'
    check (status in ('available', 'assigned', 'maintenance', 'retired')),
  odometer_km numeric(12, 1) not null default 0 check (odometer_km >= 0),
  next_maintenance_due_km numeric(12, 1) check (next_maintenance_due_km is null or next_maintenance_due_km >= 0),
  next_maintenance_date date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicles_status on public.vehicles(status);
create index if not exists idx_vehicles_next_maintenance_date on public.vehicles(next_maintenance_date);

create trigger trg_vehicles_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Drivers (nullable `user_id` because driver login is pending confirmation)
-- ----------------------------------------------------------------------------
create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  phone text not null,
  license_number text not null unique,
  status text not null default 'available'
    check (status in ('available', 'on_trip', 'off_duty', 'inactive')),
  default_vehicle_id uuid references public.vehicles(id) on delete set null,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_drivers_status on public.drivers(status);
create index if not exists idx_drivers_default_vehicle on public.drivers(default_vehicle_id);

create trigger trg_drivers_updated_at
  before update on public.drivers
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Shipments (customer booking / consignment; revenue strictly nullable!)
-- ----------------------------------------------------------------------------
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  shipment_code text not null unique default public.generate_shipment_code(),
  lr_number text unique,
  customer_name text not null,
  customer_contact text,
  origin text not null,
  destination text not null,
  cargo_summary text,
  weight_tons numeric(10, 2) not null check (weight_tons > 0),
  status text not null default 'pending'
    check (status in ('pending', 'assigned', 'in_transit', 'delivered', 'delayed', 'cancelled')),
  expected_delivery timestamptz not null,
  delivered_at timestamptz,
  -- NULL means billing revenue has NOT been entered yet (never treat as 0).
  revenue_amount numeric(14, 2) check (revenue_amount is null or revenue_amount >= 0),
  revenue_currency text not null default 'INR',
  delay_reason text,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shipments_status on public.shipments(status);
create index if not exists idx_shipments_expected_delivery on public.shipments(expected_delivery);
create index if not exists idx_shipments_created_at on public.shipments(created_at desc);

create trigger trg_shipments_updated_at
  before update on public.shipments
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Trips (flexible trip-wise vehicle + driver dispatch execution)
-- ----------------------------------------------------------------------------
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  trip_code text not null unique default ('TRP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.trip_code_seq')::text, 4, '0')),
  vehicle_id uuid references public.vehicles(id) on delete restrict,
  driver_id uuid references public.drivers(id) on delete restrict,
  origin text not null,
  destination text not null,
  status text not null default 'planned'
    check (status in ('planned', 'dispatched', 'in_transit', 'completed', 'cancelled')),
  planned_departure timestamptz,
  actual_departure timestamptz,
  planned_arrival timestamptz,
  actual_arrival timestamptz,
  start_odometer_km numeric(12, 1) check (start_odometer_km is null or start_odometer_km >= 0),
  end_odometer_km numeric(12, 1) check (end_odometer_km is null or end_odometer_km >= 0),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_odometer_km is null or start_odometer_km is null or end_odometer_km >= start_odometer_km)
);

create index if not exists idx_trips_vehicle_id on public.trips(vehicle_id);
create index if not exists idx_trips_driver_id on public.trips(driver_id);
create index if not exists idx_trips_status on public.trips(status);

create trigger trg_trips_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Trip <-> Shipments Join Table (many-to-many)
--    Supports multiple shipments per trip AND one shipment across multiple trips.
-- ----------------------------------------------------------------------------
create table if not exists public.trip_shipments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  leg_order integer not null default 1 check (leg_order >= 1),
  allocated_weight_tons numeric(10, 2) check (allocated_weight_tons is null or allocated_weight_tons > 0),
  leg_status text not null default 'loaded'
    check (leg_status in ('planned', 'loaded', 'in_transit', 'delivered', 'unloaded')),
  created_at timestamptz not null default now(),
  unique (trip_id, shipment_id, leg_order)
);

create index if not exists idx_trip_shipments_trip_id on public.trip_shipments(trip_id);
create index if not exists idx_trip_shipments_shipment_id on public.trip_shipments(shipment_id);

-- ----------------------------------------------------------------------------
-- 9. Vehicle Assignment History (trip-wise assignment & compliance warning log)
-- ----------------------------------------------------------------------------
create table if not exists public.vehicle_assignments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  driver_id uuid references public.drivers(id) on delete restrict,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  released_at timestamptz,
  compliance_warnings jsonb not null default '[]'::jsonb,
  release_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicle_assignments_trip on public.vehicle_assignments(trip_id);
create index if not exists idx_vehicle_assignments_vehicle on public.vehicle_assignments(vehicle_id);
create index if not exists idx_vehicle_assignments_driver on public.vehicle_assignments(driver_id);

-- ----------------------------------------------------------------------------
-- 10. Shipment Status History (immutable timeline)
-- ----------------------------------------------------------------------------
create table if not exists public.shipment_status_history (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  previous_status text,
  new_status text not null,
  reason text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index if not exists idx_shipment_history_shipment_id on public.shipment_status_history(shipment_id, changed_at desc);

-- ----------------------------------------------------------------------------
-- 11. Trip Expenses (separated from revenue, advances, and settlements)
-- ----------------------------------------------------------------------------
create table if not exists public.trip_expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  category text not null
    check (category in ('fuel', 'toll', 'driver_allowance', 'loading', 'parking', 'repair_enroute', 'other')),
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'INR',
  expense_date date not null default current_date,
  description text,
  receipt_storage_path text,
  -- Approval workflow rules pending confirmation
  approval_status text not null default 'recorded'
    check (approval_status in ('recorded', 'pending_approval', 'approved', 'rejected')),
  recorded_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_trip_expenses_trip_id on public.trip_expenses(trip_id);
create index if not exists idx_trip_expenses_date on public.trip_expenses(expense_date desc);

create trigger trg_trip_expenses_updated_at
  before update on public.trip_expenses
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 12. Driver Advances (separated cash/bank funds issued prior to/during trip)
-- ----------------------------------------------------------------------------
create table if not exists public.driver_advances (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete restrict,
  driver_id uuid not null references public.drivers(id) on delete restrict,
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null default 'INR',
  payment_mode text check (payment_mode in ('cash', 'upi', 'bank_transfer', 'fuel_card', 'other')),
  reference_number text,
  issued_at timestamptz not null default now(),
  issued_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_driver_advances_trip on public.driver_advances(trip_id);
create index if not exists idx_driver_advances_driver on public.driver_advances(driver_id);

-- ----------------------------------------------------------------------------
-- 13. Trip Settlements (reconciles advances vs actual expenses)
-- ----------------------------------------------------------------------------
create table if not exists public.trip_settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null unique references public.trips(id) on delete restrict,
  driver_id uuid not null references public.drivers(id) on delete restrict,
  total_advances numeric(14, 2),
  total_expenses numeric(14, 2),
  -- Positive = company owes driver; negative = driver returns balance.
  net_settlement_amount numeric(14, 2),
  status text not null default 'draft'
    check (status in ('draft', 'pending_approval', 'settled')),
  settled_at timestamptz,
  settled_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_trip_settlements_updated_at
  before update on public.trip_settlements
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 14. Maintenance Records
-- ----------------------------------------------------------------------------
create table if not exists public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  service_type text not null,
  service_date date not null,
  odometer_km numeric(12, 1) check (odometer_km is null or odometer_km >= 0),
  workshop_name text,
  -- NULL when repair cost/invoice is not yet recorded
  cost_amount numeric(14, 2) check (cost_amount is null or cost_amount >= 0),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  next_due_date date,
  next_due_km numeric(12, 1) check (next_due_km is null or next_due_km >= 0),
  invoice_storage_path text,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_maintenance_vehicle_id on public.maintenance_records(vehicle_id);
create index if not exists idx_maintenance_service_date on public.maintenance_records(service_date desc);

create trigger trg_maintenance_updated_at
  before update on public.maintenance_records
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 15. Compliance Documents (Vehicle & Driver) — metadata linked to private Storage
-- ----------------------------------------------------------------------------
create table if not exists public.vehicle_documents (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  document_type text not null,
  document_number text,
  issued_date date,
  expiry_date date not null,
  storage_path text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicle_docs_vehicle_id on public.vehicle_documents(vehicle_id);
create index if not exists idx_vehicle_docs_expiry on public.vehicle_documents(expiry_date);

create trigger trg_vehicle_docs_updated_at
  before update on public.vehicle_documents
  for each row execute function public.set_updated_at();

create table if not exists public.driver_documents (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  document_type text not null,
  document_number text,
  issued_date date,
  expiry_date date not null,
  storage_path text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_driver_docs_driver_id on public.driver_documents(driver_id);
create index if not exists idx_driver_docs_expiry on public.driver_documents(expiry_date);

create trigger trg_driver_docs_updated_at
  before update on public.driver_documents
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 16. Notifications & Activity Logs
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  title text not null,
  body text,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_unread
  on public.notifications(recipient_id, created_at desc) where read_at is null;

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);
create index if not exists idx_activity_logs_entity on public.activity_logs(entity_type, entity_id);
