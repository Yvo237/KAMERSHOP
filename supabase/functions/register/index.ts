import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, handleCors, json } from "../_shared/cors.ts";

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
  const rateLimit = checkRateLimit(ip);
  if (!rateLimit) {
    return json({ error: "rate_limit", raw: "Trop de tentatives. Réessayez dans 60 secondes." }, 429);
  }

  let body: {
    email: string; password: string; fullName: string;
    role: "client" | "seller" | "admin"; shopName?: string; phone?: string;
  };
  try { body = await req.json(); }
  catch { return json({ error: "JSON invalide" }, 400); }

  const { email, password, fullName, role, shopName, phone } = body;
  if (!email || !password || !fullName || !role) {
    return json({ error: "Champs manquants" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) {
    return json({ error: "Variables serveur manquantes" }, 503);
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authUser, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role, shop_name: shopName ?? null, phone: phone ?? null },
  });

  if (createError) {
    const isEmailUsed = createError.message.toLowerCase().includes("already");
    return json({
      error: isEmailUsed ? "email_used" : "signup_error",
      raw: createError.message,
    }, 400);
  }

  if (!authUser?.user?.id) {
    return json({ error: "signup_error", raw: "Aucun ID retourné" }, 500);
  }

  const userId = authUser.user.id;
  const now = new Date().toISOString();

  const { error: profileError } = await adminClient.from("profiles").upsert({
    id: userId, email, full_name: fullName, role,
    phone: phone ?? null, shop_name: shopName ?? null,
    seller_status: role === "seller" ? "pending" : null,
    created_at: now, updated_at: now,
  }, { onConflict: "id" });

  if (profileError) {
    return json({ error: "profile_creation_failed", raw: profileError.message }, 500);
  }

  return json({
    ok: true,
    user: {
      id: userId, email, fullName,
      role, phone: phone ?? undefined,
      shopName: role === "seller" ? shopName : undefined,
      sellerStatus: role === "seller" ? "pending" : undefined,
      createdAt: now,
    },
  });
});

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 5;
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
