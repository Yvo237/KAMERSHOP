# 01 — Architecture

## Vue d'ensemble

KamerShop est une **Single Page Application** (SPA) React entièrement front-end, conçue pour fonctionner :
- **En mode démo** : 100% front, données persistées dans `localStorage` via Zustand.
- **En production** : couplée à un backend Supabase (PostgreSQL + Auth + Storage) — voir [07-SUPABASE-MIGRATION](./07-SUPABASE-MIGRATION.md).

```
┌───────────────────────────────────────────────────────────┐
│                       Browser (SPA)                       │
│  ┌─────────────────────────────────────────────────────┐  │
│  │                    React 19 + TS                    │  │
│  │  ┌───────────┐  ┌──────────┐  ┌─────────────────┐   │  │
│  │  │   Pages   │→ │  Store   │→ │   API client    │   │  │
│  │  │ (App.tsx) │  │ (Zustand)│  │  (lib/supabase) │   │  │
│  │  └───────────┘  └──────────┘  └─────────────────┘   │  │
│  │       ↑              ↑                ↓             │  │
│  │       │           localStorage     (HTTP)           │  │
│  │  Tailwind v4      (persist)           ↓             │  │
│  └─────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┬──┘
                                                         │
                                                  (production)
                                                         ↓
                                          ┌─────────────────────────┐
                                          │     Supabase Cloud      │
                                          │  Postgres + Auth + RLS  │
                                          │       + Storage         │
                                          └─────────────────────────┘
```

## Pourquoi cette stack ?

| Choix | Justification |
|-------|---------------|
| **React 19 + Vite 7** | Outillage moderne, démarrage instantané, HMR rapide, build optimisé. |
| **TypeScript** | Sécurité de typage sur un projet à plusieurs rôles métier (client / vendeur / admin). |
| **Tailwind 4** | Itération design rapide, support natif du dark mode via `@custom-variant`. |
| **Zustand** | Bien plus léger que Redux, API minimaliste, persistance triviale via middleware. |
| **i18next** | Standard de facto pour FR/EN, gestion des pluriels et interpolations. |
| **lucide-react** | Set d'icônes cohérent, tree-shakeable, sans dépendance à des emojis. |
| **Single-file build** | `vite-plugin-singlefile` produit un `dist/index.html` autonome, idéal pour démos et déploiements basiques. |

## Schéma des données (domaine métier)

Tous les types sont définis dans [`src/data/types.ts`](../src/data/types.ts).

### User
```ts
{
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "client" | "seller";
  sellerStatus?: "pending" | "active" | "rejected";  // seller only
  shopName?: string;                                  // seller only
  phone?: string;
  createdAt: string;
}
```

### Product
```ts
{
  id: string;
  name: string;
  description: string;
  price: number;          // en FCFA
  oldPrice?: number;      // prix barré (promo)
  category: Category;     // electronics, fashion, home, beauty, food, sport, kids
  image: string;          // nom d'icône lucide (fallback)
  images?: string[];      // data URLs base64 (ou URLs Supabase Storage en prod)
  stock: number;
  featured?: boolean;
  sellerId?: string;      // référence au vendeur
  sellerName?: string;
  createdAt: string;
}
```

### Order
```ts
{
  id: string;             // ex: CMD-lh1k2m3-x4y5z
  userId: string;
  customer: { fullName, phone, email?, address, city, notes? };
  items: CartItem[];      // Product + quantity
  subtotal, shipping, total: number;
  paymentMethod: "cash" | "mobile_money" | "orange_money" | "card";
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  createdAt: string;
}
```

### AdminNotification & EmailLog

Simulent un système de notifs et un mailer côté admin. En prod, à remplacer par Supabase Realtime + un service email (Resend, SendGrid…).

## Flux principaux

### 1. Achat
1. L'utilisateur ajoute des produits au `cart` du store.
2. Clic sur "Commander" dans `CartSidebar` → si pas connecté, redirige vers `Login`.
3. Une fois connecté, `ChexkoutForm` collecte adresse + paiement.
4. `addOrder()` du store : crée l'`Order`, décrémente le stock, ajoute une notification admin.
5. Un lien WhatsApp pré-rempli est généré pour confirmation.

### 2. Inscription vendeur
1. Sur la page `Login`, l'utilisateur choisit le rôle "Vendeur".
2. `supabase.auth.signUp` crée le compte en `sellerStatus: "pending"` et **ne le connecte pas**.
3. Une notification admin et un email sont générés (cf. `addNotification` + `sendEmail`).
4. L'admin valide depuis l'onglet "Vendeurs" → `approveSeller()` met le statut à `"active"` et envoie un email au vendeur.
5. Le vendeur peut désormais se connecter et accéder à son `SellerPage`.

### 3. Upload de produit
1. Le vendeur clique "Ajouter un produit" dans `SellerPage`.
2. `ProductForm` s'ouvre avec `ImageUploader`.
3. Chaque image est **compressée côté navigateur** (`utils/imageUtils.ts`) : max 800px, JPEG q=0.82.
4. Les images sont stockées en **base64** dans `product.images[]`.
5. La première image est la "principale" (drag & drop pour réorganiser).
6. À l'enregistrement, le produit est attaché au `sellerId`.

## Diagramme de routage (page-state)

KamerShop n'utilise **pas de router** (pas de `react-router`). La navigation est gérée par un state local dans `App.tsx` :

```ts
type Page = "shop" | "admin" | "login" | "seller" | "faq" | "terms";
const [page, setPage] = useState<Page>("shop");
```

Cette approche est intentionnelle : elle réduit le bundle et convient au mode single-file. Si vous avez besoin d'URLs réelles, partagez ce diagramme avec le développeur qui ajoutera React Router (voir [10-ROADMAP](./10-ROADMAP.md)).

## Performance

- Bundle final : ~140 Ko gzip (single-file)
- Pas de SSR : ciblage SPA pure.
- Images lazy-loadées via `<img loading="lazy">`.
- Compression images côté client pour éviter des payloads lourds.

## Sécurité (résumé)

| Couche | Mécanisme |
|--------|-----------|
| Auth | Mock localStorage en démo, **JWT Supabase** en prod |
| Données | RLS PostgreSQL strict (cf. [`supabase/schema.sql`](../supabase/schema.sql)) |
| Inputs | Validation côté form + types stricts |
| Images | Compression + validation type/taille |
| XSS | React échappe par défaut, pas de `dangerouslySetInnerHTML` |
| Secrets | `.env` + variables `VITE_*` (préfixe obligatoire pour Vite) |
