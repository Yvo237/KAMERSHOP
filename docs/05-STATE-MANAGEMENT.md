# 05 — Gestion de l'état (Zustand)

Le store unique se trouve dans [`src/data/store.ts`](../src/data/store.ts) et expose tout l'état applicatif.

## Pourquoi Zustand ?

- **Léger** (~3 Ko gzip) vs Redux Toolkit (~25 Ko+)
- **API minimaliste** : pas de boilerplate (`createSlice`, `dispatch`, etc.)
- **Persistance triviale** via le middleware `persist`
- **Sélecteurs atomiques** pour éviter les re-rendus inutiles

## Structure du store

Le store est organisé en **sections fonctionnelles** :

```ts
interface StoreState {
  // Catalogue
  products, addProduct, updateProduct, removeProduct

  // Panier
  cart, cartOpen, openCart, closeCart, addToCart, removeFromCart,
  updateQty, clearCart, cartTotal(), cartCount()

  // Commandes
  orders, addOrder, updateOrderStatus

  // Authentification (synchronisée avec supabase mock)
  currentUser, setCurrentUser

  // Utilisateurs et validation vendeur
  users, refreshUsers, approveSeller, rejectSeller, suspendSeller

  // Notifications admin
  notifications, addNotification, markNotificationRead,
  markAllNotificationsRead, unreadCount()

  // Emails simulés
  emails, sendEmail

  // Configuration boutique
  settings, updateSettings

  // Préférences UI
  theme, language, setTheme, setLanguage

  // Gestion des données
  resetData, importData
}
```

## Utilisation dans un composant

### Sélecteur atomique (recommandé)
```tsx
import { useStore } from "../../data/store";

function MyComponent() {
  const products = useStore((s) => s.products);
  const addToCart = useStore((s) => s.addToCart);
  // Re-render UNIQUEMENT si products ou addToCart changent
}
```

### Sélecteur dérivé
```tsx
const cartCount = useStore((s) => s.cartCount());
```

### ⚠️ À éviter

```tsx
// ❌ re-render à chaque changement du store, même non lié
const store = useStore();
```

### 🚨 Piège #1 : sélecteurs qui retournent un nouveau tableau / objet

C'est la cause principale de l'erreur React **#185 "Maximum update depth exceeded"** (boucle infinie).

```tsx
// ❌ MAUVAIS - chaque appel retourne un NOUVEAU tableau
const grouped = useStore((s) => s.cart.filter(/* ... */));
const grouped = useStore((s) => groupCartBySeller(s.cart));
const grouped = useStore((s) => s.cartGroupedBySeller());  // si la fn fait .map()
```

Pourquoi ça casse : Zustand compare le résultat du sélecteur avec `Object.is`. Comme `[1,2] !== [1,2]` (deux refs différentes), Zustand pense que l'état a changé → re-render → re-appel du sélecteur → nouveau tableau → re-render → 💥.

```tsx
// ✅ BON - on s'abonne à la primitive/référence et on dérive avec useMemo
const cart = useStore((s) => s.cart);          // s.cart : référence stable
const grouped = useMemo(() => groupCartBySeller(cart), [cart]);
```

```tsx
// ✅ BON aussi - useShallow de zustand pour comparaison superficielle
import { useShallow } from "zustand/react/shallow";
const grouped = useStore(useShallow((s) => groupCartBySeller(s.cart)));
```

**Règle simple** : si le sélecteur renvoie un **objet ou un tableau**, soit s'abonner aux primitives et dériver avec `useMemo`, soit utiliser `useShallow`.

Les sélecteurs qui retournent des **primitives** (number, string, boolean) sont sûrs :
```tsx
const cartCount = useStore((s) => s.cartCount());   // ✅ retourne un number
const total = useStore((s) => s.cartTotal());        // ✅ retourne un number
const open = useStore((s) => s.cartOpen);            // ✅ retourne un boolean
```

### 🚨 Piège #2 : helpers paramétrés du store

C'est une variante du piège #1 qui se cache mieux. Même si la fonction retourne une primitive, **si elle fait un `.filter()`, `.map()` ou `.reduce()` interne et qu'on l'appelle dans le sélecteur**, on tombe dans le même piège.

```tsx
// ❌ MAUVAIS - paraît OK car on appelle s.xxx() mais...
const reviews = useStore((s) => s.getProductReviews(productId));
// → la fn fait `s.reviews.filter().sort()` → nouveau tableau à chaque appel → boucle

const rating = useStore((s) => s.getProductRating(productId));
// → retourne `{ average, count }` (nouvel objet à chaque appel) → boucle
```

