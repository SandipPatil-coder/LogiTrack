-- ============================================================================
-- LogiTrack — Row Level Security & Private Storage (0002_rls_and_storage.sql)
-- ============================================================================
-- Security principles:
--   1. RLS is enabled on EVERY application table (no exceptions).
--   2. Role helpers use SECURITY DEFINER with locked `search_path = public`.
--   3. Drivers (when login is enabled) can see ONLY records linked to them.
--   4. All Storage buckets are PRIVATE (`public = false`) and accessed via
--      authorized signed URLs — never public links by default.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper functions for RLS evaluation
-- ----------------------------------------------------------------------------
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role_code
  from public.profiles
  where id = auth.uid()
    and is_active = true
$$;

create or replace function public.current_driver_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.drivers
  where user_id = auth.uid()
  limit 1
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() in ('admin', 'manager', 'office_employee'), false)
$$;

create or replace function public.is_manager_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_app_role() in ('admin', 'manager'), false)
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS on every table
-- ----------------------------------------------------------------------------
alter table public.roles enable row level security;
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.vehicles enable row level security;
alter table public.drivers enable row level security;
alter table public.shipments enable row level security;
alter table public.trips enable row level security;
alter table public.trip_shipments enable row level security;
alter table public.vehicle_assignments enable row level security;
alter table public.shipment_status_history enable row level security;
alter table public.trip_expenses enable row level security;
alter table public.driver_advances enable row level security;
alter table public.trip_settlements enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.vehicle_documents enable row level security;
alter table public.driver_documents enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- ----------------------------------------------------------------------------
-- Roles (read-only for authenticated users; managed via migrations / admin)
-- ----------------------------------------------------------------------------
create policy roles_read_authenticated on public.roles
  for select to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- Profiles
-- ----------------------------------------------------------------------------
create policy profiles_read_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_manager_or_admin());

create policy profiles_admin_manage on public.profiles
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- ----------------------------------------------------------------------------
-- App settings (staff read; admin writes)
-- ----------------------------------------------------------------------------
create policy app_settings_staff_read on public.app_settings
  for select to authenticated
  using (public.is_staff());

create policy app_settings_admin_write on public.app_settings
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- ----------------------------------------------------------------------------
-- Vehicles
-- ----------------------------------------------------------------------------
create policy vehicles_read_staff_or_assigned_driver on public.vehicles
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.trips t
      where t.vehicle_id = vehicles.id
        and t.driver_id = public.current_driver_id()
    )
  );

create policy vehicles_manage_manager_admin on public.vehicles
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

-- ----------------------------------------------------------------------------
-- Drivers
-- ----------------------------------------------------------------------------
create policy drivers_read_staff_or_self on public.drivers
  for select to authenticated
  using (public.is_staff() or user_id = auth.uid());

create policy drivers_manage_manager_admin on public.drivers
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

-- ----------------------------------------------------------------------------
-- Shipments
-- ----------------------------------------------------------------------------
create policy shipments_read_staff_or_assigned_driver on public.shipments
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.trip_shipments ts
      join public.trips t on t.id = ts.trip_id
      where ts.shipment_id = shipments.id
        and t.driver_id = public.current_driver_id()
    )
  );

create policy shipments_insert_staff on public.shipments
  for insert to authenticated
  with check (public.is_staff());

create policy shipments_update_staff on public.shipments
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy shipments_delete_admin on public.shipments
  for delete to authenticated
  using (public.current_app_role() = 'admin');

-- ----------------------------------------------------------------------------
-- Trips & Trip-Shipments
-- ----------------------------------------------------------------------------
create policy trips_read_staff_or_driver on public.trips
  for select to authenticated
  using (public.is_staff() or driver_id = public.current_driver_id());

create policy trips_write_staff on public.trips
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy trip_shipments_read_staff_or_driver on public.trip_shipments
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.trips t
      where t.id = trip_shipments.trip_id
        and t.driver_id = public.current_driver_id()
    )
  );

