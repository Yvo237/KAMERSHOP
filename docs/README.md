# Documentation KamerShop

Bienvenue dans la documentation technique de **KamerShop**. Ce dossier contient tout ce qu'il faut pour prendre en main, maintenir et faire évoluer l'application.

## Ordre de lecture recommandé

### Pour découvrir le projet
1. [README principal](../README.md) — Vue d'ensemble et stack
2. [01 — Architecture](./01-ARCHITECTURE.md) — Comprendre les choix techniques
3. [02 — Démarrage](./02-GETTING-STARTED.md) — Installer et lancer en local

### Pour développer une fonctionnalité
4. [03 — Guide développeur](./03-DEVELOPER-GUIDE.md) — Conventions et patterns
5. [05 — État global](./05-STATE-MANAGEMENT.md) — Comprendre Zustand
6. [06 — i18n](./06-I18N.md) — Ajouter des traductions

### Pour comprendre la logique métier
7. [04 — Auth et rôles](./04-AUTH-AND-ROLES.md) — Client / Vendeur / Admin
8. [11 — Marketplace multi-vendeurs](./11-MULTI-SELLER.md) — Pattern Order + SubOrder
9. [12 — Escrow et livraison](./12-ESCROW-AND-DELIVERY.md) — Système de confiance + workflow logistique

### Pour passer en production
8. [07 — Migration Supabase](./07-SUPABASE-MIGRATION.md) — Remplacer le mock
9. [08 — Déploiement](./08-DEPLOYMENT.md) — Vercel, Netlify, etc.
10. [13 — Intégration paiement & déploiement gratuit](./13-PAYMENT-INTEGRATION.md) — MTN MoMo + Orange Money sur Vercel/Netlify
11. [14 — Emails & Notifications temps réel](./14-EMAIL-AND-REALTIME.md) — Resend + Supabase Realtime

### Pour exploiter au quotidien
10. [09 — Maintenance](./09-MAINTENANCE.md) — Mises à jour, debug, monitoring
11. [10 — Roadmap](./10-ROADMAP.md) — Améliorations connues

## Cas d'usage rapides

| Je veux... | Section à lire |
|------------|----------------|
| ...installer le projet | [02](./02-GETTING-STARTED.md) |
| ...ajouter une page | [03 § Ajouter une fonctionnalité](./03-DEVELOPER-GUIDE.md#cas-2--ajouter-une-page) |
| ...ajouter une langue | [06 § Ajouter une nouvelle langue](./06-I18N.md#ajouter-une-nouvelle-langue-ex-arabe-ar) |
| ...modifier la FAQ | Éditer `src/data/faq.ts` |
| ...modifier les CGU | Éditer la constante `SECTIONS` dans `src/components/pages/TermsPage.tsx` |
| ...brancher Supabase | [07](./07-SUPABASE-MIGRATION.md) |
| ...déployer sur Vercel | [08 § Option 1 — Vercel](./08-DEPLOYMENT.md#option-1--vercel-recommandé) |
| ...changer l'email admin | Paramètres admin OU `src/data/store.ts` (`defaultSettings.adminEmail`) |
| ...debug un upload d'image | [09 § Problème : les images uploadées ne s'affichent pas](./09-MAINTENANCE.md) |

## Conventions de cette documentation

- 📝 Tous les exemples de code sont en TypeScript
- 🇫🇷 Documentation en français (l'application supporte FR + EN)
- ✅ Chaque étape majeure est accompagnée d'une **checklist**
- 🔗 Les liens internes utilisent des chemins relatifs

## Conventions du projet

| Élément | Convention |
|---------|------------|
| Composants | PascalCase (`ProductCard.tsx`) |
| Hooks / utils | camelCase (`useStore`, `formatPrice`) |
| Types | PascalCase (`OrderStatus`) |
| Clés i18n | dot.notation (`admin.dashboardTitle`) |
| CSS | Tailwind uniquement, avec variant `dark:` obligatoire |
| Icônes | `lucide-react` uniquement, **pas d'emojis dans le code** |
| Commits | Conventional Commits (`feat:`, `fix:`, `docs:`) |

## Versionning

| Version | Date | Changements majeurs |
|---------|------|---------------------|
| 1.0.0 | 2025-03 | Mise en production initiale |

Voir [CHANGELOG](../CHANGELOG.md) pour le détail.

## Besoin d'aide ?

- **Issues GitHub** : pour les bugs et propositions d'évolution
- **Documentation** : ce dossier, à mettre à jour à chaque feature majeure
- **Support utilisateur final** : voir l'onglet FAQ de l'application

---

**Dernière mise à jour de la doc** : mars 2025
