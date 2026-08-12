-- Ejecutar completo en Supabase > SQL Editor > New query > RUN

create extension if not exists pgcrypto;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_key text generated always as (lower(trim(name))) stored,
  avatar text,
  joined_at timestamptz default now(),
  last_played_at timestamptz,
  attempts int default 0,
  correct int default 0,
  total int default 0,
  last_score int default 0,
  best_score int default 0,
  unique(name_key)
);

create table if not exists public.roster (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

alter table public.students enable row level security;
alter table public.roster enable row level security;

-- Acceso público de lectura/escritura (no hay datos sensibles: solo nombres y puntajes)
create policy "public read students" on public.students for select using (true);
create policy "public insert students" on public.students for insert with check (true);
create policy "public update students" on public.students for update using (true);

create policy "public read roster" on public.roster for select using (true);
create policy "public insert roster" on public.roster for insert with check (true);
create policy "public delete roster" on public.roster for delete using (true);

-- Migración para el modo Globos Numéricos (idempotente: se puede re-ejecutar sin error)
alter table public.students add column if not exists best_score_balloons int default 0;

-- Nombre de pila calculado en la base: el leaderboard de Globos lo usa en vez
-- de `name` completo, así el apellido nunca sale de Supabase hacia el
-- navegador de otro niño (minimización de datos a nivel de consulta, no solo
-- recorte visual en el cliente).
alter table public.students add column if not exists first_name text
  generated always as (split_part(trim(name), ' ', 1)) stored;
