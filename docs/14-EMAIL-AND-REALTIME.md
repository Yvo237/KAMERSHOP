# 14 — Emails transactionnels & Notifications temps réel

Ce document explique comment KamerShop gère les emails et les notifications admin en production.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  FRONTEND (React/Vite)                      │
│                                                             │
│  store.sendEmail(payload)                                   │
│    ├── 1. Journal local (emails[]) → onglet "Emails" admin  │
│    └── 2. sendTransactionalEmail() [src/lib/mailer.ts]      │
│              │                                              │
│              ↓ POST /api/send-email                         │
│  ┌───────────────────────────────────┐                      │
│  │  Edge Function (Vercel/Netlify)   │                      │
│  │  api/send-email.ts                │                      │
│  │    ├── Appel API Resend           │                      │
│  │    └── Log dans email_logs        │                      │
│  └───────────────────────────────────┘                      │
│                                                             │
│  store.addNotification(n)                                   │
│    ├── 1. Store local (notifications[]) → affichage immédiat│
│    └── 2. persistAdminNotification() [src/lib/realtime.ts]  │
│              │                                              │
│              ↓ INSERT admin_notifications (Supabase)        │
│              ↓ Realtime WebSocket → tous les admins         │
│  AdminPage.tsx (subscribeToAdminNotifications)              │
│    └── Reçoit les nouvelles notifs en temps réel            │
└─────────────────────────────────────────────────────────────┘
```

## Mode démo vs Production

| Fonctionnalité | Mode démo | Mode production |
|----------------|-----------|-----------------|
| Emails | Stockés dans `emails[]` du store | Envoyés via Resend |
| Notifications | Stockées dans `notifications[]` | Persistées dans Supabase + Realtime |
| Journal admin | Onglet "Emails envoyés" | Onglet "Emails envoyés" + table `email_logs` |
| Multi-onglets | Non synchronisé | Synchronisé via Realtime WebSocket |

## Configuration Resend

### Étape 1 — Créer un compte
1. https://resend.com → Sign up (gratuit, 3 000 emails/mois)
2. **API Keys** → Create API Key → copier la clé `re_xxx`
3. **Domains** → Add Domain → entrer `kamershop.cm`
4. Ajouter les enregistrements DNS fournis chez votre registrar
5. Attendre la vérification (5 à 30 min)

### Étape 2 — Variables d'environnement serveur
Dans Vercel Dashboard → Settings → Environment Variables :
```
RESEND_API_KEY      = re_xxxxxxxxxxxxxxxx
EMAIL_FROM          = KamerShop <noreply@kamershop.cm>
SUPABASE_URL        = https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY = eyJhbGc...
```

### Étape 3 — Vérifier que l'Edge Function est déployée
```bash
# Test depuis la console Vercel ou curl :
curl -X POST https://votre-app.vercel.app/api/send-email \
  -H "Content-Type: application/json" \
  -d '{"to":"test@gmail.com","subject":"Test","body":"Ceci est un test."}'
# → {"ok":true,"id":"re_xxx"}
```

## Configuration Supabase Realtime

### Activer Realtime sur la table admin_notifications
1. Dashboard Supabase → Database → Replication
2. Section "Supabase Realtime" → Tables
3. Activer `admin_notifications` → cocher `Insert` ✅
4. Sauvegarder

### Vérifier le fonctionnement
1. Ouvrir l'espace admin dans 2 onglets différents
2. Créer un compte vendeur dans un autre onglet
3. Les 2 onglets admin doivent voir la notification apparaître sans recharger

## Template email

Les emails sont envoyés avec un template HTML responsive intégré dans `api/send-email.ts` :
- Header vert avec dégradé KamerShop
- Corps texte (converti depuis le texte brut)
- Bouton d'action (si `link` est fourni)
- Footer avec copyright et liens

Pour personnaliser le template, modifier la fonction `textToHtml()` dans `api/send-email.ts`.

## Emails envoyés par l'application

| Événement | Destinataire | Déclencheur |
|-----------|-------------|-------------|
| Nouvelle commande | Chaque vendeur concerné | `addOrder()` |
| Paiement confirmé (escrow) | Chaque vendeur | `transitionSubOrder()` → confirmed |
| Colis remis / déposé à l'agence | Client | `recordHandoff()` |
| Livraison confirmée → fonds libérés | Vendeur | `transitionSubOrder()` → delivered |
| Refus ou annulation | Vendeur + admin | `transitionSubOrder()` → refused/cancelled |
| Litige ouvert | Admin | `transitionSubOrder()` → disputed |
| Demande vendeur | Admin (yvovami@gmail.com) | `signUp()` avec role=seller |
| Approbation vendeur | Vendeur | `approveSeller()` |
| Refus vendeur | Vendeur | `rejectSeller()` |
| Confirmation commande + codes livraison | Client | `addOrder()` |

## Fallback et résilience

Si Resend est indisponible (panne, quota dépassé) :
- L'email est quand même loggé dans `email_logs` avec `status='failed'`
- L'action métier n'est PAS bloquée (la commande est créée même si l'email échoue)
- Vous pouvez rejouer les emails depuis l'onglet "Emails envoyés" de l'admin

Si Supabase Realtime est indisponible :
- Les notifications sont quand même stockées localement dans le store
- L'admin les voit à la prochaine connexion / rechargement de page
- Le listener se reconnecte automatiquement (géré par le SDK Supabase)

## Alternatives à Resend

| Provider | Free tier | Prix ensuite |
|----------|-----------|-------------|
| **Resend** (recommandé) | 3 000/mois | 20 $/mois pour 50 000 |
| SendGrid | 100/jour | 19.95 $/mois |
| Brevo (ex-Sendinblue) | 300/jour | 25 $/mois |
| Mailgun | 100/jour (3 mois) | 35 $/mois |

Pour changer de provider, modifier uniquement la fonction `handler()` dans `api/send-email.ts`.
L'interface `sendTransactionalEmail()` côté front ne change pas.
