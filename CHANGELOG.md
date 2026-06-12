# Changelog

Toutes les modifications notables de ce projet sont documentées ici.
Format basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [1.5.0] — Suppression complète du mock/démo

### Supprimé
- **Tout le système mock localStorage** : `StoredUser`, `hashPassword`, `loadUsers`, `saveUsers`, `_listAll`, `_updateUser`, `_createDevAdmin`, blocs `if (!IS_SUPABASE_CONFIGURED)` — plus une seule ligne de code qui simule quoi que ce soit
- **`IS_DEMO_MODE`** dans `momo.ts` et `ChexkoutForm.tsx` — le bandeau "Mode démo" a disparu
- **`IS_SUPABASE_CONFIGURED`** comme flag conditionnel — Supabase est toujours requis
- Commentaire résiduel du bloc démo dans `Login.tsx`
- Import `SellerStatus` inutile dans le store

### Modifié — `src/lib/supabase.ts` (réécriture complète)
- Erreur explicite au démarrage si les variables d'env sont manquantes
- `supabaseClient` exporté directement (client partagé)
- `signInWithPassword` → Supabase Auth réel uniquement
- `signUp` → Supabase Auth réel uniquement
- `getUser()` → cache localStorage du profil (résultat du dernier `refreshProfile`)
- `refreshProfile()` → **nouveau** : recharge le profil depuis Supabase, détecte les changements de rôle
- `listSellers()` → **nouveau** : requête Supabase table `profiles`
- `updateSellerStatus()` → **nouveau** : UPDATE Supabase direct
- Suppression totale : `StoredUser`, `hashPassword`, `loadUsers`, `saveUsers`, `publicUser`, `_listAll`, `_updateUser`, `_createDevAdmin`

### Modifié — `src/data/store.ts`
- `refreshUsers()` → appelle `supabase.auth.listSellers()` (async)
- `approveSeller()` → `supabase.auth.updateSellerStatus()` puis email
- `rejectSeller()` → `supabase.auth.updateSellerStatus()` puis email
- `suspendSeller()` → `supabase.auth.updateSellerStatus()`
- Emails vendeur : l'email est lu depuis `sub.sellerEmail` (stocké dans `SubOrder`) — plus de lookup `_listAll`
- Suppression import `SellerStatus` non utilisé

### Modifié — `src/data/types.ts`
- `SubOrder.sellerEmail?: string` — email du vendeur stocké à la création pour les emails sans requête BDD supplémentaire

### Modifié — `src/lib/momo.ts` (réécriture)
- Suppression totale du mode démo (`DEMO_MODE`, `IS_DEMO_MODE`)
- `requireApiUrl()` → lance une erreur explicite si `VITE_PAYMENT_API_URL` absent
- Code uniquement prod — plus aucune simulation

### Modifié — `src/lib/mailer.ts`
- Simplifié : envoie via `/api/send-email` directement, log silencieux si API non configurée

### Modifié — `src/lib/realtime.ts`
- `subscribeToAdminNotifications()` est maintenant synchrone (retourne directement `() => void`)
- Utilise `supabaseClient` exporté depuis `supabase.ts`
- `persistAdminNotification()` fait un INSERT Supabase direct

### Modifié — `src/App.tsx`
- Hydratation en 2 temps : cache localStorage immédiat → puis `refreshProfile()` Supabase

## [1.4.0] — Production-ready

