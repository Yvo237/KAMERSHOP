/** Client API Mobile Money (MTN MoMo + Orange Money) */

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

function requireApiUrl(): string {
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
    if (e?.message?.includes("VITE_PAYMENT_API_URL")) throw e;
    return { ok: false, error: e?.message || "Erreur réseau" };
  }
}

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
    } catch { /* empty */ }
    await new Promise((r) => setTimeout(r, interval));
  }

  return { status: "expired", reason: "Délai de confirmation dépassé (60s)." };
}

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
