# 09 — Maintenance et exploitation

Ce document liste les **opérations courantes** d'entretien de l'application après déploiement.

## Mises à jour des dépendances

### Vérifier les versions obsolètes
```bash
npm outdated
```

### Mettre à jour de manière sûre
```bash
# Patch + minor (compatible)
npm update

# Major (breaking changes possibles)
npm install react@latest react-dom@latest
```

### Audit de sécurité
```bash
npm audit
npm audit fix          # corrige les vulnérabilités automatiquement
npm audit fix --force  # ⚠️ peut casser, à tester
```

### Dépendances clés à surveiller

| Package | Risque de breaking | Vérification |
|---------|---------------------|---------------|
| `react`, `react-dom` | Majeur tous les 2 ans | Changelog React |
| `vite` | Annuel | Migration guide Vite |
| `tailwindcss` | v4 récente, vigilance | Docs Tailwind |
| `zustand` | Faible | Changelog |
| `@supabase/supabase-js` | Faible mais à suivre | Changelog |

## Sauvegardes

### Mode démo (localStorage)
Les données sont locales à chaque navigateur. Pour un export :
```js
// Console navigateur
const data = {
  store: JSON.parse(localStorage.getItem("kamershop-store")),
  users: JSON.parse(localStorage.getItem("kamershop_users")),
};
console.log(JSON.stringify(data, null, 2));
```

Ou utiliser **Paramètres admin → "Exporter en JSON"**.

### Mode Supabase
- **Backups automatiques** : Supabase Pro inclut backup quotidien (rétention 7j).
- **Export manuel** :
  ```bash
  pg_dump "$SUPABASE_DB_URL" > backup-$(date +%Y%m%d).sql
  ```
- **Stocker hors-site** : S3, Backblaze B2, Cloudflare R2 (~3 €/mois pour 50 Go).

### Storage (images)
Pour Supabase Storage :
```bash
supabase storage download product-images ./backup-images --recursive
```

## Monitoring

### Erreurs JS — Sentry
```bash
npm install @sentry/react
```
```ts
// src/main.tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  tracesSampleRate: 0.1,
});
```

### Performance — Web Vitals
```bash
npm install web-vitals
```
```ts
import { onCLS, onINP, onLCP } from "web-vitals";
onLCP(console.log); onINP(console.log); onCLS(console.log);
```

Soumettre à votre outil d'analytics (PostHog, Plausible, GA).

### Uptime
- **UptimeRobot** (gratuit, 5 min) : ping `https://kamershop.cm`
- **Better Stack** : alertes Slack/SMS

### Logs Supabase
Dashboard → **Logs Explorer**. Filtrer par :
- `auth.log` : tentatives de login
- `postgrest.log` : requêtes API
- `storage.log` : uploads

## Tâches récurrentes recommandées

