# 10 — Roadmap et améliorations connues

Ce document liste les **limitations actuelles** et les **évolutions recommandées** par ordre de priorité.

## Limitations actuelles (mode démo)

| Limitation | Impact | Solution |
|-----------|--------|----------|
| Auth en localStorage | Pas de vraie sécurité | Migrer vers Supabase Auth (cf. [07](./07-SUPABASE-MIGRATION.md)) |
| Images en base64 | Quota localStorage ~5 Mo | Supabase Storage |
| Emails simulés | Pas d'envoi réel | Resend + Edge Function |
| Pas de router URL | Pas de partage de lien profond | React Router |
| Pas de tests | Risque de régression | Vitest + Testing Library |
| Pas de SEO | Pas indexable | SSR via Next.js OU pre-rendering |

## Priorité 1 — Production-ready (essentiel)

### Authentification & backend réels
- [ ] Migration vers Supabase Auth complète
- [ ] RLS testées et auditées
- [ ] Recovery email mot de passe oublié
- [ ] OAuth Google / Facebook (optionnel mais apprécié)

### Stockage images
- [ ] Bucket Supabase Storage `product-images`
- [ ] Migration de `ImageUploader` vers upload distant
- [ ] CDN + cache long terme sur les images

### Emails transactionnels
- [ ] Service email (Resend recommandé)
- [ ] Edge Function `send-email`
- [ ] Templates HTML : confirmation commande, validation vendeur, reset password

### Monitoring & alerting
- [ ] Sentry pour erreurs JS
- [ ] UptimeRobot pour disponibilité
- [ ] Vercel/Netlify Analytics

## Priorité 2 — Expérience utilisateur

### Navigation
- [ ] Vraie route URL via **React Router** (`/admin`, `/seller`, `/product/:id`, `/faq`…)
- [ ] Bouton "retour" navigateur fonctionnel
- [ ] Liens partageables vers un produit ou une catégorie
- [ ] Breadcrumbs

### Page produit détaillée
- [ ] Vue dédiée `/product/:id` avec galerie d'images, description longue, avis clients
- [ ] Produits similaires
- [ ] Bouton "ajouter aux favoris"

### Favoris / Wishlist
- [ ] Action "❤" sur les produits (à remplacer par lucide `Heart`)
- [ ] Page "Mes favoris"
- [ ] Notification si baisse de prix

### Recherche améliorée
- [ ] Suggestions / autocomplete
- [ ] Recherche avancée (prix min/max, marque)
- [ ] Tri par popularité (basé sur ventes)

### Notifications client
- [ ] Page "Mes commandes" pour le client
- [ ] Email à chaque changement de statut
- [ ] SMS via Twilio (optionnel)

## Priorité 3 — Vendeur / Marketplace

### Espace vendeur enrichi
- [ ] Tableau de bord avec graphiques (Recharts)
- [ ] Liste des commandes contenant ses produits
- [ ] Export CSV de ses ventes
- [ ] Statistiques de visite par produit

### Page boutique vendeur
- [ ] `/shop/:sellerId` avec bannière, description, produits
- [ ] Note moyenne / nb d'avis

### Paiements vendeur
- [ ] Système de versement automatique hebdomadaire
- [ ] Intégration MTN Mobile Money API
- [ ] Historique des virements

### Commissions
- [ ] Calcul automatique et affichage net vendeur
- [ ] Différents taux selon catégorie

## Priorité 4 — Admin / Opérations

### Gestion fine
- [ ] Modération des produits vendeurs avant publication
- [ ] Tags / labels personnalisés (ex : "Nouveau", "Soldes")
- [ ] Codes promo / coupons
- [ ] Gestion des bannières home page

### Reporting
- [ ] Export PDF des commandes / factures
- [ ] Dashboard analytics (Recharts ou Tremor)
- [ ] Rapports mensuels par email

### Logistique
- [ ] Intégration livreurs (DHL Express CM, La Poste Cameroun)
- [ ] Étiquettes d'expédition imprimables
- [ ] Tracking en temps réel

## Priorité 5 — Performance & qualité

### Tests
- [ ] Setup **Vitest** + **@testing-library/react**
- [ ] Tests unitaires des helpers (`cn`, `formatPrice`, `compressImage`)
- [ ] Tests d'intégration des flux critiques (signup, checkout, approve seller)
- [ ] Tests E2E avec **Playwright** sur les parcours utilisateur

### Optimisations
- [ ] Code-splitting par route (`React.lazy`)
- [ ] Service Worker / PWA (mode hors ligne basique)
- [ ] Images WebP / AVIF + `<picture>` adaptatif
- [ ] Préchargement intelligent des images visibles

### SEO
- [ ] Migration vers **Next.js** ou **Vike** pour SSR/SSG
- [ ] Sitemap.xml
- [ ] Open Graph + Twitter Cards
- [ ] Schéma JSON-LD pour produits

### Accessibilité (a11y)
- [ ] Audit complet avec axe DevTools
- [ ] Tous les boutons icônes ont un `aria-label`
- [ ] Navigation au clavier sur les modales
- [ ] Contraste AA respecté sur dark mode

## Priorité 6 — Nice to have

- [ ] Chat en direct (Crisp, Intercom)
- [ ] Notifications push web (PWA)
- [ ] Application mobile (React Native via expo)
- [ ] Programme de fidélité (points par achat)
- [ ] Avis / notation produits
- [ ] Comparateur de produits
- [ ] Blog intégré (articles SEO)
- [ ] Multi-devises (FCFA / EUR / USD)
- [ ] Mode multi-langue dynamique (ajout admin)

## Decisions techniques à prendre

### Router
- **React Router v7** : standard, peu de magie
- **TanStack Router** : type-safe, plus moderne, mais plus jeune

### State serveur
- **TanStack Query** : recommandé dès qu'on a un vrai backend (cache, refetch, mutations optimistes)

### Formulaires
- Pour les formulaires complexes : **React Hook Form** + **Zod** pour la validation

### UI primitives
- Si on veut accélérer : **shadcn/ui** (composants Radix + Tailwind), excellent fit avec le style actuel

### Analytics
- **PostHog** : product analytics complets, free tier généreux
- **Plausible** : simple, RGPD-friendly, payant

## Migration vers Next.js (si SSR nécessaire)

Si le SEO devient critique :
1. Créer un nouveau projet Next.js 15
2. Copier `src/components/`, `src/data/`, `src/utils/`, `src/i18n/`
3. Convertir `App.tsx` en `app/layout.tsx` + pages dédiées
4. Remplacer `vite-plugin-singlefile` par le build Next standard
5. Activer **App Router** + Server Components pour les pages publiques
6. Garder `"use client"` pour les composants interactifs (cart, admin)

Effort estimé : 3 à 5 jours pour un dev expérimenté.

## Contribution

Pour proposer une amélioration :
1. Ouvrir une issue avec le label `enhancement`
2. Décrire le besoin, l'impact, la solution proposée
3. Si validée → PR avec test manuel documenté
