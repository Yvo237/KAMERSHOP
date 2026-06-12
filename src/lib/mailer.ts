/**
 * ============================================================================
 * KamerShop — Service d'envoi d'emails transactionnels
 * ============================================================================
 * Appelle l'Edge Function /api/send-email (Resend).
 * VITE_PAYMENT_API_URL doit être configuré en production.
 * ============================================================================
 */

export interface EmailPayload {
  to: string;
  subject: string;
  body: string;
  link?: string;
}

export interface EmailResult {
  ok: boolean;
  providerId?: string;
  error?: string;
}

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL ?? "";
const API_BASE = import.meta.env.VITE_PAYMENT_API_URL ?? "";

/**
 * Envoie un email transactionnel via l'Edge Function Resend.
 * Si SUPABASE_URL est configuré, utilise la Supabase Edge Function.
 * Fallback sur VITE_PAYMENT_API_URL pour compatibilité Vercel.
 */
export async function sendTransactionalEmail(
  payload: EmailPayload,
): Promise<EmailResult> {
  // Priorité : Supabase Edge Function
  if (SUPABASE_URL) {
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        return { ok: true, providerId: data.id };
      }
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err.error || `HTTP ${res.status}` };
    } catch (e: any) {
      return { ok: false, error: e?.message || "Erreur réseau" };
    }
  }

  // Fallback : VITE_PAYMENT_API_URL (Vercel)
  if (!API_BASE) {
    return { ok: false, error: "API email non configurée" };
  }

  try {
    const res = await fetch(`${API_BASE}/send-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err.error || `HTTP ${res.status}` };
    }

    const data = await res.json();
    return { ok: true, providerId: data.id };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Erreur réseau" };
  }
}