```tsx
// ✅ BON - s'abonner à la donnée stable, dériver avec useMemo
const allReviews = useStore((s) => s.reviews);
const reviews = useMemo(
  () => allReviews
    .filter((r) => r.productId === productId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
  [allReviews, productId],
);
```

**Conséquence pour le design du store** : nous avons **volontairement retiré** plusieurs helpers paramétrés (`getProductReviews`, `getProductRating`, `hasUserPurchased`, `isInWishlist`, `cartGroupedBySeller`, `cartShipping`) pour éviter que ce piège ne soit refait. Les composants doivent dériver eux-mêmes avec `useMemo`.

Si vous ajoutez un helper paramétré au store :
- Soit il retourne une **primitive directement** (pas de map/filter intermédiaire interne) → OK comme sélecteur
- Soit il sert d'**action ou de calcul ponctuel** appelé depuis un handler (`onClick`) → OK
- Sinon → préférer la dérivation côté composant avec `useMemo`

## Persistance

Le middleware `persist` sauvegarde une partie du state dans `localStorage` :

```ts
persist(
  (set, get) => ({ ... }),
  {
    name: "kamershop-store",
    partialize: (s) => ({
      products: s.products,
      orders: s.orders,
      settings: s.settings,
      cart: s.cart,
      notifications: s.notifications,
      emails: s.emails,
    }),
  }
)
```

**Ne sont PAS persistés** (intentionnellement) :
- `currentUser` — géré séparément par `supabase.auth`
- `users` — synchronisé depuis le mock supabase
- `cartOpen` — état UI éphémère
- `theme`, `language` — stockés dans des clés `localStorage` dédiées (`kamershop_theme`, `kamershop_lang`) pour disponibilité immédiate au boot

## Hydratation initiale (boot)

Dans `src/main.tsx` et `src/App.tsx`, plusieurs hydratations ont lieu :

```ts
// main.tsx — applique le thème AVANT le premier paint
const theme = useStore.getState().theme;
if (theme === "dark") document.documentElement.classList.add("dark");

// App.tsx — restaure la session utilisateur
useEffect(() => {
  const u = supabase.auth.getUser();
  if (u) setUser(u);
  refreshUsers();
}, []);
```

## Pattern : modifier l'état hors React

Zustand permet d'accéder au store sans hook :

```ts
import { useStore } from "../../data/store";

// Dans un handler global, un service API, etc.
useStore.getState().addOrder({ ... });
const products = useStore.getState().products;
```

Utile pour :
- Wrappers API (`src/api/client.ts`)
- Logique de paiement post-redirect
- Tests

## Cas d'usage : ajout au panier

```ts
addToCart: (product, qty = 1) => {
  const existing = get().cart.find((c) => c.product.id === product.id);
  if (existing) {
    // Mise à jour de la quantité existante
    set({
      cart: get().cart.map((c) =>
        c.product.id === product.id
          ? { ...c, quantity: Math.min(c.quantity + qty, product.stock) }
          : c
      ),
    });
  } else {
    // Nouvel article
    set({ cart: [...get().cart, { product, quantity: qty }] });
  }
  set({ cartOpen: true });  // ouvre automatiquement le panier
}
```

Note : on respecte le **stock disponible** (`Math.min(..., product.stock)`).

## Cas d'usage : approuver un vendeur (avec side-effects)

```ts
approveSeller: (id) => {
  // 1. Mise à jour côté "BDD" mock
  supabase.auth._updateUser(id, { sellerStatus: "active" });

  // 2. Side effect : email + synchronisation de currentUser
  const user = supabase.auth._listAll().find((u) => u.id === id);
  if (user) {
    get().sendEmail({
      to: user.email,
      subject: "...",
      body: "..."
    });
    const cu = get().currentUser;
    if (cu?.id === id) {
      set({ currentUser: { ...cu, sellerStatus: "active" } });
    }
  }

  // 3. Refresh de la liste users
  get().refreshUsers();
}
```

## Debug

Dans la console navigateur :

```js
// Voir l'état complet
useStore.getState()

// Forcer un reset
useStore.getState().resetData()

// Voir le localStorage
JSON.parse(localStorage.getItem("kamershop-store"))

// Tout effacer
localStorage.clear()
```

## Migration future

Si l'application grossit beaucoup, plusieurs options :
- **Slices Zustand** : découper le store en plusieurs hooks (`useCartStore`, `useAuthStore`…)
- **React Query / TanStack Query** : pour la couche serveur (cache HTTP)
- **Garder Zustand uniquement pour l'UI**, externaliser les données vers TanStack Query

Voir [10-ROADMAP](./10-ROADMAP.md) pour les évolutions prévues.
