# 07 — Migration vers Supabase

Ce guide explique comment **remplacer le mock localStorage** par un vrai backend Supabase (PostgreSQL + Auth + Storage).

## Pourquoi Supabase ?

- **PostgreSQL hébergé** + Auth + Storage + Realtime, all-in-one
- **Niveau gratuit généreux** (500 Mo BDD, 1 Go Storage)
- **RLS** (Row Level Security) intégré pour sécuriser au niveau de la BDD
- **Compatible Edge Functions** pour la logique serveur sans backend dédié

## Étape 1 — Créer le projet Supabase

1. Aller sur https://supabase.com → "New project"
2. Choisir un nom, une région **proche** (Paris ou Cape Town pour le Cameroun)
3. Définir un mot de passe BDD fort
4. Récupérer dans **Settings → API** :
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`

## Étape 2 — Exécuter le schéma SQL

### Première installation (BDD vide)
1. Dans le dashboard, ouvrir **SQL Editor → New query**
2. Copier-coller l'intégralité de [`supabase/schema.sql`](../supabase/schema.sql)
3. Exécuter

### Si vous aviez déjà installé l'ancien schéma (v1.0)
1. Exécuter le script de migration [`supabase/migrations/001_to_v1.2.sql`](../supabase/migrations/001_to_v1.2.sql) qui ajoute les nouvelles tables sans rien casser
2. Puis ré-exécuter `schema.sql` pour appliquer toutes les policies RLS récentes (le script est idempotent grâce aux `if not exists`)

### Ce que le schéma crée (v1.2)
- **profiles** : utilisateurs avec rôle (`admin`/`client`/`seller`) et statut vendeur (`pending`/`active`/`rejected`)
- **products** : avec `seller_id`, `images[]` (URLs Storage), catégories validées
- **orders** : commande client globale + `payment_status` (escrow) + `payment_details` (refs MOMO/PSP)
- **sub_orders** : 1 par vendeur, avec `delivery_code` à 4 chiffres, `commission`, `seller_payout`
- **timeline_events** : audit trail logistique
- **wallet_transactions** : mouvements financiers (escrow_in, escrow_release, commission, refund, payout)
- **wallet_balances** (vue) : solde courant par compte
- **admin_notifications** + **email_logs** : inbox admin et journal d'emails
- **shop_settings** : paramètres boutique (singleton)
- **Triggers automatiques** :
  - Création profil à l'inscription (lit `raw_user_meta_data`)
  - Recalcul du statut global d'une `order` quand un `sub_order` change
  - Log automatique d'un `timeline_event` à chaque changement de statut
- **RLS strictes** : chaque acteur ne voit que ses propres données + helper `is_admin()`
- **Bucket Storage `product-images`** : public read, upload sandboxé par seller (path = sellerId)

## Étape 3 — Installer le SDK

```bash
npm install @supabase/supabase-js
```

## Étape 4 — Remplacer `src/lib/supabase.ts`

```ts
// src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error("Variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY manquantes");
}

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
});
```

## Étape 5 — Adapter le store

Le mock actuel utilise `supabase.auth._updateUser` (non standard). Remplacer par des vraies requêtes Supabase. Exemple pour `approveSeller` :

```ts
// AVANT (mock)
approveSeller: (id) => {
  supabase.auth._updateUser(id, { sellerStatus: "active" });
  // ...
}

// APRÈS (Supabase)
approveSeller: async (id) => {
  const { error } = await supabase
    .from("profiles")
    .update({ seller_status: "active" })
    .eq("id", id);
  if (error) throw error;

  await get().sendEmail({ ... });
  await get().refreshUsers();
}
```

### Conventions de naming

Supabase Postgres utilise `snake_case`. Le front utilise `camelCase`. Vous avez deux options :

**Option A — mapper manuellement** :
```ts
const { data } = await supabase.from("products").select("*");
const products = data.map(p => ({
  id: p.id,
  name: p.name,
  oldPrice: p.old_price,         // mapping
  sellerId: p.seller_id,
  createdAt: p.created_at,
  // ...
}));
```

**Option B — utiliser Postgrest naming via select alias** :
```ts
const { data } = await supabase
  .from("products")
  .select("id, name, oldPrice:old_price, sellerId:seller_id, createdAt:created_at");
```

## Étape 6 — Migrer l'authentification

### Signup
```ts
// Signup client
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: { data: { full_name: fullName, role: "client" } },
});