### Hebdomadaire
- [ ] Vérifier les commandes en `pending` depuis > 48h
- [ ] Vérifier les demandes vendeurs en attente
- [ ] Consulter les emails envoyés (taux d'échec)
- [ ] Backup BDD vers stockage froid

### Mensuel
- [ ] `npm outdated` + mise à jour patches
- [ ] `npm audit`
- [ ] Vérifier les quotas Supabase (BDD, Storage, Auth)
- [ ] Revue des erreurs Sentry
- [ ] Lighthouse audit (perf, a11y, SEO)

### Trimestriel
- [ ] Mise à jour des dépendances majeures (test en staging)
- [ ] Revue des CGU et FAQ (actualiser dates, prix, délais)
- [ ] Audit RGPD/sécurité
- [ ] Rotation des clés API si compromission

## Données utilisateurs (RGPD / loi 2010-012 Cameroun)

### Suppression de compte
À la demande utilisateur (par email) :
```sql
-- Anonymiser les commandes (conserver historique fiscal)
update orders set customer = jsonb_build_object(
  'fullName', '[supprimé]',
  'phone', '[supprimé]'
) where user_id = '<uuid>';

-- Supprimer le compte
delete from profiles where id = '<uuid>';
-- (cascade vers auth.users)
```

### Export de données
```sql
select row_to_json(t) from (
  select p.*, array_agg(o.id) as order_ids
  from profiles p
  left join orders o on o.user_id = p.id
  where p.id = '<uuid>'
  group by p.id
) t;
```

## Debug courant

### Problème : un utilisateur ne reçoit pas la confirmation de commande

1. Vérifier dans l'admin → **Emails envoyés** que l'email a été déclenché.
2. Vérifier les logs Resend / SendGrid (rebonds, spam).
3. Vérifier le champ `email` du compte.
4. Resender manuellement :
   ```js
   useStore.getState().sendEmail({ to, subject, body });
   ```

### Problème : un produit n'apparaît pas dans le catalogue

1. Console : `useStore.getState().products` — le produit est-il là ?
2. Vérifier le filtre actuel (`category`, `search`).
3. Vérifier le `stock` (les ruptures s'affichent grisées, mais visibles).
4. Si vendeur : vérifier que le compte est `active`.

### Problème : checkout impossible

1. Vérifier que l'utilisateur est bien connecté (`currentUser !== null`).
2. Vérifier que `cart.length > 0`.
3. Console : `useStore.getState().cartTotal()`.
4. Vérifier les logs du store : un `addOrder` qui throw.

### Problème : les images uploadées ne s'affichent pas

1. Vérifier `product.images` dans le store.
2. Vérifier la taille du localStorage (max ~5 Mo selon le navigateur) :
   ```js
   new Blob(Object.values(localStorage)).size  // en octets
   ```
3. En prod : vérifier les policies du bucket Storage.

### Problème : page blanche au chargement

**Cause la plus fréquente** : un changement du schéma du store (nouveaux champs obligatoires comme `subOrders`, `paymentStatus`, `deliveryCode`...) rend incompatibles les données persistées par les visiteurs.

**Protections en place** :
1. **Versioning du store** (`version: 3` dans `src/data/store.ts`) avec une fonction `migrate` qui purge automatiquement les données antérieures à la v3.
2. **`onRehydrateStorage`** qui détecte les commandes legacy (sans `subOrders` valides) et les purge à chaud.
3. **`ErrorBoundary` global** dans `src/components/ui/ErrorBoundary.tsx` qui affiche un écran d'erreur lisible plutôt qu'une page blanche, avec 2 boutons : "Recharger" et "Réinitialiser les données locales".
4. **Listeners globaux** dans `main.tsx` (`error` et `unhandledrejection`) qui loggent toute erreur asynchrone non capturée.

**Si malgré ça vous voyez du blanc** :
```js
// Console navigateur :
localStorage.clear();
location.reload();
```

**Procédure pour déployer un changement breaking du schéma** :
1. Modifier le code (types + composants).
2. Incrémenter `version` dans `src/data/store.ts`.
3. Adapter ou simplifier la fonction `migrate` (recommandation : retourner un état neuf, c'est plus sûr).
4. Documenter dans le `CHANGELOG.md` (section "Notes de migration").

### Problème : "QuotaExceededError" sur localStorage

Trop d'images base64 stockées. Solutions :
- Activer la **migration Supabase Storage** (voir [07](./07-SUPABASE-MIGRATION.md))
- Réduire `maxDimension` dans `utils/imageUtils.ts` (ex: 600 au lieu de 800)
- Limiter `maxImages` dans `ImageUploader` (ex: 3 au lieu de 5)

## Reset complet (utilisateur)

```js
localStorage.clear();
location.reload();
```

L'utilisateur retrouve les produits seed + admin par défaut.

## Reset complet (admin via UI)

**Paramètres → Zone dangereuse → Réinitialiser les données**.

⚠️ Cela ne supprime **pas** les utilisateurs enregistrés (clé `kamershop_users` séparée).

## Mise à jour des contenus statiques

| Contenu | Fichier |
|---------|---------|
| Produits seed | `src/data/products.json` |
| FAQ | `src/data/faq.ts` |
| CGU | `src/components/pages/TermsPage.tsx` (constante `SECTIONS`) |
| Footer / contact | `src/components/ui/Footer.tsx` |
| Email admin | Paramètres admin OU `src/data/store.ts` (`defaultSettings.adminEmail`) |

## Performance — optimisations possibles

1. **Désactiver `vite-plugin-singlefile`** pour profiter du cache HTTP/CDN.
2. **Code-splitting** : lazy-load les pages admin/seller :
   ```ts
   const AdminPage = lazy(() => import("./components/admin/AdminPage"));
   ```
3. **Images** : utiliser `<picture>` avec WebP/AVIF + Supabase Image Transform.
4. **PWA** : ajouter `vite-plugin-pwa` pour service worker + offline.

## Contacts d'urgence

À adapter selon votre équipe :

| Rôle | Contact |
|------|---------|
| Lead dev | dev@... |
| Hébergeur | Vercel/Netlify support |
| BDD | Supabase support (Pro = SLA) |
| Domaine | Registrar |
