# 08 — Déploiement Render + Supabase

## Architecture

```
Navigateur → Render (Static Site) → Supabase (Auth + BDD + Storage + Edge Functions)
```

- **Frontend** : Render Static Site (gratuit, builds auto depuis GitHub)
- **Backend** : Supabase (gratuit : 500 Mo BDD, 1 Go Storage, 500K Edge Functions/mois)
- **API** : Supabase Edge Functions (Deno) pour register, send-email, paiements

---

## 1. Supabase — Création du projet

1. Aller sur https://supabase.com → **New project**
2. Nom : `kamershop`, région proche (Paris ou Cape Town)
3. Mot de passe BDD fort
4. Récupérer dans **Settings → API** :
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`

### Exécuter le schéma SQL

1. Dashboard → **SQL Editor → New query**
2. Copier-coller le contenu de `supabase/schema.sql`
3. Exécuter

### Créer le premier admin

```sql
-- Après votre inscription via l'app, promouvoir votre compte :
update public.profiles
set role = 'admin'
where email = 'votre@email.com';
```

### Déployer les Edge Functions

```bash
# Installer Supabase CLI
npm install -g supabase

# Lier le projet
supabase link --project-ref VOTRE_REF

# Déployer
supabase functions deploy register
supabase functions deploy send-email

# Configurer les variables d'env des fonctions
supabase secrets set SUPABASE_URL=https://VOTRE_REF.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...
supabase secrets set RESEND_API_KEY=re_...
supabase secrets set EMAIL_FROM="KamerShop <noreply@kamershop.cm>"
```

---

## 2. Render — Déploiement du frontend

1. Aller sur https://render.com → **New + → Static Site**
2. Connecter votre repo GitHub
3. Configurer :

| Champ | Valeur |
|-------|--------|
| **Name** | `kamershop` |
| **Branch** | `main` |
| **Build Command** | `npm ci && npm run build` |
| **Publish Directory** | `./dist` |

4. Ajouter les **Environment Variables** (obligatoires) :

```
VITE_SUPABASE_URL=https://VOTRE_REF.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ... (votre anon key)
VITE_WHATSAPP_NUMBER=237690000000
VITE_ADMIN_EMAIL=admin@kamershop.cm
```

5. Cliquer sur **Create Static Site**

### Redirections SPA

Render est configuré via `render.yaml` pour rediriger toutes les routes vers `index.html`.
Si vous configurez manuellement, ajoutez une règle :

- **Source** : `/*`
- **Destination** : `/index.html`
- **Action** : `Rewrite`

---

## 3. Variables d'environnement

### Frontend (Render)

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clé publique Supabase (sans danger côté client) |
| `VITE_WHATSAPP_NUMBER` | Numéro WhatsApp boutique |
| `VITE_ADMIN_EMAIL` | Email de l'administrateur |

### Edge Functions (Supabase)

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé admin Supabase (NE JAMAIS exposer) |
| `RESEND_API_KEY` | Clé API Resend pour les emails |
| `EMAIL_FROM` | Adresse d'expédition des emails |
| `MTN_MOMO_SUBSCRIPTION_KEY` | Clé MTN MoMo API |
| `MTN_MOMO_API_USER` | Utilisateur MTN API |
| `MTN_MOMO_API_KEY` | Clé MTN API |
| `WEBHOOK_SECRET` | Secret pour les webhooks paiement |

---

## 4. Vérifier le bon fonctionnement

### Tests manuels

1. Créer un compte client → email de bienvenue reçu ?
2. Créer un compte vendeur → notification admin reçue ?
3. Admin approuve le vendeur → email d'activation reçu ?
4. Ajouter un produit → visible dans le catalogue ?
5. Passer une commande → commande créée et visible dans l'admin ?

### Logs

- **Frontend** : Render Dashboard → Static Site → **Logs**
- **Edge Functions** : Supabase Dashboard → **Edge Functions** → sélectionner la fonction → **Logs**
- **Base de données** : Supabase Dashboard → **Table Editor** → vérifier les données

---

## 5. Plans gratuits

| Service | Free Tier | Limites |
|---------|-----------|---------|
| Render Static Site | 1 site gratuit | 100 Go bande passante/mois, builds 500 min/mois |
| Supabase | Gratuit | 500 Mo BDD, 1 Go Storage, 50K users, 500K Edge Functions/mois |

---

## 6. Alternative : déploiement via `render.yaml`

Le fichier `render.yaml` à la racine permet un déploiement automatique :

1. Push sur GitHub
2. Render détecte le `render.yaml`
3. Build + déploiement automatique

Les variables d'environnement doivent être configurées manuellement dans le Dashboard Render.