// Signup vendeur
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      full_name: fullName,
      role: "seller",
      shop_name: shopName,
      phone,
    },
  },
});
```

Le trigger SQL `handle_new_user` créera automatiquement le profil avec les bonnes métadonnées.

### Signin
```ts
const { data, error } = await supabase.auth.signInWithPassword({ email, password });
```

### Récupérer la session au boot
```ts
useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (session) {
      // Charger le profil complet
      supabase.from("profiles").select("*").eq("id", session.user.id).single()
        .then(({ data }) => setUser(data));
    }
  });

  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session) {
      // recharger profil
    } else {
      setUser(null);
    }
  });

  return () => subscription.unsubscribe();
}, []);
```

## Étape 7 — Upload des images vers Supabase Storage

Le mock actuel stocke les images en **base64** dans localStorage. En production :

### Créer un bucket
Dashboard → **Storage → New bucket** → nom : `product-images`, public.

Policy SQL (déjà incluse dans `schema.sql` ou à ajouter) :
```sql
create policy "Public read" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "Seller upload" on storage.objects
  for insert with check (
    bucket_id = 'product-images'
    and auth.uid() is not null
  );
```

### Adapter `ImageUploader`
```ts
// utils/imageUtils.ts — nouveau helper
import { supabase } from "../lib/supabase";

export async function uploadImage(file: File, userId: string): Promise<string> {
  const compressed = await compressImage(file);
  // Convertir data URL en Blob
  const blob = await (await fetch(compressed)).blob();
  const ext = blob.type.includes("png") ? "png" : "jpg";
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error } = await supabase.storage
    .from("product-images")
    .upload(path, blob, { contentType: blob.type });

  if (error) throw error;

  const { data: { publicUrl } } = supabase.storage
    .from("product-images")
    .getPublicUrl(path);

  return publicUrl;
}
```

Puis dans `ImageUploader.tsx`, remplacer `compressImage(file)` par `uploadImage(file, user.id)` et stocker l'URL retournée au lieu du base64.

**Important** : `ProductImage` n'a aucune modification à faire, il affiche n'importe quelle URL (data URL ou HTTPS).

## Étape 8 — Notifications & emails

### Notifications en temps réel (Realtime)
```ts
useEffect(() => {
  if (user?.role !== "admin") return;

  const channel = supabase
    .channel("admin-notifications")
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications" },
      (payload) => {
        addNotification(payload.new);
      }
    )
    .subscribe();

  return () => { supabase.removeChannel(channel); };
}, [user]);
```

### Envoi d'emails réels

Le mock ajoute dans `emails[]`. En prod, utiliser **Resend**, **SendGrid** ou **Supabase Auth Email Templates** via une **Edge Function** :

```ts
// supabase/functions/send-email/index.ts
import { Resend } from "resend";

Deno.serve(async (req) => {
  const { to, subject, body } = await req.json();
  const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
  await resend.emails.send({
    from: "KamerShop <noreply@kamershop.cm>",
    to, subject, html: body.replace(/\n/g, "<br>"),
  });
  return new Response(JSON.stringify({ ok: true }));
});
```

Puis côté front :
```ts
sendEmail: async (e) => {
  await supabase.functions.invoke("send-email", { body: e });
}
```

## Étape 9 — Tester les RLS

Très important : **tester les permissions** depuis différents comptes :

```sql
-- Dans le SQL Editor, simuler un utilisateur
select set_config('request.jwt.claim.sub', '<user-uuid>', true);
select * from products;  -- doit lister tout
delete from products where id = '...';  -- doit échouer si pas admin
```

## Étape 10 — Désactiver le mode démo

Une fois Supabase opérationnel :
1. Supprimer la séed admin par défaut du mock
2. Créer un vrai admin via SQL :
   ```sql
   update profiles set role = 'admin' where email = 'votre@email.com';
   ```
3. Supprimer la section "Compte de démo admin" du composant `Login.tsx`
4. Vider le localStorage des utilisateurs de test (`kamershop_users`)

## Variables d'environnement de prod

```env
VITE_SUPABASE_URL=https://xxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_WHATSAPP_NUMBER=237690000000
VITE_ADMIN_EMAIL=admin@kamershop.cm
```

Sur Vercel/Netlify, ajouter ces variables dans **Settings → Environment Variables**.

## Checklist migration

- [ ] Projet Supabase créé
- [ ] Schéma SQL exécuté
- [ ] SDK installé et `lib/supabase.ts` remplacé
- [ ] Auth signup/signin/signout adaptés
- [ ] Bucket Storage créé + policies
- [ ] Upload images migré vers Storage
- [ ] Notifications en Realtime
- [ ] Emails via Edge Function + Resend
- [ ] RLS testées par rôle
- [ ] Compte admin de démo supprimé
- [ ] Variables d'env configurées en production
- [ ] Backup automatique de la BDD activé
