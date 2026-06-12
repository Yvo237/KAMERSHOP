-- ============================================================================
-- KamerShop — Schéma Supabase complet
-- Version : 1.3 — Production-ready
--
-- ORDRE D'EXÉCUTION :
--   1. Extensions
--   2. Tables (dans l'ordre des dépendances)
--   3. Index
--   4. Vues
--   5. Fonctions + Triggers
--   6. Row Level Security (RLS)
--   7. Storage
--   8. Configuration par défaut
--
-- RÉINITIALISATION (si besoin de repartir de zéro) :
--   DROP SCHEMA public CASCADE; CREATE SCHEMA public;
--   puis ré-exécuter ce fichier.
-- ============================================================================

-- 0. Extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";  -- pour gen_random_uuid() sur PG < 13

-- ============================================================================
-- 1. PROFILS UTILISATEURS
-- ============================================================================
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null unique,
  full_name     text not null,
  phone         text,
  role          text not null default 'client'
                  check (role in ('admin', 'client', 'seller')),
  -- Spécifique vendeurs
  seller_status text check (seller_status in ('pending', 'active', 'rejected')),
  shop_name     text,
  shop_city     text,
  -- Compte Mobile Money pour les versements vendeurs
  payout_phone    text,
  payout_operator text check (payout_operator in ('mtn', 'orange')),
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index if not exists profiles_role_idx          on public.profiles(role);
create index if not exists profiles_seller_status_idx on public.profiles(seller_status)
  where role = 'seller';

-- ============================================================================
-- 2. PRODUITS
-- ============================================================================
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid references public.profiles(id) on delete set null,
  seller_name text,
  seller_city text,
  name        text not null,
  description text,
  price       integer not null check (price >= 0),   -- FCFA entiers
  old_price   integer check (old_price > 0),
  category    text not null
                check (category in
                  ('electronics','fashion','home','beauty','food','sport','kids')),
  image       text not null default 'Package',        -- icône lucide (fallback)
  images      text[],                                 -- URLs Supabase Storage
  stock       integer not null default 0 check (stock >= 0),
  featured    boolean default false,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create index if not exists products_seller_idx   on public.products(seller_id);
create index if not exists products_category_idx on public.products(category);
create index if not exists products_featured_idx on public.products(featured)
  where featured = true;

-- ============================================================================
-- 3. COMMANDES (order parent)
-- ============================================================================
create table if not exists public.orders (
  id             text primary key,              -- ex: CMD-lh1k2m3-x4y5z
  user_id        uuid references public.profiles(id) on delete set null,
  -- Snapshot client au moment de la commande
  customer       jsonb not null,
  -- Totaux recalculés par trigger depuis sub_orders
  subtotal       integer not null,
  shipping       integer not null default 0,
  total          integer not null,
  -- Statut global (calculé depuis sub_orders)
  status         text not null default 'confirmed'
                   check (status in (
                     'confirmed','awaiting_pickup','picked_up','in_transit',
                     'out_for_delivery','delivered_pending_confirmation','delivered',
                     'delivery_failed','refused','cancelled','disputed'
                   )),
  -- Paiement (MOMO/Orange Money obligatoire — plus de cash)
  payment_method text not null check (payment_method in ('mobile_money','orange_money')),
  payment_status text not null default 'in_escrow'
                   check (payment_status in
                     ('in_escrow','partially_released','released','refunded')),
  -- Détails paiement (numéro MOMO normalisé, référence opérateur, date capture)
  payment_details jsonb,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

create index if not exists orders_user_idx           on public.orders(user_id);
create index if not exists orders_status_idx         on public.orders(status);
create index if not exists orders_payment_status_idx on public.orders(payment_status);
create index if not exists orders_created_idx        on public.orders(created_at desc);

-- ============================================================================
-- 4. SOUS-COMMANDES (une par vendeur dans une commande)
-- ============================================================================
create table if not exists public.sub_orders (
  id                    text primary key,       -- ex: SUB-lh1k2m3-x4y5z-1
  order_id              text not null references public.orders(id) on delete cascade,
  seller_id             uuid references public.profiles(id) on delete set null,
  seller_name           text not null,
  seller_city           text,
  items                 jsonb not null,          -- snapshot des CartItem[]
  subtotal              integer not null,
  shipping              integer not null default 0,
  commission            integer not null default 0,   -- 8% du subtotal vendeur
  seller_payout         integer not null,
  status                text not null default 'confirmed'
                          check (status in (
                            'confirmed','awaiting_pickup','picked_up','in_transit',
                            'out_for_delivery','delivered_pending_confirmation','delivered',
                            'delivery_failed','refused','cancelled','disputed'
                          )),
  -- Remise physique (enregistrée par l'admin quand le colis est remis/déposé)
  handoff               jsonb,                  -- DeliveryHandoff (mode, carrier, etc.)
  delivery_confirmed_at timestamptz,
  auto_confirmed        boolean default false,
  payout_released_at    timestamptz,
  refusal_reason        text,
  proof_url             text,
  -- Livreur
  courier_name          text,
  courier_phone         text,
  tracking_note         text,
  -- Code de livraison 4 chiffres (conservé pour rétrocompatibilité)
  delivery_code         text not null check (length(delivery_code) = 4),
  created_at            timestamptz default now()
);

create index if not exists sub_orders_order_idx  on public.sub_orders(order_id);
create index if not exists sub_orders_seller_idx on public.sub_orders(seller_id);
create index if not exists sub_orders_status_idx on public.sub_orders(status);

-- ============================================================================
-- 5. TIMELINE LOGISTIQUE (audit trail)
-- ============================================================================
create table if not exists public.timeline_events (
  id           uuid primary key default gen_random_uuid(),
  sub_order_id text not null references public.sub_orders(id) on delete cascade,
  status       text not null,
  by_role      text not null
                 check (by_role in ('system','seller','courier','client','admin')),
  by_name      text,
  by_user_id   uuid references public.profiles(id) on delete set null,
  note         text,
  location     text,
  created_at   timestamptz default now()
);

create index if not exists timeline_sub_order_idx on public.timeline_events(sub_order_id);
create index if not exists timeline_created_idx   on public.timeline_events(created_at desc);

-- ============================================================================
-- 6. TRÉSORERIE (mouvements financiers — escrow / versements)
-- ============================================================================
create table if not exists public.wallet_transactions (
  id                   uuid primary key default gen_random_uuid(),
  type                 text not null
                         check (type in
                           ('escrow_in','escrow_release','commission','refund','payout')),
  amount               integer not null check (amount >= 0),
  -- Compte : "kamershop" | "seller:<uuid>" | "client:<uuid>"
  account              text not null,
  related_order_id     text references public.orders(id) on delete set null,
  related_sub_order_id text references public.sub_orders(id) on delete set null,
  -- Référence externe (réponse API MoMo, Orange Money)
  external_ref         text,
  note                 text,
  created_at           timestamptz default now()
);

create index if not exists wallet_account_idx on public.wallet_transactions(account);
create index if not exists wallet_type_idx    on public.wallet_transactions(type);
create index if not exists wallet_order_idx   on public.wallet_transactions(related_order_id);

-- Vue : solde courant par compte
create or replace view public.wallet_balances as
  select
    account,
    sum(case when type = 'payout' then -amount else amount end) as balance,
    count(*)         as tx_count,
    max(created_at)  as last_tx_at
  from public.wallet_transactions
  group by account;

-- ============================================================================
-- 7. FAVORIS (wishlist par utilisateur)
-- ============================================================================
create table if not exists public.wishlists (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, product_id)
);

create index if not exists wishlists_user_idx on public.wishlists(user_id);

-- ============================================================================
-- 8. NOTIFICATIONS ADMIN + JOURNAL D'EMAILS
-- ============================================================================
create table if not exists public.admin_notifications (
  id         uuid primary key default gen_random_uuid(),
  type       text not null
               check (type in ('seller_request','new_order','dispute','info')),
  title      text not null,
  message    text,
  related_id text,
  read       boolean default false,
  created_at timestamptz default now()
);

create index if not exists admin_notif_idx on public.admin_notifications(read, created_at desc);

create table if not exists public.email_logs (
  id          uuid primary key default gen_random_uuid(),
  recipient   text not null,
  subject     text not null,
  body        text not null,
  link        text,
  -- Statut rempli par l'Edge Function (Resend/SendGrid)
  status      text default 'queued'
                check (status in ('queued','sent','failed','bounced')),
  provider_id text,
  error       text,
  sent_at     timestamptz,
  created_at  timestamptz default now()
);

create index if not exists email_logs_recipient_idx on public.email_logs(recipient);
create index if not exists email_logs_status_idx    on public.email_logs(status);

-- ============================================================================
-- 9. PARAMÈTRES BOUTIQUE (singleton)
-- ============================================================================
create table if not exists public.shop_settings (
  id                       int primary key default 1 check (id = 1),
  shop_name                text not null default 'KamerShop',
  whatsapp_number          text not null default '237690000000',
  admin_email              text not null default 'yvovami@gmail.com',
  currency                 text not null default 'FCFA',
  -- Livraison à domicile (Douala/Yaoundé)
  default_shipping         integer not null default 2000,
  per_seller_shipping      integer not null default 1500,
  free_shipping_threshold  integer not null default 50000,
  -- Expédition transporteur (autres villes)
  expedition_shipping      integer not null default 3500,
  per_seller_expedition    integer not null default 2500,
  -- Commission KamerShop (taux décimal : 0.08 = 8%)
  commission_rate          numeric(5,4) not null default 0.08,
  updated_at               timestamptz default now()
);

insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

-- ============================================================================
-- 10. FONCTIONS & TRIGGERS
-- ============================================================================

-- 10.1 Création automatique d'un profil à l'inscription Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role, seller_status, shop_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'phone',
    coalesce(new.raw_user_meta_data->>'role', 'client'),
    case when new.raw_user_meta_data->>'role' = 'seller' then 'pending' else null end,
    new.raw_user_meta_data->>'shop_name'
  )
  on conflict (id) do nothing;

  -- Notification admin si nouveau vendeur
  if new.raw_user_meta_data->>'role' = 'seller' then
    insert into public.admin_notifications (type, title, message, related_id)
    values (
      'seller_request',
      'Nouvelle demande vendeur',
      coalesce(new.raw_user_meta_data->>'full_name', new.email)
        || ' (' || coalesce(new.raw_user_meta_data->>'shop_name', '?') || ')',
      new.id::text
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 10.2 Recalcule le statut global d'une Order à partir de ses sub_orders
create or replace function public.recompute_order_status(p_order_id text)
returns void
language plpgsql security definer
as $$
declare
  v_status            text;
  v_subtotal          integer;
  v_shipping          integer;
  v_active_count      integer;
  v_all_delivered     boolean;
  v_some_delivered    boolean;
  v_all_terminal      boolean;
  v_payment_status    text;
begin
  select
    sum(case when status not in ('cancelled','refused') then subtotal else 0 end),
    sum(case when status not in ('cancelled','refused') then shipping  else 0 end),
    count(*) filter (where status not in ('cancelled','refused')),
    bool_and(status in ('delivered','cancelled','refused')),
    bool_or(status = 'delivered'),
    bool_and(status in ('cancelled','refused'))
  into v_subtotal, v_shipping, v_active_count, v_all_delivered, v_some_delivered, v_all_terminal
  from public.sub_orders
  where order_id = p_order_id;

  -- Calcul du statut global
  if v_all_terminal then
    v_status := 'cancelled';
  elsif exists (
    select 1 from public.sub_orders
    where order_id = p_order_id and status = 'disputed'
  ) then
    v_status := 'disputed';
  elsif v_all_delivered and v_some_delivered then
    v_status := 'delivered';
  else
    select status into v_status
    from public.sub_orders
    where order_id = p_order_id and status not in ('cancelled','refused')
    order by
      case status
        when 'confirmed'                    then 1
        when 'awaiting_pickup'              then 2
        when 'picked_up'                    then 3
        when 'in_transit'                   then 4
        when 'out_for_delivery'             then 5
        when 'delivered_pending_confirmation' then 6
        when 'delivered'                    then 7
        else 0
      end
    limit 1;
  end if;

  -- Calcul du payment_status global
  if v_all_terminal then
    v_payment_status := 'refunded';
  elsif v_all_delivered and v_some_delivered then
    v_payment_status := 'released';
  elsif v_some_delivered then
    v_payment_status := 'partially_released';
  else
    v_payment_status := 'in_escrow';
  end if;

  update public.orders set
    status         = coalesce(v_status, 'confirmed'),
    subtotal       = coalesce(v_subtotal, 0),
    shipping       = coalesce(v_shipping, 0),
    total          = coalesce(v_subtotal, 0) + coalesce(v_shipping, 0),
    payment_status = v_payment_status,
    updated_at     = now()
  where id = p_order_id;
end;
$$;

-- Trigger : recalcule le parent à chaque update de sub_order
create or replace function public.trigger_recompute_order()
returns trigger
language plpgsql
as $$
begin
  perform public.recompute_order_status(coalesce(new.order_id, old.order_id));
  return coalesce(new, old);
end;
$$;

drop trigger if exists on_sub_order_change on public.sub_orders;
create trigger on_sub_order_change
  after insert or update of status, subtotal, shipping or delete
  on public.sub_orders
  for each row execute procedure public.trigger_recompute_order();

-- 10.3 Log automatique des transitions de statut dans timeline_events
create or replace function public.trigger_log_timeline()
returns trigger
language plpgsql security definer
as $$
begin
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and old.status <> new.status) then
    insert into public.timeline_events (sub_order_id, status, by_role, by_user_id, note)
    values (
      new.id,
      new.status,
      coalesce(current_setting('app.actor_role', true), 'system'),
      nullif(current_setting('app.actor_user_id', true), '')::uuid,
      current_setting('app.actor_note', true)
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_sub_order_status_change on public.sub_orders;
create trigger on_sub_order_status_change
  after insert or update of status on public.sub_orders
  for each row execute procedure public.trigger_log_timeline();

-- 10.4 Mise à jour du champ updated_at automatiquement
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at_profiles on public.profiles;
create trigger set_updated_at_profiles
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_updated_at_products on public.products;
create trigger set_updated_at_products
  before update on public.products
  for each row execute procedure public.set_updated_at();

drop trigger if exists set_updated_at_orders on public.orders;
create trigger set_updated_at_orders
  before update on public.orders
  for each row execute procedure public.set_updated_at();

-- ============================================================================
-- 11. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles           enable row level security;
alter table public.products            enable row level security;
alter table public.orders             enable row level security;
alter table public.sub_orders         enable row level security;
alter table public.timeline_events    enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.wishlists          enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.email_logs         enable row level security;
alter table public.shop_settings      enable row level security;

-- Helper : est-ce un admin ?
create or replace function public.is_admin()
returns boolean
language sql stable security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ── profiles ──────────────────────────────────────────────────────────────────
drop policy if exists "Public read profiles"          on public.profiles;
drop policy if exists "Users update own profile"      on public.profiles;
drop policy if exists "Admin updates any profile"     on public.profiles;

create policy "Public read profiles"
  on public.profiles for select using (true);

create policy "Users update own profile"
  on public.profiles for update using (id = auth.uid());

create policy "Admin updates any profile"
  on public.profiles for update using (public.is_admin());

-- ── products ──────────────────────────────────────────────────────────────────
drop policy if exists "Public read products"       on public.products;
drop policy if exists "Seller manages own products" on public.products;
drop policy if exists "Admin manages all products"  on public.products;

create policy "Public read products"
  on public.products for select using (true);

create policy "Seller manages own products"
  on public.products for all
  using  (seller_id = auth.uid())
  with check (seller_id = auth.uid());

create policy "Admin manages all products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- ── orders ────────────────────────────────────────────────────────────────────
drop policy if exists "Client reads own orders"                        on public.orders;
drop policy if exists "Seller reads orders with their sub_orders"      on public.orders;
drop policy if exists "Authenticated user creates order"               on public.orders;
drop policy if exists "Admin full access orders"                       on public.orders;

create policy "Client reads own orders"
  on public.orders for select
  using (user_id = auth.uid());

create policy "Seller reads orders containing their products"
  on public.orders for select
  using (exists (
    select 1 from public.sub_orders s
    where s.order_id = orders.id and s.seller_id = auth.uid()
  ));

create policy "Authenticated user creates order"
  on public.orders for insert
  with check (user_id = auth.uid());

create policy "Admin full access orders"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

-- ── sub_orders ────────────────────────────────────────────────────────────────
drop policy if exists "Read sub_orders"              on public.sub_orders;
drop policy if exists "Update sub_orders"            on public.sub_orders;
drop policy if exists "Insert sub_orders as seller or admin" on public.sub_orders;

create policy "Read sub_orders"
  on public.sub_orders for select
  using (
    seller_id = auth.uid()
    or exists (select 1 from public.orders o where o.id = sub_orders.order_id and o.user_id = auth.uid())
    or public.is_admin()
  );

create policy "Update sub_orders"
  on public.sub_orders for update
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

create policy "Insert sub_orders as seller or admin"
  on public.sub_orders for insert
  with check (
    seller_id = auth.uid()
    or public.is_admin()
  );

-- ── timeline_events ───────────────────────────────────────────────────────────
create policy "Read timeline of accessible sub_orders"
  on public.timeline_events for select
  using (exists (
    select 1 from public.sub_orders s
    join public.orders o on o.id = s.order_id
    where s.id = timeline_events.sub_order_id
    and (s.seller_id = auth.uid() or o.user_id = auth.uid() or public.is_admin())
  ));

-- ── wallet_transactions ───────────────────────────────────────────────────────
drop policy if exists "Admin inserts wallet transactions" on public.wallet_transactions;

create policy "Admin reads all wallet"
  on public.wallet_transactions for select using (public.is_admin());

create policy "Seller reads own wallet"
  on public.wallet_transactions for select
  using (account = 'seller:' || auth.uid()::text);

create policy "Client reads own wallet"
  on public.wallet_transactions for select
  using (account = 'client:' || auth.uid()::text);

create policy "Admin inserts wallet transactions"
  on public.wallet_transactions for insert
  with check (public.is_admin());

-- ── wishlists ─────────────────────────────────────────────────────────────────
create policy "User manages own wishlist"
  on public.wishlists for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ── admin_notifications ───────────────────────────────────────────────────────
create policy "Admin manages notifications"
  on public.admin_notifications for all
  using (public.is_admin())
  with check (public.is_admin());

-- ── email_logs ────────────────────────────────────────────────────────────────
create policy "Admin reads emails"
  on public.email_logs for select using (public.is_admin());

create policy "User reads own emails"
  on public.email_logs for select
  using (recipient = (select email from public.profiles where id = auth.uid()));

-- ── shop_settings ─────────────────────────────────────────────────────────────
create policy "Public read settings"
  on public.shop_settings for select using (true);

create policy "Admin updates settings"
  on public.shop_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- 12. STORAGE — Bucket images produits
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,    -- 5 Mo max par fichier
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Policies storage
do $$ begin
  -- Lecture publique
  if not exists (select 1 from pg_policies where policyname = 'Public read product images') then
    create policy "Public read product images"
      on storage.objects for select
      using (bucket_id = 'product-images');
  end if;

  -- Upload : vendeur dans son propre dossier (path = sellerId/...)
  if not exists (select 1 from pg_policies where policyname = 'Seller uploads product images') then
    create policy "Seller uploads product images"
      on storage.objects for insert
      with check (
        bucket_id = 'product-images'
        and auth.uid() is not null
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;

  -- Admin peut uploader partout
  if not exists (select 1 from pg_policies where policyname = 'Admin uploads product images') then
    create policy "Admin uploads product images"
      on storage.objects for insert
      with check (
        bucket_id = 'product-images'
        and public.is_admin()
      );
  end if;

  -- Suppression : propriétaire du dossier ou admin
  if not exists (select 1 from pg_policies where policyname = 'Delete own product images') then
    create policy "Delete own product images"
      on storage.objects for delete
      using (
        bucket_id = 'product-images'
        and (
          (storage.foldername(name))[1] = auth.uid()::text
          or public.is_admin()
        )
      );
  end if;
end $$;

-- ============================================================================
-- 13. CRÉATION DU PREMIER ADMIN
-- ============================================================================
-- À exécuter UNE SEULE FOIS après le déploiement, en remplaçant l'email :
--
--   update public.profiles
--   set role = 'admin'
--   where email = 'votre-email-admin@domaine.com';
--
-- L'utilisateur doit s'être inscrit au préalable via l'application.
-- ============================================================================
