# 13 — Intégration MTN MoMo & Orange Money + déploiement gratuit

Ce document explique **comment déployer KamerShop gratuitement** sur Vercel ou Netlify avec une vraie intégration **MTN MoMo** et **Orange Money**.

## TL;DR

| Question | Réponse |
|----------|---------|
| Vercel/Netlify gratuit suffit ? | ✅ OUI |
| Frontend seul suffit pour MOMO/OM ? | ❌ NON — clés secrètes interdites côté front |
| Solution ? | Edge Functions Vercel ou Netlify (gratuites elles aussi) |
| Coût total mensuel pour < 100 commandes/jour ? | **0 €** (sauf frais opérateur MTN/OM, généralement 1-2%) |
| Effort pour activer ? | ~4-6h une fois les comptes MTN/OM ouverts |

## L'architecture

```
                  ┌─────────────────────────┐
                  │  Vercel CDN (frontend)  │
                  │  React + Vite (statique)│
                  └────────────┬────────────┘
                               │ /api/momo/initiate
                               ↓
                  ┌─────────────────────────┐
                  │  Vercel Edge Function   │  ← /api/momo/initiate.ts
                  │  (Node.js serverless)   │     /api/momo/status.ts
                  │  Garde les clés secrètes│     /api/momo/webhook.ts
                  └────────────┬────────────┘
                               │ HTTPS + Bearer token
                  ┌────────────┼────────────┐
                  ↓                          ↓
        ┌──────────────────┐      ┌──────────────────┐
        │  MTN MoMo API    │      │  Orange Money    │
        │  Collection      │      │  WebPay API      │
        └────────┬─────────┘      └─────────┬────────┘
                 │                           │
                 │ webhook callback (statut) │
                 └─────────────┬─────────────┘
                               ↓
                  ┌─────────────────────────┐
                  │  Supabase (BDD)         │
                  │  update payment_status  │
                  │  insert wallet_tx       │
                  └────────────┬────────────┘
                               │ Realtime
                               ↓
                  ┌─────────────────────────┐
                  │  Frontend (toast)       │
                  │  "Paiement confirmé ✓" │
                  └─────────────────────────┘
```

## Mode démo vs Mode production

L'app fonctionne dans **2 modes**, contrôlés par la variable `VITE_PAYMENT_API_URL` :

| Variable | Mode | Comportement |
|----------|------|--------------|
| Absente / vide | **Démo** (par défaut) | Simulation : succès garanti après 1.5s |
| `/api` (ou URL) | **Production** | Appelle vraiment MTN/OM via Edge Functions |

**Le code identique** dans `src/lib/momo.ts` gère les deux cas — `IS_DEMO_MODE` détermine quoi faire.

## Déploiement Vercel (recommandé)

### Étape 1 — Compte Vercel gratuit

1. Aller sur https://vercel.com → S'inscrire avec GitHub
2. **New project** → Importer le repo KamerShop
3. Framework preset : **Vite** (auto-détecté)
4. Build command : `npm run build`
5. Output directory : `dist`
6. Cliquer **Deploy** → l'app est en ligne en 2 minutes sur `xxx.vercel.app`

À ce stade : l'app est déployée **en mode démo** et fonctionne parfaitement.

### Étape 2 — Activer les vrais paiements

Une fois en possession des comptes MTN et/ou Orange (cf. plus bas), aller dans :

**Vercel Dashboard → Project → Settings → Environment Variables**

Et ajouter :

```
# Frontend
VITE_PAYMENT_API_URL=/api

# Backend (sans préfixe VITE_ = pas exposé au front)
MTN_MOMO_SUBSCRIPTION_KEY=xxx
MTN_MOMO_API_USER=uuid
MTN_MOMO_API_KEY=xxx
MTN_MOMO_ENV=mtncameroon
MTN_MOMO_TARGET_ENV=mtncameroon
MTN_MOMO_CALLBACK_URL=https://votre-domaine.vercel.app/api/momo/webhook

OM_CLIENT_ID=xxx
OM_CLIENT_SECRET=xxx
OM_MERCHANT_KEY=xxx
OM_NOTIFICATION_URL=https://votre-domaine.vercel.app/api/momo/webhook

SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...

PUBLIC_APP_URL=https://votre-domaine.vercel.app
```

Puis **redéployer** (Vercel le propose automatiquement).

Les fichiers `api/momo/*.ts` sont automatiquement détectés comme **Edge Functions** par Vercel. Aucun setup supplémentaire requis.

## Déploiement Netlify (alternatif)

