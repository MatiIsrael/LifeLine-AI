
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  blood_type text,
  allergies text,
  medical_notes text,
  date_of_birth date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);

-- Emergency contacts
create table public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  relationship text,
  priority int not null default 1,
  created_at timestamptz not null default now()
);
alter table public.emergency_contacts enable row level security;
create policy "own contacts all" on public.emergency_contacts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index on public.emergency_contacts(user_id);

-- SOS events
create table public.sos_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','resolved','cancelled')),
  start_lat double precision,
  start_lng double precision,
  start_accuracy double precision,
  address text,
  notes text,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
alter table public.sos_events enable row level security;
create policy "own sos all" on public.sos_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index on public.sos_events(user_id, started_at desc);

-- Location pings
create table public.location_pings (
  id bigserial primary key,
  event_id uuid not null references public.sos_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  accuracy double precision,
  recorded_at timestamptz not null default now()
);
alter table public.location_pings enable row level security;
create policy "own pings all" on public.location_pings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index on public.location_pings(event_id, recorded_at);

-- Realtime
alter publication supabase_realtime add table public.sos_events;
alter publication supabase_realtime add table public.location_pings;

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.raw_user_meta_data->>'phone',''));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- updated_at trigger for profiles
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();
