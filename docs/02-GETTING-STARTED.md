# 02 — Démarrage rapide

## Prérequis

| Outil | Version recommandée |
|-------|---------------------|
| **Node.js** | 20.x ou 22.x |
| **npm** | 10.x (livré avec Node) |
| Git | dernière version |

Vérifiez :
```bash
node --version    # >= v20
npm --version     # >= 10
```

## Installation

```bash
# 1. Cloner le projet
git clone <url-du-repo> kamershop
cd kamershop

# 2. Installer les dépendances
npm install

# 3. Lancer le serveur de dev
npm run dev
```

L'application est accessible sur **http://localhost:5173**.

## Scripts npm

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de développement Vite (HMR) |
| `npm run build` | Build de production (génère `dist/index.html` single-file) |
| `npm run preview` | Sert le build de production localement |

## Variables d'environnement

Créez un fichier `.env` à la racine (ignoré par Git) :

```env
# Mode démo : aucune variable nécessaire.

# Mode production (Supabase) :
VITE_SUPABASE_URL=https://xxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...

# Numéro WhatsApp utilisé pour les commandes
VITE_WHATSAPP_NUMBER=237690000000

# Email admin recevant les notifications de demandes vendeurs
VITE_ADMIN_EMAIL=yvovami@gmail.com
```

> ⚠️ **Important :** toutes les variables exposées au front DOIVENT commencer par `VITE_` (convention Vite). Ne mettez **jamais** de clé secrète (service_role, etc.) dans le front.

## Structure des dossiers

```
kamershop/
├── docs/                       # 👈 cette documentation
├── public/                     # assets statiques (favicon, images publiques)
├── src/
│   ├── App.tsx                 # Composant racine (routing par state)
│   ├── main.tsx                # Bootstrap React + hydratation thème
│   ├── index.css               # Tailwind + variant dark
│   ├── i18n/                   # Configuration et dictionnaires i18next
│   │   ├── index.ts
│   │   ├── fr.ts
│   │   └── en.ts
│   ├── data/                   # Données et logique métier
│   │   ├── store.ts            # Store Zustand global
│   │   ├── types.ts            # Types TypeScript
│   │   ├── products.json       # Catalogue seed
│   │   └── faq.ts              # FAQ bilingue
│   ├── lib/
│   │   └── supabase.ts         # Client Supabase (mock en démo)
│   ├── api/
│   │   └── client.ts           # Wrapper API
│   ├── components/
│   │   ├── ui/                 # Composants réutilisables (Header, Footer, ImageUploader…)
│   │   ├── client/             # Composants côté acheteur
│   │   ├── admin/              # Espace administrateur
│   │   ├── auth/               # Login / signup
│   │   ├── seller/             # Espace vendeur
│   │   └── pages/              # Pages statiques (FAQ, CGU)
│   └── utils/                  # Helpers (cn, icônes, image)
├── supabase/
│   └── schema.sql              # Schéma Postgres + RLS prêt à exécuter
├── index.html                  # Template HTML
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Premier test fonctionnel (5 minutes)

1. **Connexion admin** : cliquez sur "Connexion" en haut à droite → utilisez `admin@kamershop.cm` / `admin123`.
2. **Explorer l'admin** : cliquez sur "Administration" → onglet "Tableau de bord", puis "Produits", "Commandes", "Vendeurs"…
3. **Créer un compte vendeur** : déconnectez-vous, cliquez "Connexion" → "S'inscrire" → choisissez "Vendeur", remplissez et validez. Le compte est créé en attente.
4. **Approuver le vendeur** : reconnectez-vous en admin → onglet "Vendeurs" → cliquez "Approuver". Vérifiez l'email simulé dans l'onglet "Emails envoyés".
5. **Connexion vendeur** : déconnectez-vous, reconnectez-vous avec le compte vendeur → ouvrez "Espace vendeur" → "Ajouter un produit" → uploadez 1–2 images et publiez.
6. **Passer une commande** : déconnectez-vous, créez un compte client, ajoutez des produits au panier, finalisez le checkout. Vérifiez l'apparition de la commande dans l'admin.

## Compatibilité navigateurs

| Navigateur | Version min |
|------------|-------------|
| Chrome / Edge | 120+ |
| Firefox | 120+ |
| Safari | 17+ |
| Mobile Safari iOS | 17+ |
| Chrome Android | 120+ |

> Vite 7 cible nativement les navigateurs ES2022. Pour supporter des navigateurs plus anciens, configurer `build.target` dans `vite.config.ts`.

## Dépannage installation

| Problème | Solution |
|----------|----------|
| `npm install` échoue | Supprimez `node_modules` et `package-lock.json`, relancez |
| Port 5173 occupé | `npm run dev -- --port 3000` |
| Données corrompues en démo | Ouvrez la console et tapez `localStorage.clear(); location.reload()` |
| Build sort en blanc | Vérifiez les erreurs de console, lancez `npm run build` |
