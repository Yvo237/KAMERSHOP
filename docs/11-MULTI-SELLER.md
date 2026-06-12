# 11 — Marketplace multi-vendeurs

Ce document explique le **pattern de découpage des commandes par vendeur** (sub-orders) — le cœur du modèle marketplace de KamerShop.

## Problème résolu

Sur une marketplace, un panier client peut contenir des produits provenant de **plusieurs vendeurs**. Sans découpage, on aurait :

❌ Une commande monolithique → chaque vendeur ne sait pas ce qu'il doit expédier
❌ Impossible de calculer les commissions / payouts par vendeur
❌ Statut unique → impossible que A ait livré pendant que B est en attente
❌ Pas de notification ciblée au vendeur concerné
❌ Annulation partielle impossible

## Solution adoptée : `Order` + N `SubOrder`

```
Order (CMD-xxx)                                      ← visible CLIENT, 1 paiement
│
├── customer (adresse, téléphone, etc.)
├── total = sum(subtotals + shippings)
├── status = computeGlobalStatus(subOrders)
│
└── subOrders[]
    ├── SubOrder (SUB-xxx-1)                        ← visible VENDEUR A
    │   ├── sellerId, sellerName
    │   ├── items (produits du vendeur A)
    │   ├── subtotal, shipping
    │   ├── commission (8%), sellerPayout
    │   └── status: pending → confirmed → shipped → delivered
    │
    ├── SubOrder (SUB-xxx-2)                        ← visible VENDEUR B
    │   └── ...
    │
    └── SubOrder (SUB-xxx-3)                        ← KamerShop (boutique principale)
        └── commission = 0
```

## Types TypeScript

```ts
// src/data/types.ts
export interface SubOrder {
  id: string;
  orderId: string;            // référence parent
  sellerId: string;           // "kamershop" si admin
  sellerName: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;           // calculé par vendeur
  commission: number;
  sellerPayout: number;       // subtotal - commission
  status: OrderStatus;        // indépendant par vendeur
  trackingNote?: string;
}

export interface Order {
  id: string;
  userId: string;
  customer: { ... };
  items: CartItem[];          // concaténation à plat (pour récap)
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;        // CALCULÉ depuis subOrders
  subOrders: SubOrder[];      // 👈 LA donnée structurante
  createdAt: string;
}
```

## Helpers métier — `src/data/orderUtils.ts`

### `groupCartBySeller(cart)`
Regroupe les `CartItem` par `sellerId`. Les produits sans vendeur sont attribués au pseudo-vendeur `"kamershop"`.

```ts
const groups = groupCartBySeller(cart);
// [
//   { sellerId: "u-abc", sellerName: "Boutique de Yvo", items: [...], subtotal: 47500 },
//   { sellerId: "kamershop", sellerName: "KamerShop", items: [...], subtotal: 22500 }
// ]
```

### `computeGroupShipping(group, index, settings)`
Calcule les frais de livraison **par vendeur** :
- 1er vendeur (`index === 0`) : `settings.defaultShipping` (ex: 2000 FCFA)
- vendeurs suivants : `settings.perSellerShipping` (ex: 1500 FCFA)
- **OFFERT** si `group.subtotal >= settings.freeShippingThreshold`

Cette logique est volontairement **pro-vendeur** : chaque vendeur peut "gagner" la livraison gratuite indépendamment.

### `buildSubOrders(cart, orderId, settings)`
Construit les `SubOrder[]` complets avec calculs. C'est appelé par `addOrder()` du store.

```ts
const subOrders = buildSubOrders(cart, "CMD-abc", settings);
```

### `computeGlobalStatus(subOrders)`
Calcule le statut global d'une `Order` :
| Sous-statuts | Statut global |
|--------------|----------------|
| Tous `cancelled` | `cancelled` |
| Tous `delivered` (ignorant cancelled) | `delivered` |
| Tous `shipped` ou `delivered` | `shipped` |
| Tous `confirmed`, `shipped` ou `delivered` | `confirmed` |
| Sinon | `pending` |

### `recomputeOrderTotals(order)`
Recalcule subtotal / shipping / total à partir des sub-orders **non annulés**. Appelé après chaque update de statut.

## Flux complet d'une commande multi-vendeurs

```
1. Client met dans son panier :
   - Smartphone (vendeur A)
   - Robe pagne (vendeur B)
   - Café (vendeur A)

2. CartSidebar affiche :
   [Vendeur A]
     - Smartphone × 1
     - Café × 2
   [Vendeur B]
     - Robe pagne × 1
   + bandeau "Votre commande sera répartie entre 2 vendeurs"

3. Checkout étape 2 — Récap regroupé :
   ┌─ Vendu par Vendeur A ─────────┐
   │ Smartphone × 1   145 000      │
   │ Café × 2          11 000      │
   │ Livraison         offerte     │
   └───────────────────────────────┘
   ┌─ Vendu par Vendeur B ─────────┐
   │ Robe pagne × 1    22 500      │
   │ Livraison          1 500      │
   └───────────────────────────────┘
   Total : 180 000 FCFA

4. addOrder() crée :
   - 1 Order (CMD-xxx)
   - 2 SubOrder (SUB-xxx-1 vendeur A, SUB-xxx-2 vendeur B)
   - 2 notifications admin
   - 2 emails simulés (un par vendeur)
   - décrémente le stock

5. Côté Vendeur A — onglet "Mes ventes" :
   Voit UNIQUEMENT le SUB-xxx-1
   Actions rapides : Confirmer → Marquer expédié → Marquer livré → Annuler

6. Côté Admin — détail commande :
   Voit la commande globale + les 2 sub-orders avec leurs statuts indépendants
   Peut modifier chaque sub-order OU forcer un statut global (cascade)

7. Statut global calculé en live :
   Vendeur A: shipped + Vendeur B: pending  →  Order status = "pending"
   Vendeur A: delivered + Vendeur B: delivered  →  Order status = "delivered"
```

