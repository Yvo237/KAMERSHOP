# 04 — Authentification et rôles

KamerShop gère **3 rôles** distincts, avec un flux spécifique pour les vendeurs (validation manuelle).

## Les rôles

| Rôle | Création | Connexion auto | Accès |
|------|----------|----------------|-------|
| **`admin`** | Manuelle (seed initial) | ✅ | Tout l'admin + tout le site client |
| **`client`** | Auto-inscription | ✅ | Catalogue + panier + commandes |
| **`seller`** | Auto-inscription (statut `pending`) | ❌ tant que non `active` | Espace vendeur + catalogue |

## Statuts vendeur

```
pending  → en attente de validation admin
active   → peut se connecter et publier des produits
rejected → demande refusée, ne peut plus se connecter
```

## Flux complet d'inscription vendeur

```
┌──────────┐      signup({ role:"seller" })      ┌────────────┐
│ Vendeur  │─────────────────────────────────────→│  supabase  │
│ (front)  │                                       │  (mock)    │
└──────────┘                                       └─────┬──────┘
     ↑                                                   │
     │ "Demande envoyée"                                 │ insert user
     │ retour à l'écran login                            │ sellerStatus="pending"
     │                                                   ↓
     │                                            ┌────────────┐
     │                                            │ addNotif() │
     │                                            │ sendEmail()│ → yvovami@gmail.com
     │                                            └─────┬──────┘
     │                                                   │
                                                         ↓
                                            ┌─────────────────────────┐
                                            │   Admin reçoit notif    │
                                            │   + email simulé        │
                                            │   onglet "Vendeurs"     │
                                            └──────────┬──────────────┘
                                                       │
                                                       ↓ approveSeller()
                                            ┌─────────────────────────┐
                                            │ sellerStatus="active"   │
                                            │ + sendEmail au vendeur  │
                                            └─────────────────────────┘
```

## Fichiers concernés

| Fichier | Rôle |
|---------|------|
| `src/lib/supabase.ts` | Mock client auth (signIn, signUp, signOut, getUser) |
| `src/components/auth/Login.tsx` | Page connexion + inscription (client/vendeur) |
| `src/data/store.ts` | Actions `approveSeller`, `rejectSeller`, `suspendSeller`, `sendEmail`, `addNotification` |
| `src/components/admin/SellerList.tsx` | UI admin de validation des demandes |
| `src/components/admin/NotificationsList.tsx` | Inbox des notifications admin |
| `src/components/admin/EmailsList.tsx` | Historique des emails déclenchés |
| `src/components/seller/SellerPage.tsx` | Page différenciée selon `sellerStatus` |

## Protection des routes

Dans `App.tsx`, un `useEffect` redirige automatiquement si l'utilisateur n'a pas le rôle requis :

```ts
useEffect(() => {
  if (page === "admin" && user?.role !== "admin") {
    setPage(user ? "shop" : "login");
  }
  if (page === "seller" && user?.role !== "seller") {
    setPage(user ? "shop" : "login");
  }
}, [page, user]);
```

Le panier (`CartSidebar`) bloque aussi le checkout si l'utilisateur n'est pas connecté :

```tsx
const handleCheckoutClick = () => {
  if (!user) {
    close();
    onRequireLogin();   // → ouvre la page login
  } else {
    onCheckout();
  }
};
```

## Compte admin de démo

```
Email    : admin@kamershop.cm
Password : admin123
```

⚠️ **En production**, supprimez ce compte par défaut. Voir [07-SUPABASE-MIGRATION](./07-SUPABASE-MIGRATION.md) pour la stratégie de création d'admins via Supabase.

## Sécurité en production

Le mock `supabase.ts` est **uniquement pour la démo**. En production avec Supabase réel :

1. Les mots de passe sont hashés (bcrypt) par Supabase Auth, jamais visibles côté front.
2. Les sessions utilisent un **JWT** stocké dans `localStorage` par le SDK Supabase.
3. Les **Row Level Security (RLS)** PostgreSQL filtrent les données au niveau de la base — voir `supabase/schema.sql`.
4. Le rôle `admin` doit être stocké dans la table `profiles` et **non** dans le JWT (modifiable côté serveur uniquement).

## Migration des comptes de la démo vers Supabase

Si vous avez créé des comptes en mode démo et voulez migrer :

```js
// dans la console du navigateur :
const users = JSON.parse(localStorage.getItem("kamershop_users") || "[]");
console.log(JSON.stringify(users, null, 2));
```

Puis ré-injectez-les via le dashboard Supabase ou un script Node + service_role key.

## Ajouter un nouveau rôle

Exemple : un rôle `moderator` qui peut modifier les commandes mais pas les produits.

1. Étendre le type :
   ```ts
   export type UserRole = "admin" | "client" | "seller" | "moderator";
   ```
2. Adapter `supabase.ts` (ajout dans `signUp` ou seed).
3. Adapter `App.tsx` (logique de redirection).
4. Filtrer les actions dans l'admin :
   ```tsx
   {user?.role === "admin" && <ProductForm />}
   {(user?.role === "admin" || user?.role === "moderator") && <OrderList />}
   ```
5. Adapter les **policies SQL** (`supabase/schema.sql`).