### Sécurité
- **Mots de passe** : le mock localStorage utilise maintenant SHA-256 (fini le plaintext)
- **Compte admin hardcodé supprimé** : plus de `admin@kamershop.cm / admin123` hardcodé — le 1er admin se crée via Supabase Dashboard
- **Bloc démo admin retiré** de la page Login
- **Supabase Auth réel** : `lib/supabase.ts` est maintenant dual-mode (mock SHA-256 en local, vrai Supabase en prod via variables d'env)
- **`@supabase/supabase-js`** installé

### Nettoyage code
- Suppression de tous les `console.log/warn` non critiques
- `as any` → types stricts (`WalletTxType`, `Category`, typage correct `addOrder`)
- `void XCircle` et imports inutilisés nettoyés
- Clé `auth.demoAdmin` supprimée des traductions
- Clés `nav.faq` et `nav.terms` ajoutées (manquaient dans le menu mobile)
- `pendingOrderId` remplace `TMP-` dans le flow MOMO

### Données
- `products.json` vidé (`[]`) — plus de données mockées en prod
- `products.demo.json` créé pour les tests locaux
- Store version 4 (invalide proprement le cache localStorage des visiteurs précédents)

### Schéma SQL
- `supabase/schema.sql` entièrement réécrit v1.3 production-ready :
  - 10 tables + 4 triggers + 15 policies RLS + bucket Storage
  - Paiement MOMO/Orange uniquement (plus de cash, plus de card)
  - Wishlist table dédiée (`wishlists`)
  - Toutes contraintes CHECK cohérentes avec le code
  - Section 13 : procédure création 1er admin
- `supabase/migrations/001_to_v1.2.sql` → marqué OBSOLÈTE
- `supabase/migrations/002_mobile_money_only.sql` → marqué OBSOLÈTE
- `supabase/migrations/002_full_migration_to_v1.3.sql` → **nouveau script unique** de migration depuis un ancien schéma KamerShop, corrige l'erreur `column o.items does not exist`

## [1.3.1] — 2025-03 — Fix React error #185 (récidive)

### Corrigé
- **Boucle infinie React #185** sur l'ouverture de la fiche produit et de plusieurs composants v1.3.0. Cause racine identique au fix v1.2.2 : les nouveaux helpers store `getProductReviews`, `getProductRating`, `hasUserPurchased`, `isInWishlist` retournaient un nouveau tableau / objet à chaque appel quand utilisés comme sélecteur Zustand → re-render → boucle.

### Solution
- **Suppression** de ces 4 helpers du store (pour qu'on ne refasse jamais l'erreur)
- `ProductCard`, `ProductPage`, `ReviewSection` s'abonnent désormais à `reviews` / `wishlist` / `orders` (références stables) et dérivent avec `useMemo`
- Documentation : nouveau § "Piège #2 : helpers paramétrés du store" dans `docs/05-STATE-MANAGEMENT.md` qui explique la variante subtile du piège #1 et la règle de design adoptée

### Leçon retenue
Tout helper du store qui fait un `.filter()`, `.map()`, `.reduce()` ou retourne un objet/array doit être **évité comme sélecteur Zustand**. Solutions :
1. S'abonner aux données brutes + dériver avec `useMemo` dans le composant (recommandé)
2. Ou utiliser `useShallow` de zustand
3. Ne garder dans le store que les actions (mutations) et les sélecteurs renvoyant des primitives

## [1.3.0] — 2025-03 — Refonte UX style Amazon/Jumia

Refonte majeure inspirée des marketplaces de référence (Amazon, Alibaba, Jumia) tout en gardant la mécanique financière qui protège acheteurs et vendeurs (renommée pour le grand public).

### Ajouté — Fonctionnalités

#### Système d'avis produit (style Amazon)
- **Type `ProductReview`** : note 1-5★, titre, commentaire, badge "Achat vérifié", compteur "utile"
- **Composant `StarRating`** : affichage lecture (décimal supporté) + sélecteur interactif
- **Composant `ReviewSection`** dans la fiche produit :
  - Note moyenne en gros avec distribution des notes (barres horizontales)
  - Formulaire d'avis (réservé aux utilisateurs connectés)
  - Badge "Achat vérifié" automatique si l'utilisateur a déjà reçu le produit
  - Bouton "Utile" sur chaque avis
- Actions store : `addReview`, `voteHelpful`, `getProductReviews`, `getProductRating`, `hasUserPurchased`

#### Wishlist / Favoris
- Bouton ❤ sur chaque carte produit (top-right) et sur la fiche produit
- Nouvelle page `WishlistPage` accessible depuis le header (icône cœur avec compteur)
- Actions store : `toggleWishlist`, `isInWishlist`

#### Page produit dédiée (`ProductPage`)
- Layout type Amazon : galerie (miniatures verticales desktop / chevrons mobile) + colonne infos à droite
- Note moyenne + nombre d'avis (avec lien vers section avis)
- Stock affiché avec urgence "Plus que X en stock !" si ≤ 5
- 2 boutons : "Ajouter au panier" (jaune Amazon) + "Acheter maintenant" (orange Amazon)
- Wishlist + Partage (Web Share API native sur mobile, fallback copie lien)
- 3 garanties KamerShop visibles : Paiement sécurisé · Livraison rapide · Retours faciles
- Section "Produits similaires" (même catégorie)

### Modifié — Vocabulaire grand public

**Tous les mots techniques (escrow/séquestre/wallet) ont été remplacés** par un vocabulaire compréhensible :

| Avant | Après (FR) | Après (EN) |
|-------|------------|------------|
| Séquestre / Escrow | Paiement protégé | Payment protected |
| Argent en séquestre | En attente de livraison | Pending delivery |
| Libération vendeur | Versement vendeur | Seller payment |
| Wallet | Trésorerie | Treasury |
| Portefeuille | Trésorerie KamerShop | KamerShop Treasury |
| Escrow in | Paiement reçu | Payment received |

La mécanique reste identique : protection acheteur/vendeur de bout en bout.

### Modifié — UI Header style Amazon
- **Top bar sombre** (slate-900) avec :
  - Logo + nom à gauche
  - Bloc "Livrer à Douala" (style Amazon, prêt pour personnalisation future)
  - **Barre de recherche centrale élargie** (jusqu'à 3xl) avec bouton de recherche jaune Amazon
  - Langue, thème, wishlist (avec compteur), compte ("Bonjour {nom}"), panier (gros, avec compteur jaune)
- **Sous-bar** (slate-800) avec liens rapides vers les 7 catégories
- Menu utilisateur enrichi (rôle-aware : client voit "Mes commandes" + "Favoris", vendeur voit "Espace vendeur", admin voit "Tableau de bord")
- Mobile menu drawer adapté

### Modifié — Carte produit (`ProductCard`)
- Wishlist toggle en top-right (style Amazon)
- Note moyenne ★ visible sous le titre (lien implicite : clic carte → fiche produit)
- Bouton "Ajouter" en jaune (au lieu de bleu) pour cohérence Amazon
- Nom du vendeur affiché en bas
- Carte entièrement cliquable pour ouvrir la fiche produit

### Modifié — Routing
- `App.tsx` : nouvelles pages `product`, `wishlist`
- Navigation centralisée `openProduct(id)` avec scroll-to-top automatique
- `ProductGrid` accepte une prop `onSelectProduct` pour cliquer sur les cartes
- `WishlistPage` réutilise le même mécanisme

### Bénéfices
- ✅ UX familière pour quiconque a déjà acheté sur Amazon/Jumia
- ✅ Vocabulaire grand public, fini le jargon technique
- ✅ Engagement client renforcé (avis, favoris, fiche produit riche)
- ✅ Confiance préservée (toutes les garanties restent visibles)
- ✅ Architecture maintenable (composants réutilisables : `StarRating`, `ReviewSection`)

## [1.2.7] — 2025-03 — Mobile Money obligatoire, suppression du cash à la livraison

### Changement de modèle économique
Le paiement à la livraison est **complètement retiré**. Désormais TOUTE commande nécessite un paiement préalable par MTN MoMo ou Orange Money. Raisons :
- Pour les expéditions vers les autres villes, le transporteur tiers ne peut pas encaisser pour KamerShop
- Les vendeurs n'enverraient pas de marchandise sans garantie de paiement
- Le séquestre KamerShop ne fonctionne réellement que si l'argent est bloqué AVANT l'expédition

Le client reste 100% protégé : KamerShop conserve son argent en séquestre jusqu'à confirmation de la livraison (ou auto-confirmation après la fenêtre de contestation).

### Supprimé
- **`PaymentMethod = "cash"`** retiré du type (seuls `mobile_money` et `orange_money` restent)
- Bloc UI "Cash à la livraison" dans `ChexkoutForm`
- Logique d'encaissement à la livraison dans `transitionSubOrder` (l'argent est toujours en escrow dès création)
- Traductions `checkout.pay.cash`, `checkout.pay.cashDesc`, `escrow.cashExplain`
- Mention "Cash livraison" / "Vous payez le livreur" dans les emails vendeur

### Modifié
- **`addOrder`** : crée systématiquement les commandes avec `status = "confirmed"` et `paymentStatus = "in_escrow"` (plus de cas conditionnel `isPrepaid`)
- **Badge "Instant 🔒"** sur les 2 méthodes de paiement (avant : seulement les prépayées)
- **FAQ refondue** :
  - `pay-1` : "Quels modes de paiement ?" → réponse explicite MoMo + OM uniquement
  - `pay-2` : nouveau "Pourquoi pas de paiement à la livraison ?" avec les 3 raisons
  - `pay-3` : nouveau "Comment se passe le paiement MOMO/OM ?" avec procédure USSD
  - `pay-4` : adapté pour mentionner remboursement sur MOMO/OM
  - `pay-5` : nouveau "Que faire si le débit échoue ?"
- **CGU article 5 réécrit** en 6 sous-articles juridiques :
  - 5.1 Modes de paiement (MoMo/OM uniquement)
  - 5.2 Paiement d'avance obligatoire
  - 5.3 Séquestre KamerShop
  - 5.4 Libération des fonds (cron hebdo)
  - 5.5 Remboursement (5j ouvrés sur même compte MoMo/OM)
  - 5.6 Prix (FCFA TTC)

### Schéma SQL
- **`schema.sql`** : `CHECK` resserré sur `payment_method` (`mobile_money` ou `orange_money` uniquement). `payment_status` par défaut = `"in_escrow"`.
- **Nouvelle migration `supabase/migrations/002_mobile_money_only.sql`** : pour les bases existantes, convertit les commandes cash pendantes en `cancelled`, convertit les `card` en `mobile_money`, puis applique la nouvelle contrainte.

### Bénéfices
- ✅ Workflow logistique simplifié (plus de cas spécial cash dans le code)
- ✅ Vendeurs rassurés à 100% : argent garanti AVANT expédition
- ✅ Compatible avec l'expédition vers les autres villes (le transporteur tiers n'a aucun rôle financier)
- ✅ Réduction du risque opérationnel (pas de manipulation de cash par les livreurs)

