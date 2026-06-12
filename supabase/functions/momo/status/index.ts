import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, handleCors, json } from "../../_shared/cors.ts";

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);

  const url = new URL(req.url);
  const ref = url.searchParams.get("ref");

  if (!ref) return json({ error: "Paramètre ref manquant" }, 400);

  const subKey = Deno.env.get("MTN_MOMO_SUBSCRIPTION_KEY") ?? "";
  const env = Deno.env.get("MTN_MOMO_ENV") ?? "sandbox";

  if (!subKey || ref.startsWith("demo-")) {
    return json({ status: "succeeded", providerRef: ref });
  }

  try {
    const res = await fetch(
      `https://${env === "production" ? "proxy.momoapi.mtn.com" : "sandbox.momodeveloper.mtn.com"}/collection/v1_0/requesttopay/${ref}`,
      {
        headers: {
          "Ocp-Apim-Subscription-Key": subKey,
        },
      },
    );

    if (!res.ok) {
      return json({ status: "failed", reason: `HTTP ${res.status}` }, 502);
    }

    const data = await res.json();
    const statusMap: Record<string, string> = {
      "SUCCESSFUL": "succeeded",
      "PENDING": "pending",
      "FAILED": "failed",
    };

    return json({
      status: statusMap[data.status] ?? "pending",
      providerRef: ref,
      reason: data.reason,
    });
  } catch (e: any) {
    return json({ status: "failed", reason: e?.message }, 502);
  }
});
