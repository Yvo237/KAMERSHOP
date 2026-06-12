# 03 — Guide développeur

Ce document décrit les **conventions de code**, les **patterns récurrents** et la **marche à suivre pour ajouter des fonctionnalités**.

## Conventions générales

### Nommage
- **Composants React** : PascalCase, un composant par fichier (`ProductCard.tsx`).
- **Hooks / utilitaires** : camelCase (`useStore`, `compressImage`).
- **Constantes** : SCREAMING_SNAKE_CASE pour les valeurs vraiment constantes (`CATEGORIES`).
- **Types** : PascalCase, suffixe explicite (`OrderStatus`, `FaqItem`).

### Imports
1. Bibliothèques externes (`react`, `lucide-react`…)
2. Modules du projet (`../../data/store`, `../ui/Header`)
3. Types (`import type { Product } from "..."`)

### Style
- Pas d'emojis dans le code TS/TSX. Toujours utiliser **lucide-react** ou `ProductIcon`.
- Pas de classes Tailwind concaténées à la main quand `cn()` peut être utilisé.
- Mode sombre **obligatoire** sur tout composant visible utilisateur : ajouter `dark:` pour chaque couleur.

## Helpers clés

### `cn()` — concaténation conditionnelle
```ts
import { cn } from "../../utils/cn";

<button className={cn(
  "px-4 py-2 rounded-lg",
  active && "bg-emerald-600 text-white",
  disabled && "opacity-50 cursor-not-allowed"
)} />
```

### `formatPrice()`
```ts
import { formatPrice } from "../../data/store";

formatPrice(145000)  // "145 000 FCFA"
```

### `ProductImage` vs `ProductIcon`
- **`ProductImage`** : affiche l'image uploadée, avec fallback automatique sur l'icône. À utiliser **partout** où on affiche un produit.
- **`ProductIcon`** : uniquement quand on n'a que le nom d'icône (ex: stats agrégées dans le dashboard).

```tsx
import ProductImage from "../ui/ProductImage";

<ProductImage product={product} iconClassName="w-9 h-9 text-emerald-600" />
```

## Internationalisation

Toute chaîne visible doit passer par `t()` :

```tsx
import { useTranslation } from "react-i18next";

function Component() {
  const { t } = useTranslation();
  return <h1>{t("admin.dashboardTitle")}</h1>;
}
```

**Convention de clés** : `<section>.<sousSection>.<clé>` — ex : `cart.title`, `admin.statRevenue`.

Toute nouvelle clé doit être ajoutée **dans `fr.ts` ET `en.ts`** simultanément (voir [06-I18N](./06-I18N.md)).

## Ajouter une fonctionnalité

### Cas 1 : Ajouter un champ au produit

1. **Type** : modifier `src/data/types.ts`
   ```ts
   export interface Product {
     // ...
     brand?: string;   // nouveau champ
   }
   ```
2. **Form** : ajouter le champ dans `src/components/admin/ProductForm.tsx` (state + UI + submit).
3. **Card** : si l'info doit être visible, modifier `ProductCard.tsx`.
4. **Seed** : optionnel, ajouter le champ dans `products.json` pour les produits par défaut.

### Cas 2 : Ajouter une page

1. Créer le composant dans `src/components/pages/MaPage.tsx`.
2. Étendre le type `Page` dans `App.tsx` :
   ```ts
   export type Page = "shop" | "admin" | ... | "ma-page";
   ```
3. Ajouter le rendu conditionnel dans `<main>` :
   ```tsx
   {page === "ma-page" && <MaPage onBack={() => setPage("shop")} />}
   ```
4. Ajouter un lien dans le `Header` ou le `Footer`.

### Cas 3 : Ajouter une action au store

1. Étendre l'interface `StoreState` dans `src/data/store.ts`.
2. Implémenter l'action :
   ```ts
   myAction: (param) => set({ ... }),
   ```
3. Si l'état doit persister, vérifier qu'il est dans `partialize` :
   ```ts
   partialize: (s) => ({ products: s.products, ..., myField: s.myField })
   ```

### Cas 4 : Ajouter un onglet à l'admin

1. Créer le composant `src/components/admin/MaSection.tsx`.
2. Étendre `AdminTab` dans `AdminSidebar.tsx` :
   ```ts
   export type AdminTab = "dashboard" | ... | "ma-section";
   const ITEMS = [..., { id: "ma-section", Icon: MyIcon }];
   ```
3. Ajouter les traductions `admin.ma-section`.
4. Brancher le rendu dans `AdminPage.tsx` :
   ```tsx
   {tab === "ma-section" && <MaSection />}
   ```

## Pattern formulaires

Tous les formulaires utilisent du state local + un sous-composant `<Field>` :

```tsx
const [form, setForm] = useState({ name: "", price: "" });

<Field
  label={t("product.name") + " *"}
  required
  value={form.name}
  onChange={(v) => setForm({ ...form, name: v })}
/>
```

Pour les valeurs numériques en input texte → toujours convertir au submit :
```ts
price: parseInt(form.price) || 0
```

## Pattern modales

Toutes les modales suivent le même pattern (`ProductForm`, `ChexkoutForm`) :

```tsx
if (!open) return null;
return (
  <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
    <div className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl ...">
      {/* contenu */}
    </div>
  </div>
);
```

## Tests manuels recommandés

À chaque PR, vérifier au minimum :

- [ ] Mode clair + mode sombre
- [ ] Français + Anglais
- [ ] Affichage mobile (< 640px) + desktop
- [ ] Connexion / déconnexion / inscription client / inscription vendeur
- [ ] Ajout au panier + checkout complet
- [ ] Création / édition / suppression d'un produit (admin et vendeur)
- [ ] Approbation d'une demande vendeur

## Linting et formatage

Le projet n'embarque pas ESLint/Prettier par défaut (à ajouter selon votre process). Recommandation :

```bash
npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin prettier
```

Avec une config minimale dans `.eslintrc.cjs` et `.prettierrc`.

## Performance — bonnes pratiques

- Utilisez `useMemo` pour les filtrages/tri de listes lourdes (voir `ProductGrid`).
- Utilisez des **sélecteurs** Zustand atomiques pour éviter les re-rendus inutiles :
  ```ts
  // ✅ bon
  const cartCount = useStore((s) => s.cartCount());

  // ❌ mauvais (re-render à chaque changement du store)
  const state = useStore();
  ```
- Les images sont déjà lazy-loadées + compressées. Si vous ajoutez du SSR ou des images distantes, configurez `loading="lazy"`.

## Conventions Git

Format de commit recommandé (Conventional Commits) :
```
feat(seller): ajout de l'upload multi-images
fix(cart): correction du calcul de livraison gratuite
docs: mise à jour de la doc i18n
refactor(store): extraction des helpers email
```
