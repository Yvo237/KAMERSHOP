# 12 — Escrow et workflow de livraison

Ce document décrit le **système de confiance** mis en place pour résoudre le problème classique des marketplaces : comment garantir au client qu'il recevra son produit, et au vendeur qu'il sera payé, lorsque les deux ne se connaissent pas et sont parfois dans des villes différentes.

## Le problème (contexte camerounais)

| Acteur | Sa peur | Sa réalité |
|--------|---------|------------|
| **Client** | "Je paie d'avance → je ne reçois rien" | A souvent été arnaqué sur réseaux sociaux → veut payer à la livraison |
| **Vendeur** | "J'expédie ma marchandise (5 000 - 500 000 FCFA) sans garantie d'être payé" | Préfère exiger un paiement Mobile Money avant expédition |
| **KamerShop** | Doit rassurer les deux sans porter le risque | Doit garantir aux deux côtés |

Sans système de confiance, le e-commerce reste bloqué à ~5 % des achats au Cameroun.

## La solution : **Escrow (séquestre)**

KamerShop fait office de **tiers de confiance** : l'argent reste bloqué dans son wallet jusqu'à confirmation de la livraison par le client.

```
1. Client paie       → argent dans wallet KamerShop (escrow)
2. Vendeur expédie   → sachant que l'argent est sécurisé
3. Client reçoit     → vérifie le produit (3 min)
   ├─ OK   → saisit code à 4 chiffres → argent libéré au vendeur
   └─ KO   → refuse → remboursé, vendeur récupère son colis
4. Si litige         → KamerShop arbitre avec preuves
```

## Composants techniques

### Types métier (`src/data/types.ts`)

- **`PaymentStatus`** — état du paiement global :
  `awaiting_payment` → `in_escrow` → `partially_released` → `released` (ou `refunded`)
- **`OrderStatus`** — 12 statuts logistiques couvrant tout le pipeline
- **`SubOrder.deliveryCode`** — code 4 chiffres généré à la commande, vérifié à la livraison
- **`SubOrder.timeline`** — audit trail complet de chaque transition
- **`WalletTransaction`** — chaque mouvement financier est tracé (escrow_in, escrow_release, commission, refund, payout)

### Helpers (`src/data/orderUtils.ts`)

| Fonction | Rôle |
|----------|------|
| `generateDeliveryCode()` | Code à 4 chiffres (1000-9999) lisible par téléphone |
| `allowedTransitions(current, by)` | Définit qui peut faire quoi (RBAC métier) |
| `STATUS_LABEL_KEY` / `STATUS_COLOR` | Mapping pour l'UI |
| `computeGlobalStatus` | Statut Order = "moins avancé" des sub-orders |
| `recomputeOrderTotals` | Recalcul après annulation/refus |

### Actions store (`src/data/store.ts`)

- **`addOrder`** — au moment du checkout :
  - Si paiement prépayé (MM/Orange/carte) → statut `confirmed`, transaction `escrow_in` au wallet KamerShop
  - Si cash → statut `pending`, paiement collecté à la livraison
  - Génère le code de livraison pour chaque sub-order
  - Envoie email au client (avec ses codes !) + email à chaque vendeur

- **`transitionSubOrder(orderId, subId, newStatus, by, options)`** — fonction centrale :
  - Vérifie que la transition est autorisée (`allowedTransitions`)
  - Crée un `TimelineEvent`
  - Déclenche les side-effects financiers :
    - `delivered_pending_confirmation` + cash → `escrow_in` (le livreur a encaissé)
    - `delivered` → `escrow_release` (vendeur crédité) + `commission` (KamerShop)
    - `refused` / `cancelled` → `refund` + restitution stock
  - Met à jour le `paymentStatus` global de la commande
  - Envoie emails/notifs aux bonnes personnes

- **`confirmDelivery(orderId, subId, code)`** — le client valide :
  - Vérifie le code à 4 chiffres
  - Si OK → transition vers `delivered` → cascade financière

## Workflow de livraison (12 statuts)

