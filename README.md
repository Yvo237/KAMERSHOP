# KamerShop

> Marketplace e-commerce 100% camerounaise — React 19, Vite 7, TypeScript, Tailwind CSS 4, Zustand, i18next.

[![License](https://img.shields.io/badge/license-MIT-blue.svg)]()
[![Stack](https://img.shields.io/badge/stack-React%2019%20%7C%20Vite%207%20%7C%20TS%205-emerald)]()

KamerShop est une marketplace permettant à des **clients** d'acheter et à des **vendeurs validés** de proposer leurs produits, avec une **interface d'administration** pour gérer le catalogue, les commandes, les demandes vendeurs et la configuration de la boutique.

## ✨ Fonctionnalités principales

- 🛒 Catalogue produits avec filtres, recherche, tri et catégories
- 👥 Triple rôle : **client**, **vendeur** (avec validation admin), **administrateur**
- 📸 Upload d'images produits (drag & drop, compression auto, multi-images)
- 💳 Checkout en 2 étapes : Cash, MTN Mobile Money, Orange Money, carte
- 📲 Génération automatique de lien WhatsApp pour confirmer les commandes
- 🌗 Mode clair / sombre persistant
- 🌍 Internationalisation FR / EN complète
- 🔔 Système de notifications admin + simulation d'emails
- 📄 Pages FAQ et CGU intégrées

## 🚀 Démarrage rapide

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de production
npm run preview    # prévisualisation du build
```

## 📚 Documentation

La documentation technique complète se trouve dans le dossier [`docs/`](./docs) :

| Document | Description |
|----------|-------------|
| [Architecture](./docs/01-ARCHITECTURE.md) | Vue d'ensemble technique, choix de stack, schéma des données |
| [Démarrage](./docs/02-GETTING-STARTED.md) | Installation, configuration, structure des dossiers |
| [Guide développeur](./docs/03-DEVELOPER-GUIDE.md) | Conventions, ajouter une feature, composants clés |
| [Authentification & rôles](./docs/04-AUTH-AND-ROLES.md) | Flux d'auth, rôles, validation des vendeurs |
| [Store & état global](./docs/05-STATE-MANAGEMENT.md) | Zustand, persistance, sélecteurs |
| [Internationalisation](./docs/06-I18N.md) | Ajouter une langue, conventions de clés |
| [Migration vers Supabase](./docs/07-SUPABASE-MIGRATION.md) | Remplacer le mock par un vrai backend |
| [Déploiement](./docs/08-DEPLOYMENT.md) | Render, Supabase, hébergement statique |
| [Maintenance](./docs/09-MAINTENANCE.md) | Mises à jour, debug, monitoring |
| [Roadmap & TODO](./docs/10-ROADMAP.md) | Améliorations connues et prochaines étapes |

## 🛠 Stack technique

- **Framework :** React 19 + TypeScript 5.9
- **Build :** Vite 7 (mode single-file via `vite-plugin-singlefile`)
- **Style :** Tailwind CSS 4 (avec custom variant `dark:`)
- **État :** Zustand 5 (avec middleware `persist`)
- **i18n :** i18next + react-i18next
- **Icônes :** lucide-react (aucun emoji dans le code)
- **Backend :** Supabase (PostgreSQL, Auth, Storage, Edge Functions)

## 📁 Structure (simplifiée)

```
src/
├── App.tsx                    # Router maison (page-state)
├── main.tsx                   # Entry point + hydratation thème
├── index.css                  # Tailwind v4 + dark mode
├── i18n/                      # Traductions FR/EN
├── data/
│   ├── store.ts               # Store Zustand global (auth, cart, produits, ordres...)
│   ├── types.ts               # Types TypeScript du domaine
│   ├── products.json          # Catalogue seed
│   └── faq.ts                 # FAQ bilingue
├── lib/supabase.ts            # Mock client Supabase (à remplacer)
├── api/client.ts              # Wrapper API
├── components/
│   ├── ui/                    # Header, Footer, ImageUploader, ProductImage
│   ├── client/                # ProductCard, ProductGrid, CartSidebar, ChexkoutForm
│   ├── admin/                 # AdminPage + onglets (Dashboard, Products, Orders, Sellers, Notifications, Emails, Settings)
│   ├── auth/Login.tsx
│   ├── seller/SellerPage.tsx
│   └── pages/                 # FaqPage, TermsPage
├── utils/
│   ├── cn.ts                  # clsx + tailwind-merge
│   ├── productIcon.tsx        # Mapping nom -> icône lucide
│   └── imageUtils.ts          # Compression d'image
└── supabase/schema.sql        # Schéma PostgreSQL + RLS prêt à utiliser
```

## 📜 Licence

MIT
