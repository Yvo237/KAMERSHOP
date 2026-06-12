-- ============================================================================
-- KamerShop — Migration complète vers v1.3 (production-ready)
-- ============================================================================
--
-- À utiliser SI vous aviez déjà exécuté un schéma KamerShop antérieur.
-- Si votre base est VIDE, exécutez directement supabase/schema.sql à la place.
--
-- Ce script est IDEMPOTENT : il peut être rejoué sans risque (IF NOT EXISTS,
-- ON CONFLICT, DROP IF EXISTS).
--
-- ORDRE D'EXÉCUTION recommandé :
--   1. Exécuter ce fichier dans SQL Editor → Supabase Dashboard
--   2. Vérifier avec les requêtes de contrôle en bas du fichier
--   3. Exécuter supabase/schema.sql pour créer les triggers, RLS, storage
--      (tout est IF NOT EXISTS / DROP IF EXISTS, donc idempotent)
-- ============================================================================

begin;

-- ============================================================================
-- ÉTAPE 1 — Ajouter les colonnes manquantes sur les tables existantes
-- ============================================================================

-- profiles
alter table public.profiles
  add column if not exists phone            text,
  add column if not exists seller_status    text
    check (seller_status in ('pending','active','rejected')),
  add column if not exists shop_name        text,
  add column if not exists shop_city        text,
  add column if not exists payout_phone     text,
  add column if not exists payout_operator  text
    check (payout_operator in ('mtn','orange')),
  add column if not exists updated_at       timestamptz default now();

-- products
alter table public.products
  add column if not exists seller_id   uuid references public.profiles(id) on delete set null,
  add column if not exists seller_name text,
  add column if not exists seller_city text,
  add column if not exists images      text[],
  add column if not exists updated_at  timestamptz default now();

-- orders : colonnes paiement
alter table public.orders
  add column if not exists payment_status  text default 'in_escrow',
  add column if not exists payment_details jsonb,
  add column if not exists updated_at      timestamptz default now();

-- ============================================================================
-- ÉTAPE 2 — Mettre à jour les contraintes CHECK sur orders.status
-- ============================================================================

-- Supprimer l'ancienne contrainte si elle existe
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders drop constraint if exists orders_payment_status_check;

-- Nouveau pipeline 12 statuts (plus de "pending", plus de "cash")
alter table public.orders
  add constraint orders_status_check check (status in (
    'confirmed','awaiting_pickup','picked_up','in_transit',
    'out_for_delivery','delivered_pending_confirmation','delivered',
    'delivery_failed','refused','cancelled','disputed'
  ));

-- Paiement Mobile Money uniquement
alter table public.orders
  add constraint orders_payment_method_check
  check (payment_method in ('mobile_money','orange_money'));

-- Statuts de paiement
alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in (
    'in_escrow','partially_released','released','refunded'
  ));

-- ============================================================================
-- ÉTAPE 3 — Migrer les données existantes
-- ============================================================================

-- 3a. Nettoyer les anciens statuts d'ordres (vocabulaire FR → EN)
update public.orders set status = 'in_transit'  where status = 'expediee';
update public.orders set status = 'confirmed'   where status = 'en_attente';
update public.orders set status = 'confirmed'   where status = 'confirmee';
update public.orders set status = 'delivered'   where status = 'livree';
update public.orders set status = 'cancelled'   where status = 'annulee';
update public.orders set status = 'in_transit'  where status = 'shipped';
update public.orders set status = 'confirmed'   where status = 'pending';

-- 3b. Migrer les modes de paiement (cash → annulation, card → mobile_money)
--     Les commandes cash non encore livrées sont annulées (plus de cash en prod)
update public.orders
set status = 'cancelled',
    payment_status = 'refunded'
where payment_method = 'cash'
  and status not in ('delivered','cancelled','refused');