```
                  ┌─────────────────┐
                  │ pending         │  (cash uniquement, en attente paiement)
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │ confirmed       │  ◄── paiement reçu, escrow OK
                  └────────┬────────┘      vendeur notifié
                           │
                  Vendeur prépare le colis
                           ↓
                  ┌─────────────────┐
                  │ awaiting_pickup │  ◄── vendeur a cliqué "Colis prêt"
                  └────────┬────────┘
                           │
                  Livreur récupère
                           ↓
                  ┌─────────────────┐
                  │ picked_up       │
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │ in_transit      │  (transport inter-villes)
                  └────────┬────────┘
                           ↓
                  ┌──────────────────┐
                  │ out_for_delivery │  (en tournée de livraison locale)
                  └────────┬─────────┘
                           ↓
              ┌────────────┴────────────┐
              ↓                          ↓
   ┌──────────────────────┐   ┌─────────────────┐
   │ delivered_pending_   │   │ delivery_failed │  (client absent...)
   │ confirmation         │   └────────┬────────┘
   └────────┬─────────────┘            │
            │                          ↓
   Client vérifie + saisit code   retry pickup OU refund
            ↓
   ┌────────┴────────┐
   ↓                  ↓
┌──────────┐    ┌──────────┐    ┌──────────┐
│delivered │    │ refused  │    │ disputed │
│ ✓ payout │    │ + refund │    │ → admin  │
└──────────┘    └──────────┘    └──────────┘

Branche : * → cancelled (avant expédition uniquement) → refund
```

## Matrice des permissions

Qui peut déclencher quoi (`allowedTransitions`) :

| Transition | Vendeur | Livreur | Client | Admin |
|-----------|---------|---------|--------|-------|
| `confirmed` → `awaiting_pickup` | ✅ | — | — | ✅ |
| `confirmed` → `cancelled` | ✅ | — | — | ✅ |
| `awaiting_pickup` → `picked_up` | — | ✅ | — | ✅ |
| `picked_up` → `in_transit` | — | ✅ | — | ✅ |
| `in_transit` → `out_for_delivery` | — | ✅ | — | ✅ |
| `out_for_delivery` → `delivered_pending_confirmation` | — | ✅ | — | ✅ |
| `out_for_delivery` → `delivery_failed` | — | ✅ | — | ✅ |
| `delivered_pending_confirmation` → `delivered` | — | — | ✅ (code) | ✅ |
| `delivered_pending_confirmation` → `refused` | — | — | ✅ | ✅ |
| `delivered_pending_confirmation` → `disputed` | — | — | ✅ | ✅ |
| `delivery_failed` → `awaiting_pickup` (retry) | ✅ | — | — | ✅ |

**L'admin a tous les droits** (super-arbitre).

## Side-effects financiers

Chaque transition critique génère une `WalletTransaction` :

| Transition | Type | Compte crédité | Montant |
|-----------|------|----------------|---------|
| Paiement prépayé (signup commande) | `escrow_in` | `kamershop` | total commande |
| Cash : `out_for_delivery` → `delivered_pending_confirmation` | `escrow_in` | `kamershop` | total commande |
| `*` → `delivered` (par sub-order) | `escrow_release` | `seller:<id>` | sellerPayout |
| `*` → `delivered` (par sub-order) | `commission` | `kamershop` | commission |
| `*` → `refused` ou `cancelled` | `refund` | `client:<userId>` | subtotal + shipping |
| Versement réel Mobile Money (futur) | `payout` | `seller:<id>` (débit) | balance |

## Composants UI

### Côté client

- **`MyOrdersPage`** — accessible depuis le menu utilisateur
  - Liste toutes les commandes du client
  - Pour chaque sub-order :
    - **Affiche le code à 4 chiffres en grand** (police monospace, lettrage XL)
    - Avertissement : "Communiquez ce code UNIQUEMENT après vérification"
    - Si `delivered_pending_confirmation` : bouton **"Confirmer la réception"** + champ code
    - Bouton secondaire **"Refuser le colis"** avec dialogue de raison
  - Timeline complet (collapsable)
  - Bandeau permanent "Argent sécurisé"

### Côté vendeur

- **`SellerOrders`** — onglet "Mes ventes" dans `SellerPage`
  - Filtrage par statut (actives, en attente, livrées...)
  - Bandeau permanent rassurant ("Argent sécurisé dans le séquestre")
  - **Actions contextuelles** selon le statut :
    - `confirmed` → bouton "Colis prêt pour ramassage" + "Annuler"
    - `awaiting_pickup` → infobox "En attente du livreur"
    - `in_transit` → infobox "En route"
    - `delivered_pending_confirmation` → "Attente confirmation client"
    - `delivered` → "Versement sous 48h"
  - Affichage du **payout net** (après commission)
  - Timeline détaillé

### Côté admin

