-- ============================================================================
-- KamerShop — Seed : Création du compte administrateur
-- ============================================================================
--
-- INSTRUCTIONS :
--   1. Remplacez PASSWORD_PLACEHOLDER ci-dessous par un mot de passe fort (min. 12 car.)
--   2. Ouvrez Supabase Dashboard → SQL Editor
--   3. Collez et exécutez CE FICHIER ENTIER
--   4. Changez le mot de passe immédiatement après la première connexion
--      (via l'app KamerShop → Mot de passe oublié)
--
-- ⚠️  SÉCURITÉ : NE JAMAIS hardcoder un mot de passe en clair dans un commit.
--     Remplacez PASSWORD_PLACEHOLDER ci-dessous par un mot de passe fort via
--     votre CI/CD, ou créez l'admin manuellement depuis Supabase Dashboard.
--
-- CE SCRIPT :
--   - Crée l'utilisateur dans auth.users (Supabase Auth)
--   - Crée le profil dans public.profiles avec role = 'admin'
--   - Est IDEMPOTENT : peut être rejoué sans erreur (ON CONFLICT DO NOTHING)
-- ============================================================================

-- ── Étape 1 : Créer l'utilisateur dans Supabase Auth ────────────────────────
-- On utilise la fonction admin de Supabase pour créer un user sans email de conf
DO $$
DECLARE
  v_user_id uuid;
  v_email   text := 'admin@kamershop.cm';
  v_password text := 'PASSWORD_PLACEHOLDER';  -- 🔐 REMPLACER par un mot de passe fort (min 12 car.)
  v_exists  boolean;
BEGIN
  -- Vérifier si l'user existe déjà
  SELECT EXISTS (
    SELECT 1 FROM auth.users WHERE email = v_email
  ) INTO v_exists;

  IF v_exists THEN
    RAISE NOTICE 'Utilisateur % existe déjà — mise à jour du profil uniquement.', v_email;
    SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
  ELSE
    -- Créer l'utilisateur avec mot de passe hashé
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      role,
      aud
    )
    VALUES (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      v_email,
      crypt(v_password, gen_salt('bf')),
      now(),                                    -- email confirmé d'office
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Administrateur KamerShop","role":"admin"}'::jsonb,
      now(),
      now(),
      'authenticated',
      'authenticated'
    )
    RETURNING id INTO v_user_id;

    RAISE NOTICE 'Utilisateur admin créé avec ID : %', v_user_id;
  END IF;

  -- ── Étape 2 : Créer / mettre à jour le profil dans public.profiles ─────────
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    seller_status,
    created_at,
    updated_at
  )
  VALUES (
    v_user_id,
    v_email,
    'Administrateur KamerShop',
    'admin',
    null,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE
    SET role       = 'admin',
        full_name  = 'Administrateur KamerShop',
        updated_at = now();

  RAISE NOTICE '✅ Profil admin mis à jour pour %', v_email;
END;
$$;

-- ── Vérification finale ──────────────────────────────────────────────────────
SELECT
  u.id,
  u.email,
  u.email_confirmed_at IS NOT NULL AS email_confirmed,
  p.role,
  p.full_name,
  p.created_at
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
WHERE u.email = 'admin@kamershop.cm';

-- Si tout est bon vous verrez une ligne avec :
--   email             : admin@kamershop.cm
--   email_confirmed   : true
--   role              : admin
--   full_name         : Administrateur KamerShop
