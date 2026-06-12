import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleCors, json } from "../../_shared/cors.ts";

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
  if (!checkRateLimit(ip)) {
    return json({ error: "rate_limit", raw: "Trop de requêtes. Réessayez dans 60 secondes." }, 429);
  }

  let body: {
    provider: "mtn" | "orange"; amount: number;
    payerPhone: string; orderId: string; description?: string;
  };
  try { body = await req.json(); }
  catch { return json({ error: "JSON invalide" }, 400); }

  const { provider, amount, payerPhone, orderId, description } = body;
  if (!provider || !amount || !payerPhone || !orderId) {
    return json({ error: "Champs manquants" }, 400);
  }

  const apiUrl = Deno.env.get("PAYMENT_API_URL") ?? "";

  if (provider === "mtn") {
    const subKey = Deno.env.get("MTN_MOMO_SUBSCRIPTION_KEY") ?? "";
    const apiUser = Deno.env.get("MTN_MOMO_API_USER") ?? "";
    const apiKey = Deno.env.get("MTN_MOMO_API_KEY") ?? "";
    const env = Deno.env.get("MTN_MOMO_ENV") ?? "sandbox";
    const callbackUrl = Deno.env.get("MTN_MOMO_CALLBACK_URL") ?? "";

    if (!subKey || !apiUser || !apiKey) {
      const ref = `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      return json({ ok: true, transactionRef: ref });
    }

    const tokenRes = await fetch(
      `https://${env === "production" ? "proxy.momoapi.mtn.com" : "sandbox.momodeveloper.mtn.com"}/collection/token/`,
      {
        method: "POST",
        headers: {
          "Authorization": `Basic ${btoa(`${apiUser}:${apiKey}`)}`,
          "Ocp-Apim-Subscription-Key": subKey,
        },
      },
    );
    const tokenData = await tokenRes.json();
    const token = tokenData.access_token;
    if (!token) return json({ error: "Échec auth MTN MoMo" }, 502);

    const xref = `${orderId}-${Date.now()}`;
    const payRes = await fetch(
      `https://${env === "production" ? "proxy.momoapi.mtn.com" : "sandbox.momodeveloper.mtn.com"}/collection/v1_0/requesttopay`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "X-Reference-Id": xref,
          "X-Target-Environment": env === "production" ? "production" : "sandbox",
          "Ocp-Apim-Subscription-Key": subKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: String(amount),
          currency: "EUR",
          externalId: orderId,
          payer: { partyIdType: "MSISDN", partyId: payerPhone },
          payerMessage: description || `Achat KamerShop ${orderId}`,
          payeeNote: "Paiement KamerShop",
        }),
      },
    );

    if (!payRes.ok) {
      return json({ error: `MTN MoMo error: ${payRes.status}` }, 502);
    }

    return json({ ok: true, transactionRef: xref });

  } else if (provider === "orange") {
    const clientId = Deno.env.get("OM_CLIENT_ID") ?? "";
    const clientSecret = Deno.env.get("OM_CLIENT_SECRET") ?? "";
    const merchantKey = Deno.env.get("OM_MERCHANT_KEY") ?? "";

    if (!clientId || !clientSecret || !merchantKey) {
      const ref = `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      return json({ ok: true, transactionRef: ref });
    }

    const tokenRes = await fetch("https://api.orange.com/oauth/v3/token", {
      method: "POST",
      headers: {
        "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: new URLSearchParams({ grant_type: "client_credentials" }),
    });
    const tokenData = await tokenRes.json();
    const token = tokenData.access_token;
    if (!token) return json({ error: "Échec auth Orange Money" }, 502);

    const xref = `${orderId}-${Date.now()}`;
    const payRes = await fetch(
      "https://api.orange.com/orange-money-webpay/dev/v1/webpayment",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          merchant_key: merchantKey,
          currency: "XAF",
          order_id: orderId,
          amount: amount,
          reference: xref,
          description: description || `Achat KamerShop ${orderId}`,
          lang: "fr",
        }),
      },
    );

    if (!payRes.ok) {
      return json({ error: `Orange Money error: ${payRes.status}` }, 502);
    }

    return json({ ok: true, transactionRef: xref });
  }

  return json({ error: "Provider inconnu" }, 400);
});

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW = 60_000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}