-- Convertir "card" en "mobile_money" (les vraies transactions seront reconciliées manuellement)
update public.orders set payment_method = 'mobile_money'
where payment_method = 'card';

-- 3c. Mettre à jour le payment_status selon le statut de la commande
update public.orders
set payment_status = case
  when status = 'delivered'              then 'released'
  when status in ('cancelled','refused') then 'refunded'
  else 'in_escrow'
end
where payment_status is null
   or payment_status not in ('in_escrow','partially_released','released','refunded');

-- ============================================================================
-- ÉTAPE 4 — Créer les nouvelles tables si elles n'existent pas
-- ============================================================================

-- sub_orders
create table if not exists public.sub_orders (
  id                    text primary key,
  order_id              text not null references public.orders(id) on delete cascade,
  seller_id             uuid references public.profiles(id) on delete set null,
  seller_name           text not null,
  seller_city           text,
  items                 jsonb not null default '[]',
  subtotal              integer not null,
  shipping              integer not null default 0,
  commission            integer not null default 0,
  seller_payout         integer not null,
  status                text not null default 'confirmed',
  handoff               jsonb,
  delivery_confirmed_at timestamptz,
  auto_confirmed        boolean default false,
  payout_released_at    timestamptz,
  refusal_reason        text,
  proof_url             text,
  courier_name          text,
  courier_phone         text,
  tracking_note         text,
  delivery_code         text not null check (length(delivery_code) = 4),
  created_at            timestamptz default now()
);

-- ============================================================================
-- ÉTAPE 5 — Migrer les commandes existantes → créer leurs sub_orders
-- ============================================================================
--
-- Chaque order sans sub_order reçoit 1 sub_order "KamerShop" couvrant la
-- commande entière. Les items sont vides (jsonb '[]') car l'ancien schéma
-- ne stockait pas les items dans une colonne jsonb sur orders.
-- Les détails produit sont dans les lignes de commande côté app.
--
-- NOTE : si votre ancien schéma avait une colonne `items` jsonb sur orders,
-- remplacez 'items = ''[]''' par 'items = o.items' dans le INSERT ci-dessous.

insert into public.sub_orders (
  id,
  order_id,
  seller_id,
  seller_name,
  items,
  subtotal,
  shipping,
  commission,
  seller_payout,
  status,
  delivery_code,
  created_at
)
select
  -- ID unique : SUB-<order_id sans CMD->-1
  'SUB-' || replace(o.id, 'CMD-', '') || '-1',
  o.id,
  null,                          -- pas de vendeur attitré → boutique KamerShop
  'KamerShop',
  '[]'::jsonb,                   -- items vides (à réconcilier si nécessaire)
  o.subtotal,
  o.shipping,
  0,                             -- pas de commission sur les anciennes commandes
  o.subtotal,                    -- payout = subtotal (pas de commission)
  -- Statut du sub_order = statut de la commande parente
  case o.status
    when 'delivered' then 'delivered'
    when 'cancelled' then 'cancelled'
    when 'refused'   then 'refused'
    when 'in_transit','out_for_delivery','picked_up','awaiting_pickup' then o.status
    else 'confirmed'
  end,
  -- Code de livraison aléatoire 4 chiffres
  lpad((1000 + floor(random() * 9000))::integer::text, 4, '0'),
  o.created_at
from public.orders o
where not exists (
  select 1 from public.sub_orders s where s.order_id = o.id
);

-- ============================================================================
-- ÉTAPE 6 — Créer les tables manquantes restantes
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

create table if not exists public.wallet_transactions (
  id                   uuid primary key default gen_random_uuid(),
  type                 text not null
    check (type in ('escrow_in','escrow_release','commission','refund','payout')),
  amount               integer not null check (amount >= 0),
  account              text not null,
  related_order_id     text references public.orders(id) on delete set null,
  related_sub_order_id text references public.sub_orders(id) on delete set null,
  external_ref         text,
  note                 text,
  created_at           timestamptz default now()
);

