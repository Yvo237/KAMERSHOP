import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, handleCors, json } from "../_shared/cors.ts";

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let payload: { to: string; subject: string; body: string; link?: string };
  try { payload = await req.json(); }
  catch { return json({ error: "JSON invalide" }, 400); }

  if (!payload.to || !payload.subject || !payload.body) {
    return json({ error: "Champs manquants : to, subject, body" }, 400);
  }

  const BREVO_KEY = Deno.env.get("BREVO_API_KEY") ?? "";
  const FROM_EMAIL = Deno.env.get("EMAIL_FROM") ?? "noreply@kamershop.cm";
  const FROM_NAME = "KamerShop";

  if (!BREVO_KEY) {
    return json({ error: "BREVO_API_KEY non configurée" }, 503);
  }

  let messageId: string | undefined;
  let sendError: string | undefined;

  try {
    const htmlBody = textToHtml(payload.body, payload.link);
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": BREVO_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: FROM_NAME, email: FROM_EMAIL },
        to: [{ email: payload.to }],
        subject: payload.subject,
        htmlContent: htmlBody,
        textContent: payload.body,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      messageId = data.messageId;
    } else {
      const err = await res.json().catch(() => ({}));
      sendError = err.message || `Brevo HTTP ${res.status}`;
    }
  } catch (e: any) {
    sendError = e?.message || "Erreur réseau Brevo";
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (supabaseUrl && serviceKey) {
    const sb = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await sb.from("email_logs").insert({
      recipient: payload.to, subject: payload.subject, body: payload.body,
      link: payload.link ?? null,
      status: sendError ? "failed" : "sent",
      provider_id: messageId ?? null, error: sendError ?? null,
      sent_at: sendError ? null : new Date().toISOString(),
    }).catch(() => {});
  }

  if (sendError) return json({ error: sendError }, 502);
  return json({ ok: true, id: messageId });
});

function textToHtml(text: string, link?: string): string {
  const escaped = text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/\n/g, "<br>");

  const linkBlock = link
    ? `<p style="margin-top:20px;"><a href="${link}" style="background:#10b981;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">Accéder</a></p>`
    : "";

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>KamerShop</title></head><body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;"><table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 20px;"><tr><td align="center"><table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;box-shadow:0 2px 8px rgba(0,0,0,.08);overflow:hidden;max-width:600px;"><tr><td style="background:linear-gradient(135deg,#10b981,#f59e0b);padding:32px 40px;"><p style="margin:0;font-size:28px;font-weight:900;color:#fff;letter-spacing:-0.5px;">KamerShop</p><p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,.85);">La marketplace camerounaise</p></td></tr><tr><td style="padding:40px;color:#1e293b;font-size:15px;line-height:1.7;">${escaped}${linkBlock}</td></tr><tr><td style="background:#f1f5f9;padding:24px 40px;border-top:1px solid #e2e8f0;"><p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">© ${new Date().getFullYear()} KamerShop — Akwa, Douala, Cameroun<br><a href="https://kamershop.cm" style="color:#10b981;">kamershop.cm</a> &nbsp;·&nbsp; <a href="mailto:contact@kamershop.cm" style="color:#10b981;">contact@kamershop.cm</a></p></td></tr></table></td></tr></table></body></html>`;
}