- **`OrderList`** revisité
  - Filtres incluant `active`, `disputed`, et tous les statuts
  - Badge **`disputedCount`** en tête si litiges
  - Vue détaillée d'une commande avec :
    - Bandeau escrow (état du paiement)
    - Code de livraison **visible** (pour le service client)
    - Boutons d'actions courrier/admin (super-pouvoirs)
    - Timeline complet par sub-order
- **`WalletView`** — nouvel onglet
  - 4 grandes stats : argent en séquestre, commissions, total encaissé, total remboursé
  - Carte gradient "Solde KamerShop"
  - Liste des **soldes vendeurs** (à verser via Mobile Money)
  - Historique complet des transactions financières, filtrable par type

## Anti-patterns évités

- ❌ **Pas de paiement direct vendeur** : si le client paie le vendeur directement, KamerShop perd toute capacité de garantie
- ❌ **Pas de statut global modifié par le vendeur** : il ne peut toucher qu'à ses propres sub-orders
- ❌ **Pas de confirmation automatique après X jours** dans cette version (à ajouter en roadmap pour éviter les blocages)

## Cas particuliers

### Paiement cash à la livraison
- Statut initial : `pending` (vs `confirmed` pour les prépayés)
- L'escrow n'est crédité qu'à l'instant `delivered_pending_confirmation`
- Le vendeur est notifié dès la commande mais sait que l'argent n'est pas encore en séquestre
- Si le client refuse à la livraison alors qu'il n'a pas encore payé : pas de `refund` à émettre

### Refus client
- Stock restitué automatiquement
- Email au vendeur l'informant
- Une note (`refusalReason`) est obligatoire
- Le colis doit physiquement remonter chez le vendeur (logique terrain à coordonner)

### Litige (`disputed`)
- Le client coche "Signaler un problème" plutôt que "Refuser"
- Notification rouge à l'admin
- Argent reste bloqué en séquestre tant que l'arbitrage n'est pas tranché
- L'admin a accès à toutes les preuves (timeline, code utilisé ou non, photo si fournie)

### Annulation par le vendeur
- Possible uniquement avant `awaiting_pickup` (pas de marchandise expédiée)
- Une raison est exigée
- Remboursement total au client + restitution stock

## Étapes futures (roadmap)

- [ ] **Versements automatiques** : cron hebdomadaire qui crée des `payout` pour tous les vendeurs avec balance > seuil
- [ ] **Intégration MTN MoMo API** pour les versements réels
- [ ] **Confirmation automatique** après 7 jours sans action client (anti-blocage)
- [ ] **Upload de photo** lors du refus (preuve)
- [ ] **Géolocalisation** du livreur en temps réel
- [ ] **App livreur** dédiée (PWA mobile)
- [ ] **SMS** au lieu d'email pour les codes (taux d'ouverture 99% au CM)
- [ ] **Assurance** pour les colis > 200 000 FCFA (partenariat assureur)

## Mise en garde production

Le système actuel **simule** :
- Le wallet (en localStorage)
- Les transactions (pas de vrai Mobile Money)
- Les emails (table `emails[]`)
- Les acteurs `courier` (l'admin joue ce rôle dans l'UI)

Pour passer en production :
1. **Wallet réel** : table `wallet_transactions` Postgres + triggers Supabase
2. **Mobile Money** : intégrer l'API MTN MoMo Disbursement (KYC commerçant nécessaire)
3. **Emails** : remplacer par Resend / SendGrid via Edge Function
4. **App livreur** : créer une interface dédiée (PWA) ou WhatsApp Business bot
5. **Audit financier** : exports comptables PDF + intégration Sage / QuickBooks

## Modélisation SQL (extrait)

À ajouter dans `supabase/schema.sql` :

```sql
create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in
    ('escrow_in','escrow_release','commission','refund','payout')),
  amount integer not null check (amount >= 0),
  account text not null,
  related_order_id uuid references orders(id),
  related_sub_order_id text references sub_orders(id),
  note text,
  created_at timestamptz default now()
);

create index wallet_account_idx on wallet_transactions(account);

-- Vue : solde par compte
create view wallet_balances as
  select
    account,
    sum(case when type = 'payout' then -amount else amount end) as balance
  from wallet_transactions
  group by account;

-- RLS
alter table wallet_transactions enable row level security;
create policy "Admin sees all wallet" on wallet_transactions
  for select using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );
create policy "Seller sees own wallet" on wallet_transactions
  for select using (
    account = 'seller:' || auth.uid()::text
  );
```