## [1.2.6] — 2025-03 — Refonte confirmation de livraison (handoff + auto-confirmation)

### Changement majeur de workflow
Le système de **code à 4 chiffres saisi par le client** ne fonctionnait pas pour les expéditions vers les autres villes (le transporteur tiers ne fait pas partie de notre app et ne demande pas de code). Les fonds seraient restés bloqués en escrow indéfiniment.

**Nouveau workflow (handoff + fenêtre de contestation)** :
- L'admin/coursier **enregistre la remise** dans l'app (au client à domicile, ou à l'agence du transporteur)
- Le client est notifié par email avec les infos de retrait s'il y a lieu
- **Fenêtre de contestation** : 3 jours pour livraison à domicile, 7 jours pour expédition agence
- Pendant cette fenêtre : le client peut confirmer manuellement (paye le vendeur immédiatement) OU contester (bloque le paiement, déclenche un litige)
- Sans action : **auto-confirmation automatique** → vendeur payé

### Ajouté
- **Type `DeliveryHandoff`** dans `types.ts` (handoffAt, handoffBy, mode home/pickup, carrierName, trackingNumber, pickupAddress, autoConfirmAt)
- **Champ `SubOrder.handoff`** : infos de remise
- **Champ `SubOrder.autoConfirmed`** : marque les commandes auto-confirmées
- **Actions store** :
  - `recordHandoff(orderId, subId, handoff)` : enregistre la remise (admin)
  - `contestDelivery(orderId, subId, reason)` : contestation client (passe en `disputed`)
  - `confirmDeliveryNow(orderId, subId)` : confirmation manuelle anticipée (client)
  - `runAutoConfirmations()` : cron qui passe les commandes éligibles en `delivered`
- **Acteur `system`** ajouté aux transitions autorisées (pour le cron)
- **Cron côté front** dans `App.tsx` : `runAutoConfirmations` exécuté au boot + toutes les 60s (en prod : remplacer par pg_cron Supabase)
- **Dialog `HandoffDialog`** côté admin (`OrderList`) : formulaire complet pour enregistrer la remise avec choix du mode, infos transporteur (datalist Buca/General/Vatican Express), code retrait, adresse agence
- **`MyOrdersPage` refait** : suppression du champ code à 4 chiffres, ajout du bloc handoff dynamique avec :
  - Bandeau d'infos selon le mode (vert pour domicile, bleu pour pickup)
  - Encadré récap retrait pour expédition (transporteur, code, adresse)
  - Compteur en temps réel "Confirmation automatique dans Xj Yh"
  - 2 boutons : "Tout est OK, confirmer" (vert) et "Signaler un problème" (rouge)
  - Refresh auto toutes les minutes du compteur
- **Email auto** au client à la remise avec template adapté (domicile vs pickup avec toutes les infos pour retirer)
- **Attributs ARIA** sur les nouveaux dialogues (`role="dialog"`, `aria-modal`, `aria-labelledby`)
- **FAQ + CGU réécrites** :
  - FAQ trust-2 et trust-3 : nouveau flow expliqué (handoff → contestation → auto-confirmation)
  - CGU article 7 : 5 sous-articles détaillés (handoff, notification, fenêtre, auto-validation, contestation)
- 17 nouveaux libellés i18n FR/EN

### Modifié
- **`SubOrder.deliveryCode`** : marqué `@deprecated` mais conservé pour rétrocompatibilité
- L'admin a maintenant un **bouton "Enregistrer la remise"** orange en premier dans les actions, qui ouvre le dialog complet (à la place de "Marquer livré pending confirmation")
- Auto-confirmation pré-sélectionne le mode selon la ville (Douala/Yaoundé → home_delivery, sinon → carrier_pickup)

### Audit critique (problèmes identifiés et statut)
- ✅ FIXED : code 4 chiffres incompatible expédition → nouveau workflow handoff
- ✅ FIXED : aucune auto-confirmation → cron + fenêtre 3/7 jours
- ✅ FIXED : doublon `CheckoutForm.tsx` (déjà supprimé en v1.2.5)
- ⚠️ TODO : tests automatisés (Vitest)
- ⚠️ TODO : pagination des listes longues
- ⚠️ TODO : accessibilité (audit complet axe DevTools)
- ⚠️ TODO : SEO (passage Next.js ou pre-rendering)
- ⚠️ TODO : page 404
- ℹ️ INFO : mots de passe mock en clair → OK en démo, à supprimer en prod (passage Supabase Auth)

## [1.2.5] — 2025-03 — Livraison vs expédition + audit complet

### Audit complet réalisé
- ✅ Architecture multi-vendeurs : OK
- ✅ Escrow + wallet : OK
- ✅ Workflow 12 statuts + matrice permissions : OK
- ✅ i18n FR/EN couvre tous les composants : OK
- ✅ Dark mode partout : OK
- ✅ ErrorBoundary + migration store versionnée : OK
- ✅ Sélecteurs Zustand sains (plus de boucle infinie) : OK
- ⚠️ Doublon `CheckoutForm.tsx` (125 lignes mortes) → SUPPRIMÉ
- ⚠️ Liste villes éparpillée (Footer, TermsPage, ChexkoutForm) → CENTRALISÉE dans `data/cities.ts`

### Nouvelle règle métier : livraison vs expédition

**Distinction logistique** entre Douala/Yaoundé (livraison directe par coursier KamerShop) et les autres villes camerounaises (expédition via transporteur partenaire jusqu'à l'agence).

#### Ajouté
- **`src/data/cities.ts`** : référentiel centralisé des 15 villes desservies, avec leur mode (`delivery` | `shipping`), délai indicatif et région administrative
- Helpers `findCity()`, `getCityMode()`, listes `DELIVERY_CITIES` / `SHIPPING_CITIES`
- **2 nouveaux paramètres `ShopSettings`** :
  - `expeditionShipping` : frais 1er vendeur pour autres villes (défaut 3 500 FCFA)
  - `perSellerExpedition` : frais par vendeur additionnel pour autres villes (défaut 2 500 FCFA)
- **`AdminSettings`** : nouvelle section "Expédition (autres villes)" avec ces 2 paramètres
- **`ChexkoutForm`** : sélecteur de ville restructuré en **2 optgroups visuels** :
  - 📦 "Livraison à domicile" (Douala, Yaoundé)
  - 🚛 "Expédition par transporteur" (13 autres villes avec délai par région)
- **Bandeau contextuel** sous le sélecteur de ville :
  - Vert pour Douala/Yaoundé : "Notre coursier livre directement sous {{eta}}"
  - Ambre pour autres villes : "Confié au transporteur partenaire, vous retirez à son agence avec votre code"
- **CartSidebar** : note "Estimation pour Douala. Frais réels au checkout selon votre ville."

#### Modifié
- **`computeGroupShipping(group, index, settings, customerCity)`** : nouvelle signature, calcule le tarif selon le mode logistique de la ville
- **`buildSubOrders(..., customerCity)`** : propage la ville pour le calcul des frais
- **`addOrder`** du store : passe `o.customer.city` à `buildSubOrders`
- **FAQ refondue** (section "Livraison") : 7 questions au lieu de 4, expliquant clairement :
  - Le mode Douala/Yaoundé
  - Le mode expédition autres villes
  - La raison de cette différence
  - Les délais par groupe de villes
  - Les tarifs détaillés
  - Le délai de conservation en agence (7 jours)
- **CGU article 6 "Livraison et expédition"** complètement réécrit en 4 sous-articles :
  - 6.1 Livraison à domicile
  - 6.2 Expédition par transporteur
  - 6.3 Délais de conservation en agence
  - 6.4 Répartition des responsabilités (KamerShop vs transporteur tiers)

#### Supprimé
- `src/components/client/CheckoutForm.tsx` (doublon mort, jamais utilisé — le vrai checkout est `ChexkoutForm.tsx`)

## [1.2.4] — 2025-03 — Intégration MTN MoMo + Orange Money

### Ajouté
- **Client API paiement** `src/lib/momo.ts` :
  - `initiatePayment()` — déclenche un débit Mobile Money via Edge Function
  - `pollPaymentStatus()` — polling 2s/60s pour confirmer le paiement
  - `validateCameroonianMobilePhone()` — vérification des préfixes MTN/Orange
  - `IS_DEMO_MODE` — bascule automatique mock ↔ vraie API
- **Edge Functions Vercel** prêtes à déployer :
  - `api/momo/initiate.ts` — appel MTN MoMo Collection API + Orange Money WebPay
  - `api/momo/status.ts` — lecture statut (Supabase + opérateur)
  - `api/momo/webhook.ts` — réception callbacks opérateurs + update Supabase + insertion wallet_transaction "escrow_in"
- **Config déploiement** : `vercel.json` + `netlify.toml` (Edge Functions auto-routées sur `/api/momo/*`)
- **`.env.example`** complet avec toutes les variables nécessaires (frontend `VITE_*` + serveur)
- **UX checkout enrichie** :
  - Bandeau "Mode démo" en jaune quand `VITE_PAYMENT_API_URL` absente
  - Feedback temps réel : "Connexion à l'opérateur..." → "Vérifiez votre téléphone, notification MoMo envoyée..."
  - Validation des numéros par préfixe opérateur (MTN: 67x/68x/65[0-4]/24x ; OM: 69x/65[5-9]/25x)
  - Normalisation auto au format international (237xxx)
- **Documentation** : nouveau `docs/13-PAYMENT-INTEGRATION.md` (déploiement gratuit Vercel/Netlify + setup MTN/OM + KYB + coûts + sécurité webhooks)
- **`src/vite-env.d.ts`** : typage des variables d'environnement Vite

### Modifié
- **Retrait du paiement par carte bancaire** (`PaymentMethod` réduit à `mobile_money | orange_money | cash`)
- Pipeline de paiement repensé : validation locale → init backend → polling → création order
- `paymentDetails.providerRef` stocke désormais la vraie référence MTN/OM (ou MOMO-xxx en démo)

### Notes de déploiement
- L'app peut être déployée **immédiatement** sur Vercel/Netlify en mode démo (aucune config requise)
- Pour activer les vrais paiements : ouvrir compte MTN MoMo + Orange Money développeur, configurer les variables d'environnement serveur, redéployer
- Aucune clé secrète n'est exposée dans le bundle frontend

## [1.2.3] — 2025-03 — Checkout MOMO/Orange + schéma SQL complet

### Ajouté — Checkout enrichi
- **Bandeau "Votre argent est protégé"** en tête de l'étape paiement (gradient vert, ShieldCheck)
- **Badge "Instant"** sur les méthodes de paiement prépayées (MOMO/Orange/Carte) pour distinguer du cash
- **Couleurs distinctives** par opérateur : jaune MTN MoMo, orange Orange Money, bleu carte, vert cash
- **MTN MoMo** : champ "Numéro MOMO" + bandeau procédure (notification *126#) + simulation du débit
- **Orange Money** : champ "Numéro OM" + bandeau procédure (#150*4#) + simulation du débit
- **Carte bancaire** : champs numéro + expiration MM/AA + CVV (formatage live), mention 3D Secure
- **Cash à la livraison** : encart explicatif "argent placé en séquestre dès l'encaissement"
- Validation côté front des numéros / cartes avant soumission
- Nouveau type `PaymentDetails` (Order) : stocke `payerPhone`, `providerRef`, `capturedAt`
- Stockage de la ref opérateur simulée (MOMO-xxx, OM-xxx, CARD-xxx) à la création de commande

### Ajouté — Schéma SQL Supabase v1.2 complet
- **`supabase/schema.sql` entièrement refondu** avec toutes les nouvelles tables :
  - `profiles` étendu : `phone`, `seller_status`, `shop_name`, `shop_city`, `payout_phone`, `payout_operator`
  - `products` étendu : `seller_id`, `seller_name`, `images[]` (URLs Storage)
  - `orders` : `payment_status` (escrow), `payment_details` (jsonb), 12 statuts logistiques
  - `sub_orders` : 1 par vendeur, `delivery_code` 4 chiffres, `commission`, `seller_payout`, `refusal_reason`, `proof_url`, `courier_*`
  - `timeline_events` : audit trail logistique (sub_order_id, status, by_role, by_user_id, note)
  - `wallet_transactions` : 5 types (escrow_in, escrow_release, commission, refund, payout)
  - **Vue `wallet_balances`** : solde live par compte (kamershop, seller:uuid, client:uuid)
  - `admin_notifications` + `email_logs`
  - `shop_settings` étendu : `per_seller_shipping`, `commission_rate`, `admin_email`
- **Triggers Postgres** automatiques :
  - `handle_new_user` : crée profil + notification admin si rôle vendeur
  - `recompute_order_status` + `trigger_recompute_order` : recalcul auto du statut/totaux Order
  - `trigger_log_timeline` : insertion auto d'un timeline_event à chaque changement
- **RLS stricte par rôle** (helper `is_admin()`) :
  - Vendeur voit ses produits, ses sub_orders, son wallet
  - Client voit ses orders, ses sub_orders, son wallet
  - Admin voit tout
- **Bucket Storage `product-images`** : public en lecture, upload sandboxé par `seller_id`
- **Script de migration** `supabase/migrations/001_to_v1.2.sql` pour ceux qui avaient l'ancien schéma : ajoute les nouvelles tables sans casser les données existantes + migre les statuts FR→EN + crée des sub_orders mono-vendeur pour les commandes legacy

### Mis à jour
- Documentation : `docs/07-SUPABASE-MIGRATION.md` enrichi avec instructions précises (première install vs migration depuis v1)
- Traductions FR/EN : libellés paiement plus explicites (`checkout.escrowTitle`, `checkout.escrowExplain`, `checkout.escrowGuarantee`)

## [1.2.2] — 2025-03 — Fix boucle infinie React #185

### Corrigé
- **Erreur React #185 "Maximum update depth exceeded"** déclenchée sur l'ouverture du panier et le checkout. Cause racine : les sélecteurs Zustand `cartGroupedBySeller()` et `cartShipping()` retournaient un nouveau tableau à chaque appel → Zustand comparait avec `Object.is` (toujours faux) → re-render → boucle infinie.
- **Solution** : suppression de ces deux helpers du store. Les composants `CartSidebar` et `ChexkoutForm` s'abonnent maintenant à `cart` (référence stable) et dérivent avec `useMemo` en appelant directement `groupCartBySeller` et `computeGroupShipping` depuis `data/orderUtils.ts`.
- Documentation : nouveau § "Piège #1 : sélecteurs qui retournent un nouveau tableau / objet" dans `docs/05-STATE-MANAGEMENT.md` pour éviter la régression.

## [1.2.1] — 2025-03 — Stabilité + FAQ/CGU à jour

### Corrigé
- **Page blanche au chargement** quand l'utilisateur avait en localStorage des commandes au format pré-v1.2 (sans `subOrders`/`paymentStatus`/`deliveryCode`/`timeline`). Cause : le store rehydratait des données incompatibles avec le nouveau code et l'UI crashait silencieusement.
- **Versioning du store Zustand** : ajout de `version: 3` et fonction `migrate` qui purge automatiquement les données antérieures.
- **`onRehydrateStorage`** ajouté : détecte à chaud les commandes corrompues et les purge sans casser l'app.
- **`ErrorBoundary` global** (`src/components/ui/ErrorBoundary.tsx`) : empêche les pages blanches en affichant un écran d'erreur lisible avec actions de récupération (recharger / réinitialiser).
- **Listeners globaux** `error` et `unhandledrejection` dans `main.tsx` pour logger les erreurs asynchrones non capturées.
- **`try/catch`** défensif autour de l'hydratation du thème dans `main.tsx`.

### Mis à jour
- **FAQ complètement refondue** :
  - Nouvelle catégorie **"Confiance & sécurité"** (la plus importante) placée en premier
  - 5 nouvelles questions expliquant l'escrow, le code de livraison, le refus, l'arbitrage
  - Mise à jour des questions existantes pour mentionner les nouveaux processus
  - Ajout de questions multi-vendeurs (1 commande, plusieurs colis, plusieurs codes)
  - +3 questions vendeurs (confiance à l'expédition, refus client, paiement)
- **Conditions Générales complètement refondues** (17 articles vs 11 avant) :
  - Article 2 : les 4 parties prenantes (client, vendeur, livreur, KamerShop)
  - Article 4 : commandes multi-vendeurs (décomposition automatique)
  - Article 5 : système d'escrow détaillé (mécanique, légal)
  - Article 6 : livraison multi-vendeurs (frais par vendeur)
  - Article 7 : **code de confirmation à 4 chiffres** (nouveau)
  - Article 8 : refus à la livraison (procédure, remboursement)
  - Article 9 : litiges et arbitrage (procédure 48h)
  - Article 11 : obligations vendeurs (interdiction paiement hors-plateforme, commission 8%)
  - Article 12 : rôle et responsabilité KamerShop (ce que la plateforme garantit et ne garantit pas)
  - Article 14 : RGPD camerounais (loi 2010-012)
- **Documentation** : nouveau § dans `docs/09-MAINTENANCE.md` sur le debug page blanche et la procédure de migration de schéma

## [1.2.0] — 2025-03 — Système de confiance (Escrow + livraison)

### Ajouté
- **Système d'escrow** : KamerShop séquestre l'argent jusqu'à confirmation de réception
- **12 statuts logistiques** : `pending` → `confirmed` → `awaiting_pickup` → `picked_up` → `in_transit` → `out_for_delivery` → `delivered_pending_confirmation` → `delivered` (+ branches `delivery_failed`, `refused`, `cancelled`, `disputed`)
- **Code de livraison à 4 chiffres** : généré par sub-order, vérifié par le client à la réception
- **Timeline d'audit** : chaque transition de statut est tracée (qui, quand, pourquoi)
- **Système de wallet** : transactions financières (escrow_in, escrow_release, commission, refund, payout) avec calcul de solde par compte
- **Page client `MyOrdersPage`** : accessible depuis le menu utilisateur
  - Codes de livraison affichés en grand
  - Confirmation de réception avec saisie du code
  - Bouton "Refuser le colis" avec dialogue de raison
- **Onglet admin `WalletView`** : vue financière complète
  - Argent en séquestre, commissions perçues, total encaissé/remboursé
  - Solde KamerShop + soldes vendeurs (à verser)
  - Historique filtrable des transactions
- **`SellerOrders` v2** : actions contextuelles selon le statut, bandeau "argent sécurisé"
- **`OrderList` admin v2** : actions courrier (admin = super-arbitre), affichage du code de livraison
- **Composants UI réutilisables** : `StatusPill`, `PaymentStatusPill`, `EscrowBadge`, `OrderTimeline`
- **Email automatique au client** avec ses codes de livraison à la création de commande
- **Email au vendeur** à chaque changement de statut critique (vente, libération de fonds)
- **Documentation** : nouveau `docs/12-ESCROW-AND-DELIVERY.md`

### Modifié
- `OrderStatus` étendu de 5 à 12 valeurs (anciennes valeurs `shipped` retirées, remplacées par `picked_up`, `in_transit`, `out_for_delivery`)
- `addOrder` distingue désormais paiement prépayé (entre immédiatement en escrow) vs cash (escrow à la livraison)
- `transitionSubOrder` remplace `updateSubOrderStatus` et gère tous les side-effects (wallet, notifs, emails, stock)
- `confirmDelivery` (nouveau) : action client validant le code à 4 chiffres
- `walletBalance(account)` : calcul live du solde d'un compte
- Nouveaux paramètres dans `ShopSettings` : déjà présents (`commissionRate`, `perSellerShipping`)
- Restitution automatique du stock en cas de refus/annulation

### Notes de migration
- Les anciennes commandes avec statut `shipped` doivent être migrées vers `in_transit` ou `out_for_delivery`
- Recommandé : **Paramètres admin → Réinitialiser les données**

## [1.1.0] — 2025-03 — Marketplace multi-vendeurs

### Ajouté
- **Refonte des commandes** en pattern `Order` + N `SubOrder` (une par vendeur)
- Nouveau type `SubOrder` avec `commission` et `sellerPayout` calculés
- Helpers `src/data/orderUtils.ts` :
  - `groupCartBySeller`, `buildSubOrders`, `computeGroupShipping`
  - `computeGlobalStatus`, `recomputeOrderTotals`
- Actions store : `updateSubOrderStatus`, `cartGroupedBySeller`, `cartShipping`
- **CartSidebar** affiche désormais le panier groupé par vendeur (si > 1)
- **ChexkoutForm** récap étape 2 regroupé par vendeur + badge "N vendeurs"
- **OrderList** admin affiche chaque sub-order avec statut indépendant
- Nouvelle page **`SellerOrders`** : le vendeur voit uniquement ses ventes
- **SellerPage** avec système d'onglets (Produits / Mes ventes)
- Stats vendeur recalculées via sub-orders (revenue = payout réel)
- Notification + email auto envoyés au vendeur à chaque vente
- 2 nouveaux paramètres admin : `perSellerShipping`, `commissionRate`
- Documentation : nouveau `docs/11-MULTI-SELLER.md`

### Modifié
- `addOrder` génère automatiquement les sub-orders et envoie les notifications par vendeur
- Statut global de la commande **calculé** depuis les sous-statuts (cascade reverse)
- `updateOrderStatus` admin → cascade sur tous les sub-orders
- Frais de livraison recalculés par vendeur (chacun peut gagner la livraison gratuite)
- Type `Order.subOrders: SubOrder[]` désormais obligatoire

### Notes de migration
- Les anciennes commandes (sans `subOrders`) sont incohérentes après cette mise à jour
- Voir `docs/11-MULTI-SELLER.md` § "Migration des données existantes" pour le script de migration
- Ou plus simple : **Paramètres admin → Réinitialiser les données**

## [1.0.0] — 2025-03

### Ajouté
- Page **FAQ** complète avec recherche, filtres par catégorie, accordéon, CTA WhatsApp
- Page **Conditions Générales d'Utilisation** avec sommaire navigable et bouton imprimer
- Données FAQ bilingues dans `src/data/faq.ts` (18 questions, 6 catégories)
- Navigation footer fonctionnelle vers FAQ et CGU
- Documentation technique complète dans `docs/` (10 documents + index)
- `README.md` principal du projet
- `CHANGELOG.md`

### Modifié
- Type `Page` exporté depuis `App.tsx` pour usage dans `Header` et `Footer`
- `Footer` accepte désormais une prop `onNavigate` pour la navigation interne

## [0.4.0] — 2025-03

### Ajouté
- **Upload d'images produits** : drag & drop, multi-images (jusqu'à 5), compression auto (max 800px, qualité 0.82)
- Composant `ImageUploader` réutilisable avec prévisualisation et réorganisation
- Composant `ProductImage` avec fallback automatique sur l'icône lucide
- Helper `compressImage` dans `src/utils/imageUtils.ts`
- Espace vendeur enrichi (`SellerPage`) : stats temps réel, grille de produits, CRUD complet
- Champs `images`, `sellerName` ajoutés au type `Product`

### Modifié
- `ProductForm` intègre l'uploader d'images en haut + icônes en fallback repliable
- `ProductCard`, `CartSidebar`, `ChexkoutForm`, `ProductList`, `OrderList` affichent les images uploadées
- Vendeurs ne peuvent pas marquer leurs produits "Vedette" (réservé admin)

## [0.3.0] — 2025-03

### Ajouté
- **Système de rôles complet** : `client`, `seller`, `admin`
- **Validation manuelle des vendeurs** : statut `pending` → `active` / `rejected`
- Système de **notifications admin** (badge sidebar, marquage lu, mark-all-read)
- Système d'**emails simulés** avec historique consultable
- Page de statut **SellerPage** différenciée selon `sellerStatus`
- Onglets admin : **Vendeurs**, **Notifications**, **Emails envoyés**
- **Mode sombre / clair** avec persistance localStorage
- **Internationalisation FR / EN** (i18next + react-i18next)
- ~200 clés de traduction réparties par section
- Toggle langue + thème dans le `Header`
- Authentification obligatoire pour passer une commande

### Modifié
- Suppression de **tous les emojis** dans le code (remplacés par `lucide-react`)
- Catégories produits en clés techniques (`electronics`, `fashion`...) traduites via i18n
- Statuts commandes en anglais technique (`pending`, `confirmed`...)
- Header avec menu utilisateur, badges unread, sélecteur thème/langue

## [0.2.0] — 2025-02

### Ajouté
- Architecture complète **KamerShop** : Header, Footer, ProductGrid, CartSidebar
- Checkout en 2 étapes (livraison → paiement)
- Génération de lien WhatsApp pour confirmation de commande
- Espace admin avec tableau de bord, gestion produits, gestion commandes, paramètres
- 12 produits seed (catalogue camerounais)
- Persistance localStorage via Zustand `persist`
- Schéma SQL Supabase complet (`supabase/schema.sql`) avec RLS

## [0.1.0] — 2025-01

### Ajouté
- Setup initial Vite + React 19 + TypeScript + Tailwind 4
- Configuration ESLint, TypeScript strict
- Premiers composants UI