1. https://netlify.com → **Add new site → Import from Git**
2. Build : `npm run build`, publish : `dist`
3. Le fichier `netlify.toml` configure automatiquement les Edge Functions (sous `netlify/edge-functions/`)
4. **Note** : pour Netlify, copiez les fichiers de `api/momo/*.ts` dans `netlify/edge-functions/momo-*.ts` (le runtime est Deno, le code reste identique grâce à l'utilisation de `fetch` natif)

## Obtenir les accès MTN MoMo (Cameroun)

### Sandbox (gratuit, immédiat)

1. https://momodeveloper.mtn.com → **Sign up**
2. **Products → Collections → Subscribe** (gratuit)
3. Récupérer `Subscription Key`
4. Sur la page de la souscription, cliquer **Generate API User and API Key (sandbox)**

Vous obtenez `MTN_MOMO_API_USER` (UUID) et `MTN_MOMO_API_KEY`.

Variables sandbox :
```
MTN_MOMO_ENV=sandbox
MTN_MOMO_TARGET_ENV=sandbox
```

Numéros de test : utilisez les MSISDN officiels MTN fournis dans la doc sandbox (ex: 46733123450).

### Production (KYB requis)

1. Compte commerçant MTN Cameroun obligatoire (https://mtn.cm → Mobile Money Marchand)
2. Dépôt de dossier KYB (registre commerce, NIU, RIB)
3. Délai : 1 à 3 semaines
4. Une fois validé : MTN vous fournit les credentials prod
5. Variables : `MTN_MOMO_ENV=mtncameroon`, `MTN_MOMO_TARGET_ENV=mtncameroon`

**Frais** : ~1.5 à 2% par transaction (négociable selon volume).

## Obtenir les accès Orange Money (Cameroun)

1. https://developer.orange.com → **Sign up**
2. **Orange Money WebPay → Subscribe** (sandbox gratuit)
3. Récupérer `OM_CLIENT_ID`, `OM_CLIENT_SECRET`, `OM_MERCHANT_KEY`

**Production** : convention commerçant Orange Cameroun. Délai 2-4 semaines.

## Sécurité — les règles d'or

1. ❌ **Jamais** de clé MTN/OM dans le frontend (préfixe `VITE_`)
2. ✅ **Toujours** valider les webhooks (signature MTN, IP whitelist OM)
3. ✅ **Recalculer** le montant côté serveur (ne pas faire confiance au montant envoyé par le front)
4. ✅ **Idempotence** : si un webhook est rejoué, ne pas double-créditer le séquestre (clé unique sur `external_ref`)
5. ✅ **Logs** : tracer chaque appel (Vercel Logs gratuit pendant 1 jour, Sentry pour plus)

### Vérifier la signature MTN

```ts
// api/momo/webhook.ts (à compléter)
const signature = req.headers.get("x-signature");
const body = await req.text();
const expected = hmac("sha256", getEnv("MTN_MOMO_WEBHOOK_SECRET"), body);
if (signature !== expected) return json({ ok: false }, 401);
```

### Vérifier l'IP côté Orange

```ts
const allowedIps = ["196.207.x.x", "..."]; // fournies par Orange
const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim();
if (!ip || !allowedIps.includes(ip)) return json({ ok: false }, 401);
```

## Tester en local

```bash
# 1. Démarrer l'app en mode démo (sans backend)
npm run dev
# → l'app utilise le mock interne, vous pouvez tester tout le flow

# 2. Tester les Edge Functions Vercel localement
npm install -g vercel
vercel dev
# → Vercel sert le frontend ET les Edge Functions sur localhost:3000
# Avec les variables d'env de .env.local
```

## Coûts mensuels estimés

| Service | Plan gratuit | Limite | Plan suivant |
|---------|--------------|--------|--------------|
| **Vercel** | Hobby | 100 Go bande passante, 100h CPU edge functions, 1M invocations | Pro 20 $/mois |
| **Netlify** | Starter | 100 Go BW, 125k requêtes Functions | Pro 19 $/mois |
| **Supabase** | Free | 500 Mo BDD, 1 Go Storage, 50k MAU | Pro 25 $/mois |
| **MTN MoMo** | — | — | ~1.5-2% par transaction réussie |
| **Orange Money** | — | — | ~1.5-2.5% par transaction réussie |
| **Resend** (emails) | Free | 3 000 emails/mois | 20 $/mois |

**Estimation pour 1 000 commandes/mois à 30 000 FCFA moyens** :
- Hébergement : **0 €**
- Commissions opérateurs : ~500 000 FCFA (~760 €) — facturé au commerçant donc à répercuter
- Le coût technique est négligeable, l'essentiel reste les commissions Mobile Money

## Roadmap intégration

- [x] Mode démo plug & play (déjà actif)
- [x] Client `src/lib/momo.ts` avec API stable
- [x] Edge Functions Vercel (`api/momo/*.ts`)
- [x] Webhook handler avec mise à jour Supabase
- [ ] Vérification signature MTN webhook
- [ ] Listener Realtime Supabase côté front (mise à jour live du statut)
- [ ] Retry automatique des paiements expirés
- [ ] Tableau de bord rapprochement (admin)

## FAQ

**Q : Puis-je vraiment lancer en production sans backend dédié ?**
R : Oui. Les Edge Functions Vercel/Netlify sont des "mini-backends" sans serveur à gérer. Le seul service que vous devez configurer en plus c'est Supabase pour la BDD persistante.

**Q : Que se passe-t-il si le webhook ne reçoit pas la confirmation ?**
R : Le polling côté frontend (`/api/momo/status`) interroge MTN/OM directement en parallèle. Si le webhook est perdu, le polling rattrape (max 60s par défaut).

**Q : Et si le serveur Vercel est down au moment du webhook ?**
R : MTN/OM réessaient automatiquement (3-5 fois sur 24h). Vercel a une dispo de ~99.99%, donc le risque est très faible. En cas de besoin extrême, ajouter Supabase comme listener de secours.

**Q : Comment tester sans payer ?**
R : Mode sandbox MTN/OM = paiements fictifs avec MSISDN de test. Aucun débit réel.

**Q : Le mode démo est-il sécurisé pour montrer à des investisseurs ?**
R : Oui, c'est l'objectif. Un encart "Mode démo" est affiché dans le checkout. Pour une vraie pilote utilisatrice, basculez en sandbox MTN (gratuit, comportement quasi-réel).
