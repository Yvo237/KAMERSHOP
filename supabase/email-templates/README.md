# Templates d'emails KamerShop pour Supabase

## Comment configurer les templates dans Supabase Dashboard

### Étape 1 — Configurer le SMTP (pour envoyer depuis @kamershop.cm)

```
Supabase Dashboard
→ Authentication
→ SMTP Settings
→ Enable Custom SMTP

Host     : smtp.resend.com
Port     : 465 (SSL) ou 587 (TLS)
Username : resend
Password : re_VOTRE_CLE_RESEND
Sender   : KamerShop <noreply@kamershop.cm>
```

> Obtenez une clé API gratuite sur https://resend.com
> Vérifiez votre domaine kamershop.cm dans Resend → Domains

---

### Étape 2 — Configurer le template "Reset Password"

```
Supabase Dashboard
→ Authentication
→ Email Templates
→ Reset Password
```

**Subject :** Réinitialisation de votre mot de passe KamerShop

**Body (HTML) :** Coller le contenu du fichier `reset-password.html` ci-joint.

> La variable `{{ .ConfirmationURL }}` est automatiquement remplacée par Supabase
> avec le lien de reset contenant le token sécurisé.

---

### Étape 3 — Configurer l'URL de redirection autorisée

```
Supabase Dashboard
→ Authentication
→ URL Configuration

Site URL : https://votre-domaine.vercel.app

Redirect URLs (ajouter) :
  https://votre-domaine.vercel.app
  https://votre-domaine.vercel.app/**
  http://localhost:5173        (pour les tests locaux)
  http://localhost:5173/**
```

> IMPORTANT : Sans cette configuration, Supabase refusera les redirections
> vers votre domaine et le lien email ne fonctionnera pas.

---

### Étape 4 — Vérifier le flow complet

1. Demander un reset depuis l'app → KamerShop envoie l'email depuis noreply@kamershop.cm
2. Cliquer sur le lien dans l'email → redirigé vers votre app
3. L'app détecte l'événement PASSWORD_RECOVERY via onAuthStateChange
4. Affiche le formulaire "Nouveau mot de passe"
5. Saisir + confirmer → mot de passe mis à jour

---

## Autres templates disponibles

Vous pouvez personnaliser ces templates dans Supabase → Auth → Email Templates :

| Template | Usage |
|----------|-------|
| Confirm signup | Si "Confirm email" est activé (désactivé dans notre config) |
| **Reset Password** | ← Celui-ci, prioritaire |
| Magic Link | Si vous utilisez la connexion par lien (non utilisé) |
| Change Email | Si l'utilisateur change son email (non utilisé pour l'instant) |