create table if not exists public.wishlists (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, product_id)
);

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

create table if not exists public.email_logs (
  id          uuid primary key default gen_random_uuid(),
  recipient   text not null,
  subject     text not null,
  body        text not null,
  link        text,
  status      text default 'queued'
    check (status in ('queued','sent','failed','bounced')),
  provider_id text,
  error       text,
  sent_at     timestamptz,
  created_at  timestamptz default now()
);

-- ============================================================================
-- ÉTAPE 7 — Mettre à jour shop_settings
-- ============================================================================

-- Ajouter les nouveaux paramètres si absents
alter table public.shop_settings
  add column if not exists admin_email           text    default 'yvovami@gmail.com',
  add column if not exists per_seller_shipping   integer default 1500,
  add column if not exists expedition_shipping   integer default 3500,
  add column if not exists per_seller_expedition integer default 2500,
  add column if not exists commission_rate       numeric(5,4) default 0.08;

-- ============================================================================
-- ÉTAPE 8 — Index
-- ============================================================================

create index if not exists sub_orders_order_idx  on public.sub_orders(order_id);
create index if not exists sub_orders_seller_idx on public.sub_orders(seller_id);
create index if not exists sub_orders_status_idx on public.sub_orders(status);

create index if not exists timeline_sub_order_idx on public.timeline_events(sub_order_id);
create index if not exists wallet_account_idx     on public.wallet_transactions(account);
create index if not exists wishlists_user_idx     on public.wishlists(user_id);
create index if not exists admin_notif_idx        on public.admin_notifications(read, created_at desc);
create index if not exists email_logs_status_idx  on public.email_logs(status);

-- ============================================================================
-- ÉTAPE 9 — Vue wallet_balances
-- ============================================================================

create or replace view public.wallet_balances as
  select
    account,
    sum(case when type = 'payout' then -amount else amount end) as balance,
    count(*)        as tx_count,
    max(created_at) as last_tx_at
  from public.wallet_transactions
  group by account;

-- ============================================================================
-- ÉTAPE 10 — Activer RLS sur les nouvelles tables
-- ============================================================================

alter table public.sub_orders          enable row level security;
alter table public.timeline_events     enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.wishlists           enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.email_logs          enable row level security;

commit;

-- ============================================================================
-- ÉTAPE 11 — Appliquer schema.sql pour les triggers, fonctions et policies RLS
-- ============================================================================
-- Après ce commit, exécutez supabase/schema.sql dans un nouvel onglet SQL.
-- Tout est idempotent (IF NOT EXISTS / OR REPLACE / DROP IF EXISTS).
-- Les triggers, policies RLS et le bucket Storage seront créés/mis à jour.

-- ============================================================================
-- VÉRIFICATIONS POST-MIGRATION
-- ============================================================================
-- Exécutez ces requêtes pour valider la migration :

-- 1. Toutes les commandes ont un sub_order
-- select count(*) as orders_sans_suborder
-- from public.orders o
-- where not exists (select 1 from public.sub_orders s where s.order_id = o.id);
-- → Doit retourner 0

-- 2. Aucun payment_method interdit
-- select id, payment_method from public.orders
-- where payment_method not in ('mobile_money','orange_money');
-- → Doit retourner 0 ligne

-- 3. Aucun statut invalide
-- select id, status from public.orders
-- where status not in (
--   'confirmed','awaiting_pickup','picked_up','in_transit',
--   'out_for_delivery','delivered_pending_confirmation','delivered',
--   'delivery_failed','refused','cancelled','disputed'
-- );
-- → Doit retourner 0 ligne

-- 4. Codes de livraison valides
-- select id from public.sub_orders
-- where length(delivery_code) != 4;
-- → Doit retourner 0 ligne

-- 5. Distribution des statuts
-- select status, count(*) from public.orders group by status order by count desc;
-- select status, count(*) from public.sub_orders group by status order by count desc;
