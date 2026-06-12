/// <reference types="vite/client" />

/**
 * Variables d'environnement Vite pour KamerShop.
 *
 * RÈGLE : toutes les variables exposées au navigateur DOIVENT commencer par VITE_
 * Les clés secrètes (service_role, clés API MTN/OM) sont dans les Edge Functions
 * sans préfixe VITE_ — elles ne sont jamais envoyées au client.
 */
interface ImportMetaEnv {
  // ─── Supabase ─────────────────────────────────────────────────────────────
  /** URL du projet Supabase ex: https://xxxxx.supabase.co */
  readonly VITE_SUPABASE_URL?: string;
  /**
   * Clé publique Supabase (anon/publishable).
   * Ancien format : eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   * Nouveau format : sb_publishable_xxxx...
   * Cette clé est PUBLIQUE — elle peut être dans le bundle frontend.
   * La clé service_role est PRIVÉE et ne doit JAMAIS être ici.
   */
  readonly VITE_SUPABASE_ANON_KEY?: string;

  // ─── Paiements ────────────────────────────────────────────────────────────
  /**
   * URL de base des Edge Functions de paiement.
   * Laisser vide → mode démo (aucun débit réel).
   * En prod : "/api" (même domaine) ou URL complète.
   */
  readonly VITE_PAYMENT_API_URL?: string;

  // ─── Config boutique ──────────────────────────────────────────────────────
  /** Numéro WhatsApp sans + ex: 237690000000 */
  readonly VITE_WHATSAPP_NUMBER?: string;
  /** Email admin pour les notifications système */
  readonly VITE_ADMIN_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