create policy trip_shipments_write_staff on public.trip_shipments
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ----------------------------------------------------------------------------
-- Vehicle assignments & shipment status history
-- ----------------------------------------------------------------------------
create policy vehicle_assignments_read_staff_or_driver on public.vehicle_assignments
  for select to authenticated
  using (public.is_staff() or driver_id = public.current_driver_id());

create policy vehicle_assignments_write_staff on public.vehicle_assignments
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy shipment_history_read_staff_or_driver on public.shipment_status_history
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.trip_shipments ts
      join public.trips t on t.id = ts.trip_id
      where ts.shipment_id = shipment_status_history.shipment_id
        and t.driver_id = public.current_driver_id()
    )
  );

create policy shipment_history_insert_staff on public.shipment_status_history
  for insert to authenticated
  with check (public.is_staff());

-- ----------------------------------------------------------------------------
-- Financials: Trip Expenses, Driver Advances, Trip Settlements
-- ----------------------------------------------------------------------------
create policy trip_expenses_read_staff_or_driver on public.trip_expenses
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.trips t
      where t.id = trip_expenses.trip_id
        and t.driver_id = public.current_driver_id()
    )
  );

create policy trip_expenses_insert_staff on public.trip_expenses
  for insert to authenticated
  with check (public.is_staff());

create policy trip_expenses_update_manager_admin on public.trip_expenses
  for update to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

create policy driver_advances_read_staff_or_self on public.driver_advances
  for select to authenticated
  using (public.is_staff() or driver_id = public.current_driver_id());

create policy driver_advances_manage_manager_admin on public.driver_advances
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

create policy trip_settlements_read_staff_or_self on public.trip_settlements
  for select to authenticated
  using (public.is_staff() or driver_id = public.current_driver_id());

create policy trip_settlements_manage_manager_admin on public.trip_settlements
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

-- ----------------------------------------------------------------------------
-- Maintenance & Compliance Documents
-- ----------------------------------------------------------------------------
create policy maintenance_read_staff on public.maintenance_records
  for select to authenticated
  using (public.is_staff());

create policy maintenance_manage_manager_admin on public.maintenance_records
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

create policy vehicle_docs_read_staff on public.vehicle_documents
  for select to authenticated
  using (public.is_staff());

create policy vehicle_docs_manage_manager_admin on public.vehicle_documents
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

create policy driver_docs_read_staff_or_self on public.driver_documents
  for select to authenticated
  using (public.is_staff() or driver_id = public.current_driver_id());

create policy driver_docs_manage_manager_admin on public.driver_documents
  for all to authenticated
  using (public.is_manager_or_admin())
  with check (public.is_manager_or_admin());

-- ----------------------------------------------------------------------------
-- Notifications & Activity Logs
-- ----------------------------------------------------------------------------
create policy notifications_own_read on public.notifications
  for select to authenticated
  using (recipient_id = auth.uid());

create policy notifications_own_update on public.notifications
  for update to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

create policy activity_logs_read_manager_admin on public.activity_logs
  for select to authenticated
  using (public.is_manager_or_admin());

create policy activity_logs_insert_authenticated on public.activity_logs
  for insert to authenticated
  with check (actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Private Storage Buckets (NEVER public by default)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'shipment-docs',
    'shipment-docs',
    false,
    10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'expense-receipts',
    'expense-receipts',
    false,
    10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'compliance-docs',
    'compliance-docs',
    false,
    10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do nothing;

-- Staff-only read/upload policies on private buckets (admins/managers manage deletes)
create policy storage_staff_read on storage.objects
  for select to authenticated
  using (
    bucket_id in ('shipment-docs', 'expense-receipts', 'compliance-docs')
    and public.is_staff()
  );

create policy storage_staff_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('shipment-docs', 'expense-receipts', 'compliance-docs')
    and public.is_staff()
  );

create policy storage_manager_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('shipment-docs', 'expense-receipts', 'compliance-docs')
    and public.is_manager_or_admin()
  );