## Paramètres admin

Dans **Paramètres admin → Informations générales** :

| Champ | Description | Valeur par défaut |
|-------|-------------|-------------------|
| `defaultShipping` | Frais de livraison du 1er vendeur | 2 000 FCFA |
| `perSellerShipping` | Frais pour chaque vendeur supplémentaire | 1 500 FCFA |
| `freeShippingThreshold` | Sous-total/vendeur ouvrant droit à la livraison gratuite | 50 000 FCFA |
| `commissionRate` | Taux de commission KamerShop sur les ventes vendeurs | 0.08 (8%) |

## Notifications & emails

À chaque création de commande, le store :

1. **Notification admin** (pour traçabilité globale)
2. **Pour chaque sub-order** dont `sellerId !== "kamershop"` :
   - Notification interne (visible dans admin)
   - Email simulé au vendeur (table `emails[]`)

En production, le `sendEmail` doit être remplacé par un vrai service (Resend + Edge Function) — voir [07-SUPABASE-MIGRATION](./07-SUPABASE-MIGRATION.md).

## Composants impactés

| Composant | Changement |
|-----------|------------|
| `CartSidebar` | Affichage **groupé par vendeur** si > 1 vendeur, bandeau info, frais répartis |
| `ChexkoutForm` | Récap étape 2 **groupé** + badge "N vendeurs" |
| `OrderList` (admin) | Affiche les sub-orders détaillés + statut indépendant + commission/payout |
| `SellerOrders` (nouveau) | Le vendeur voit UNIQUEMENT ses sub-orders, avec actions rapides |
| `SellerPage` | Tabs "Produits" / "Mes ventes" |
| `Dashboard` (admin) | Inchangé (le total reste pertinent) |
| `AdminSettings` | 2 nouveaux champs : `perSellerShipping`, `commissionRate` |

## Cas particuliers

### Boutique principale (admin)
Les produits **sans** `sellerId` sont rattachés à `"kamershop"` :
- **Aucune commission** (`commission = 0`)
- `sellerPayout = subtotal`
- Géré directement par l'admin dans `OrderList`

### Annulation partielle
Le vendeur A peut annuler son sub-order :
- `recomputeOrderTotals` recalcule `subtotal`/`shipping`/`total` de l'Order parent en **excluant** les sub-orders annulés
- Le `status` global devient cohérent (ex: si A annule mais B livré → global = `delivered`)
- **À implémenter en prod** : remboursement partiel client (logique business à définir)

### Boutique multi-villes
Aucune logique spécifique pour le moment : on suppose que chaque vendeur expédie depuis sa propre ville. Pour des frais de livraison **par ville**, étendre `ShopSettings` avec une grille tarifaire.

## Migration des données existantes

Si vous avez des commandes créées AVANT cette refonte (sans `subOrders`), elles seront **incohérentes**. Pour les migrer :

```js
// Console navigateur
const store = JSON.parse(localStorage.getItem("kamershop-store"));
store.state.orders = store.state.orders.map((o) => {
  if (o.subOrders) return o;   // déjà migrée
  // Tout en 1 sub-order "kamershop"
  return {
    ...o,
    subOrders: [{
      id: `SUB-${o.id.replace("CMD-", "")}-1`,
      orderId: o.id,
      sellerId: "kamershop",
      sellerName: "KamerShop",
      items: o.items,
      subtotal: o.subtotal,
      shipping: o.shipping,
      commission: 0,
      sellerPayout: o.subtotal,
      status: o.status,
    }],
  };
});
localStorage.setItem("kamershop-store", JSON.stringify(store));
location.reload();
```

Ou plus simple : **Paramètres admin → Réinitialiser les données**.

## Évolutions à prévoir (cf. ROADMAP)

- [ ] Vraie page **"Mes commandes"** côté client (avec suivi des sub-orders)
- [ ] **Tracking number** par sub-order (champ `trackingNote` déjà prévu)
- [ ] **Versement automatique** Mobile Money aux vendeurs (cron hebdomadaire)
- [ ] **Litiges** : système de réclamation par sub-order
- [ ] **Avis** par vendeur et par produit
- [ ] **Réservation de stock** pendant le checkout (pas de surbooking)

## Modélisation SQL (Supabase)

Pour la migration production, ajouter au [schema.sql](../supabase/schema.sql) :

```sql
create table if not exists public.sub_orders (
  id text primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  seller_id uuid references public.profiles(id) on delete set null,
  seller_name text not null,
  items jsonb not null,
  subtotal integer not null,
  shipping integer not null default 0,
  commission integer not null default 0,
  seller_payout integer not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  tracking_note text,
  created_at timestamptz default now()
);

create index sub_orders_seller_idx on public.sub_orders(seller_id);
create index sub_orders_order_idx on public.sub_orders(order_id);

alter table public.sub_orders enable row level security;

-- Le vendeur voit ses propres sub-orders
create policy "Seller reads own sub_orders" on public.sub_orders
  for select using (
    seller_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Le vendeur peut mettre à jour le statut de ses sub-orders
create policy "Seller updates own sub_orders" on public.sub_orders
  for update using (
    seller_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
```

Le trigger qui recalcule `orders.status` à partir des `sub_orders.status` peut être déplacé côté Postgres pour la cohérence transactionnelle.
