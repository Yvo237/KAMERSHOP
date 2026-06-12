/**
 * ============================================================================
 * KamerShop — Client API Mobile Money (MTN MoMo + Orange Money)
 * ============================================================================
 *
 * Ce client appelle les Edge Functions backend qui détiennent les clés API
 * secrètes. Aucune clé secrète ne transite par le navigateur.
 *
 * CONFIGURATION REQUISE :
 *   VITE_PAYMENT_API_URL = /api  (dans .env)
 *
 * Flow paiement :
 *   1. initiatePayment()  → POST /api/momo/initiate  → pousse le USSD au client
 *   2. pollPaymentStatus() → GET /api/momo/status?ref=xxx → confirme le débit
 *   3. Si succès → createOrder() avec providerRef
 *   Si VITE_PAYMENT_API_URL absent → erreur explicite (plus de mode démo)
 * ============================================================================
 */

export type MomoProvider = "mtn" | "orange";

export interface InitiatePaymentInput {
  provider: MomoProvider;
  amount: number;            // FCFA entiers
  payerPhone: string;        // format international 237XXXXXXXXX
  orderId: string;           // référence CMD-xxx générée avant l'appel
  description?: string;
}

export interface InitiatePaymentResult {
  ok: boolean;
  transactionRef?: string;
  error?: string;
}

export type PaymentStatus = "pending" | "succeeded" | "failed" | "expired";

export interface PaymentStatusResult {
  status: PaymentStatus;
  providerRef?: string;
  reason?: string;
}

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL ?? "";
const API_URL = import.meta.env.VITE_PAYMENT_API_URL ?? "";

/** Vérifie que l'URL de l'API paiement est configurée */
function requireApiUrl(): string {
  // Priorité : Supabase Edge Function
  if (SUPABASE_URL) {
    return `${SUPABASE_URL}/functions/v1`;
  }
  if (!API_URL) {
    throw new Error(
      "[KamerShop] VITE_PAYMENT_API_URL n'est pas configurée. " +
      "Ajoutez VITE_PAYMENT_API_URL=/api dans votre fichier .env.",
    );
  }
  return API_URL;
}

/**
 * Démarre un paiement Mobile Money.
 * Appelle POST /api/momo/initiate qui déclenche le push USSD vers le téléphone du client.
 */
export async function initiatePayment(
  input: InitiatePaymentInput,
): Promise<InitiatePaymentResult> {
  try {
    const base = requireApiUrl();
    const res = await fetch(`${base}/momo/initiate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, error: err.error || `Erreur serveur HTTP ${res.status}` };
    }

    return await res.json();
  } catch (e: any) {
    if (e?.message?.includes("VITE_PAYMENT_API_URL")) throw e; // propager l'erreur de config
    return { ok: false, error: e?.message || "Erreur réseau" };
  }
}

/**
 * Interroge le statut d'une transaction (polling côté front, max 60s).
 * L'idéal est que le webhook Supabase ait déjà mis à jour la BDD ;
 * ce polling est le filet de sécurité si le webhook est retardé.
 */
export async function pollPaymentStatus(
  transactionRef: string,
  options: { intervalMs?: number; timeoutMs?: number } = {},
): Promise<PaymentStatusResult> {
  const base = requireApiUrl();
  const interval = options.intervalMs ?? 2000;
  const timeout = options.timeoutMs ?? 60_000;
  const start = Date.now();

  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(
        `${base}/momo/status?ref=${encodeURIComponent(transactionRef)}`,
      );
      if (res.ok) {
        const data: PaymentStatusResult = await res.json();
        if (data.status === "succeeded" || data.status === "failed") return data;
      }
    } catch {
      // on retentera
    }
    await new Promise((r) => setTimeout(r, interval));
  }

  return { status: "expired", reason: "Délai de confirmation dépassé (60s)." };
}

/**
 * Valide un numéro Mobile Money camerounais et retourne sa forme normalisée.
 *
 * Préfixes MTN   : 67x, 68x, 65[0-4], 24x
 * Préfixes Orange: 69x, 65[5-9], 25x
 * (indicatifs au 01/2025 — à mettre à jour si changement opérateur)
 */
export function validateCameroonianMobilePhone(
  phone: string,
  provider: MomoProvider,
): { valid: boolean; normalized?: string; reason?: string } {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("237") ? digits.slice(3) : digits;

  if (local.length !== 9) {
    return { valid: false, reason: "Le numéro doit comporter 9 chiffres (hors indicatif 237)." };
  }

  const p2 = local.slice(0, 2);
  const p3 = local.slice(0, 3);

  if (provider === "mtn") {
    const ok = p2 === "67" || p2 === "68" || p2 === "24" ||
               ["650", "651", "652", "653", "654"].includes(p3);
    if (!ok) return { valid: false, reason: "Ce numéro ne correspond pas à un compte MTN Mobile Money." };
  } else {
    const ok = p2 === "69" || p2 === "25" ||
               ["655", "656", "657", "658", "659"].includes(p3);
    if (!ok) return { valid: false, reason: "Ce numéro ne correspond pas à un compte Orange Money." };
  }

  return { valid: true, normalized: "237" + local };
}
