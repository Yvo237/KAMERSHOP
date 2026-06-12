import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, handleCors, json } from "../../_shared/cors.ts";

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const webhookSecret = Deno.env.get("WEBHOOK_SECRET") ?? "";
  if (webhookSecret) {
    const signature = req.headers.get("x-webhook-secret") ?? "";
    if (signature !== webhookSecret) {
      return json({ error: "Signature invalide" }, 401);
    }
  }

  let payload: Record<string, unknown>;
  try { payload = await req.json(); }
  catch { return json({ error: "JSON invalide" }, 400); }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (supabaseUrl && serviceKey) {
    const sb = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const orderId = (payload.externalId || payload.order_id || payload.orderId) as string;
    const providerRef = payload.id as string || payload.reference as string;
    const status = payload.status as string;
    const payerPhone = payload.payer?.partyId as string || payload.payer_phone as string;
    const amount = payload.amount ? parseInt(String(payload.amount), 10) : undefined;

    if (orderId && (status === "SUCCESSFUL" || status === "success")) {
      await sb.from("orders").update({
        payment_status: "in_escrow",
        payment_details: {
          payer_phone: payerPhone,
          provider_ref: providerRef,
          captured_at: new Date().toISOString(),
          amount,
        },
        updated_at: new Date().toISOString(),
      }).eq("id", orderId).catch(() => {});
    }
  }

  return json({ ok: true });
});
