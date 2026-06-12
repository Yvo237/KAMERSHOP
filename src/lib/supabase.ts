/**
 * ============================================================================
 * Client Supabase — KamerShop Production
 * ============================================================================
 * Authentification, gestion des profils et des vendeurs via Supabase Auth + BDD.
 * ============================================================================
 */

import { createClient } from "@supabase/supabase-js";
import type {
  Order, OrderStatus, PaymentMethod,
  PaymentStatus, Product, SellerStatus, ShopSettings,
  SubOrder, TimelineEvent, User, UserRole, WalletTransaction,
} from "../data/types";

// ─── Connexion Supabase ──────────────────────────────────────────────────────
// Les valeurs sont lues depuis le .env via import.meta.env.
// Ne JAMAIS hardcoder SUPABASE_URL ou SUPABASE_ANON_KEY dans le code source.
const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ?? "";

/** Client Supabase partagé dans toute l'application */
export const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storageKey: "kamershop_session",
  },
});

// Clé localStorage pour le cache du profil utilisateur courant
const AUTH_PROFILE_KEY = "kamershop_profile";

export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// ============================================================================
// Auth
// ============================================================================

export const supabase = {
  auth: {
    /**
     * Connexion avec email + mot de passe.
     * Récupère le profil complet depuis la table `profiles` après connexion.
     */
    async signInWithPassword({
      email,
      password,
    }: { email: string; password: string }) {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        const msg = error?.message?.toLowerCase() ?? "";
        // Email non confirmé (si confirmation email activée dans Supabase)
        if (msg.includes("email not confirmed")) {
          return { data: null, error: { code: "email_not_confirmed" } };
        }
        return { data: null, error: { code: "wrong_creds" } };
      }

      const profile = await getProfile(data.user.id);
      if (!profile) {
        return { data: null, error: { code: "wrong_creds" } };
      }

      // Bloquer les vendeurs non encore activés
      if (profile.role === "seller" && profile.sellerStatus !== "active") {
        const code =
          profile.sellerStatus === "rejected"
            ? "seller_rejected"
            : "seller_pending";
        return { data: { user: profile }, error: { code } };
      }

      cacheProfile(profile);
      return { data: { user: profile }, error: null };
    },

    /**
     * Inscription d'un nouvel utilisateur.
     *
     * Stratégie :
     *   1. Appelle /api/register (Edge Function) qui utilise la service_role
     *      pour créer l'utilisateur SANS email de confirmation → aucun rate limit.
     *   2. Si l'Edge Function n'est pas disponible (dev local sans Vercel),
     *      fallback sur le SDK Supabase standard.
     */
    async signUp({
      email,
      password,
      fullName,
      role,
      shopName,
      phone,
    }: {
      email: string;
      password: string;
      fullName: string;
      role: UserRole;
      shopName?: string;
      phone?: string;
    }) {
      // ── Tentative via Supabase Edge Function register ──────────────────────
      const functionsUrl = SUPABASE_URL
        ? `${SUPABASE_URL}/functions/v1/register`
        : null;

      if (functionsUrl) {
        try {
          const res = await fetch(functionsUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, fullName, role, shopName, phone }),
          });

          const result = await res.json();

          if (!res.ok || result.error) {
            const isEmailUsed =
              result.error === "email_used" ||
              (result.raw ?? "").toLowerCase().includes("already");
            return {
              data: null,
              error: {
                code: isEmailUsed ? "email_used" : (result.error ?? "signup_error"),
                raw: result.raw ?? result.error,
              },
            };
          }

          const user: User = result.user as User;
          if (role === "client") cacheProfile(user);
          return { data: { user }, error: null };

        } catch {
          // Edge Function indisponible → fallback SDK
        }
      }

      // ── Fallback : SDK Supabase standard ───────────────────────────────────
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, role, shop_name: shopName ?? null, phone: phone ?? null },
          emailRedirectTo: undefined,
        },
      });

      if (error) {
        const msg = error.message?.toLowerCase() ?? "";
        const isRateLimit = msg.includes("rate limit") || msg.includes("email rate");
        const isEmailUsed = msg.includes("already");
        return {
          data: null,
          error: {
            code: isRateLimit
              ? "rate_limit"
              : isEmailUsed
              ? "email_used"
              : "signup_error",
            raw: error.message,
          },
        };
      }

      const userId = data.user?.id ?? (data.session?.user?.id as string | undefined);

      if (!userId) {
        return {
          data: null,
          error: {
            code: "email_confirmation_required",
            raw: "Désactivez 'Confirm email' dans Supabase → Auth → Providers → Email",
          },
        };
      }

      const now = new Date().toISOString();
      const user: User = {
        id: userId,
        email,
        fullName,
        role,
        phone: phone ?? undefined,
        shopName: role === "seller" ? shopName : undefined,
        sellerStatus: role === "seller" ? ("pending" as SellerStatus) : undefined,
        createdAt: now,
      };

      // Upsert du profil (sécurité si le trigger SQL n'est pas actif)
      await supabaseClient
        .from("profiles")
        .upsert(
          {
            id: userId,
            email,
            full_name: fullName,
            role,
            phone: phone ?? null,
            shop_name: shopName ?? null,
            seller_status: role === "seller" ? "pending" : null,
            created_at: now,
            updated_at: now,
          },
          { onConflict: "id" },
        );

      if (role === "client") cacheProfile(user);
      return { data: { user }, error: null };
    },

    /** Déconnexion */
    async signOut() {
      await supabaseClient.auth.signOut();
      clearProfile();
      return { error: null };
    },

    /**
     * Envoie un email de réinitialisation de mot de passe.
     * Supabase envoie un lien sécurisé valable 1h à l'adresse fournie.
     * L'utilisateur clique sur le lien → redirigé vers la page de l'app
     * avec un token dans l'URL → il saisit son nouveau mot de passe.
     *
     * @param email  - Email de l'utilisateur
     * @param redirectTo - URL vers laquelle rediriger après clic sur le lien
     */
    async sendPasswordResetEmail(
      email: string,
    ): Promise<{ error: string | null }> {
      // On ne passe PAS de redirectTo : Supabase utilise le "Site URL"
      // configuré dans Dashboard → Authentication → URL Configuration.
      // C'est la méthode la plus fiable — plus de problème d'URL incorrecte.
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email);
      return { error: error?.message ?? null };
    },

    /**
     * Met à jour le mot de passe de l'utilisateur courant (connecté).
     * Requiert une session active (l'utilisateur doit être connecté).
     */
    async updatePassword(
      newPassword: string,
    ): Promise<{ error: string | null }> {
      const { error } = await supabaseClient.auth.updateUser({
        password: newPassword,
      });
      return { error: error?.message ?? null };
    },

    /**
     * (Admin uniquement) Envoie un email de réinitialisation à un utilisateur.
     * Appelé depuis l'espace admin pour aider un vendeur/client qui a perdu son mot de passe.
     */
    async adminSendPasswordReset(
      email: string,
    ): Promise<{ error: string | null }> {
      // Pas de redirectTo — Supabase utilise le Site URL du dashboard
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email);
      return { error: error?.message ?? null };
    },

    /**
     * Retourne le profil utilisateur depuis le cache localStorage.
     * Rapide, utilisé au boot pour éviter le flash de déconnexion.
     */
    getUser(): User | null {
      try {
        const raw = localStorage.getItem(AUTH_PROFILE_KEY);
        return raw ? (JSON.parse(raw) as User) : null;
      } catch {
        return null;
      }
    },

    /**
     * Recharge le profil depuis Supabase (appeler au boot de l'app).
     * Permet de détecter les changements de rôle / statut vendeur.
     */
    async refreshProfile(): Promise<User | null> {
      const {
        data: { user: authUser },
      } = await supabaseClient.auth.getUser();
      if (!authUser) {
        clearProfile();
        return null;
      }
      const profile = await getProfile(authUser.id);
      if (profile) cacheProfile(profile);
      return profile;
    },

    // ─── Gestion des vendeurs ───────────────────────────────────────────────

    /** Liste tous les vendeurs depuis la table profiles */
    async listSellers(): Promise<User[]> {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("role", "seller")
        .order("created_at", { ascending: false });

      if (error || !data) return [];
      return data.map(profileToUser);
    },

    /** Met à jour le statut d'un vendeur */
    async updateSellerStatus(
      sellerId: string,
      status: SellerStatus,
    ): Promise<{ error: string | null }> {
      const { error } = await supabaseClient
        .from("profiles")
        .update({
          seller_status: status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", sellerId);

      return { error: error?.message ?? null };
    },
  },

  // ============================================================================
  // Database CRUD — Produits, Commandes, Wallet, Paramètres
  // ============================================================================
  db: {
    // ─── Products ─────────────────────────────────────────────────────────────
    products: {
      async list(): Promise<Product[]> {
        const { data, error } = await supabaseClient
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });
        if (error || !data) return [];
        return data.map(productFromRow);
      },

      async create(p: Omit<Product, "id" | "createdAt">): Promise<Product | null> {
        const { data, error } = await supabaseClient
          .from("products")
          .insert({
            seller_id: p.sellerId ?? null,
            seller_name: p.sellerName ?? null,
            name: p.name,
            description: p.description ?? null,
            price: p.price,
            old_price: p.oldPrice ?? null,
            category: p.category,
            image: p.image,
            images: p.images ?? null,
            stock: p.stock,
            featured: p.featured ?? false,
          })
          .select()
          .single();
        if (error || !data) return null;
        return productFromRow(data);
      },

      async update(id: string, patch: Partial<Product>): Promise<void> {
        const upd: Record<string, unknown> = {};
        if (patch.name !== undefined) upd.name = patch.name;
        if (patch.description !== undefined) upd.description = patch.description;
        if (patch.price !== undefined) upd.price = patch.price;
        if (patch.oldPrice !== undefined) upd.old_price = patch.oldPrice;
        if (patch.category !== undefined) upd.category = patch.category;
        if (patch.image !== undefined) upd.image = patch.image;
        if (patch.images !== undefined) upd.images = patch.images;
        if (patch.stock !== undefined) upd.stock = patch.stock;
        if (patch.featured !== undefined) upd.featured = patch.featured;
        if (patch.sellerName !== undefined) upd.seller_name = patch.sellerName;
        upd.updated_at = new Date().toISOString();
        await supabaseClient.from("products").update(upd).eq("id", id);
      },

      async remove(id: string): Promise<void> {
        await supabaseClient.from("products").delete().eq("id", id);
      },
    },

    // ─── Orders ──────────────────────────────────────────────────────────────
    orders: {
      async list(): Promise<Order[]> {
        const { data: orders, error } = await supabaseClient
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false });
        if (error || !orders) return [];

        const result: Order[] = [];
        for (const o of orders) {
          const { data: subs } = await supabaseClient
            .from("sub_orders")
            .select("*")
            .eq("order_id", o.id)
            .order("created_at", { ascending: true });
          const { data: timeline } = await supabaseClient
            .from("timeline_events")
            .select("*")
            .in("sub_order_id", (subs ?? []).map((s) => s.id))
            .order("created_at", { ascending: true });
          result.push(orderFromRow(o, subs ?? [], timeline ?? []));
        }
        return result;
      },

      async create(order: Order): Promise<void> {
        await supabaseClient.from("orders").insert({
          id: order.id,
          user_id: order.userId,
          customer: order.customer,
          subtotal: order.subtotal,
          shipping: order.shipping,
          total: order.total,
          status: order.status,
          payment_method: order.paymentMethod,
          payment_status: order.paymentStatus,
          payment_details: order.paymentDetails ?? null,
        });

        for (const sub of order.subOrders) {
          await supabaseClient.from("sub_orders").insert({
            id: sub.id,
            order_id: sub.orderId,
            seller_id: sub.sellerId,
            seller_name: sub.sellerName,
            seller_city: sub.sellerCity,
            items: sub.items,
            subtotal: sub.subtotal,
            shipping: sub.shipping,
            commission: sub.commission,
            seller_payout: sub.sellerPayout,
            status: sub.status,
            delivery_code: sub.deliveryCode,
            courier_name: sub.courier?.name ?? null,
            courier_phone: sub.courier?.phone ?? null,
            tracking_note: sub.trackingNote ?? null,
          });

          for (const evt of sub.timeline) {
            await supabaseClient.from("timeline_events").insert({
              sub_order_id: sub.id,
              status: evt.status,
              by_role: evt.by,
              by_name: evt.byName ?? null,
              note: evt.note ?? null,
              created_at: evt.at,
            });
          }
        }
      },

      async updateSubOrder(orderId: string, sub: SubOrder): Promise<void> {
        await supabaseClient.from("sub_orders").update({
          status: sub.status,
          handoff: sub.handoff ?? null,
          delivery_confirmed_at: sub.deliveryConfirmedAt ?? null,
          auto_confirmed: sub.autoConfirmed ?? false,
          payout_released_at: sub.payoutReleasedAt ?? null,
          refusal_reason: sub.refusalReason ?? null,
          courier_name: sub.courier?.name ?? null,
          courier_phone: sub.courier?.phone ?? null,
          tracking_note: sub.trackingNote ?? null,
        }).eq("id", sub.id);

        for (const evt of sub.timeline) {
          try {
            await supabaseClient.from("timeline_events").insert({
              sub_order_id: sub.id,
              status: evt.status,
              by_role: evt.by,
              by_name: evt.byName ?? null,
              note: evt.note ?? null,
              created_at: evt.at,
            });
          } catch { /* silencieux */ }
        }

        const { data: subs } = await supabaseClient
          .from("sub_orders")
          .select("*")
          .eq("order_id", orderId);
        const allTerminal = (subs ?? []).every((s) =>
          ["cancelled", "refused", "delivered"].includes(s.status)
        );
        const someDelivered = (subs ?? []).some((s) => s.status === "delivered");
        let paymentStatus = "in_escrow";
        if (allTerminal && !someDelivered) paymentStatus = "refunded";
        else if (allTerminal && someDelivered) paymentStatus = "released";
        else if (someDelivered) paymentStatus = "partially_released";

        await supabaseClient.from("orders").update({
          payment_status: paymentStatus,
          updated_at: new Date().toISOString(),
        }).eq("id", orderId);
      },

      async updateGlobalStatus(orderId: string, status: OrderStatus): Promise<void> {
        await supabaseClient.from("orders").update({
          status,
          updated_at: new Date().toISOString(),
        }).eq("id", orderId);
      },
    },

    // ─── Settings ────────────────────────────────────────────────────────────
    settings: {
      async get(): Promise<ShopSettings | null> {
        const { data, error } = await supabaseClient
          .from("shop_settings")
          .select("*")
          .eq("id", 1)
          .single();
        if (error || !data) return null;
        return {
          shopName: data.shop_name ?? "KamerShop",
          whatsappNumber: data.whatsapp_number ?? "237690000000",
          currency: data.currency ?? "FCFA",
          freeShippingThreshold: data.free_shipping_threshold ?? 50000,
          defaultShipping: data.default_shipping ?? 2000,
          perSellerShipping: data.per_seller_shipping ?? 1500,
          expeditionShipping: data.expedition_shipping ?? 3500,
          perSellerExpedition: data.per_seller_expedition ?? 2500,
          commissionRate: data.commission_rate ?? 0.08,
          adminEmail: data.admin_email ?? "",
        };
      },

      async update(patch: Partial<ShopSettings>): Promise<void> {
        const upd: Record<string, unknown> = {};
        if (patch.shopName !== undefined) upd.shop_name = patch.shopName;
        if (patch.whatsappNumber !== undefined) upd.whatsapp_number = patch.whatsappNumber;
        if (patch.currency !== undefined) upd.currency = patch.currency;
        if (patch.freeShippingThreshold !== undefined) upd.free_shipping_threshold = patch.freeShippingThreshold;
        if (patch.defaultShipping !== undefined) upd.default_shipping = patch.defaultShipping;
        if (patch.perSellerShipping !== undefined) upd.per_seller_shipping = patch.perSellerShipping;
        if (patch.expeditionShipping !== undefined) upd.expedition_shipping = patch.expeditionShipping;
        if (patch.perSellerExpedition !== undefined) upd.per_seller_expedition = patch.perSellerExpedition;
        if (patch.commissionRate !== undefined) upd.commission_rate = patch.commissionRate;
        if (patch.adminEmail !== undefined) upd.admin_email = patch.adminEmail;
        upd.updated_at = new Date().toISOString();
        await supabaseClient.from("shop_settings").update(upd).eq("id", 1);
      },
    },

    // ─── Wallet ──────────────────────────────────────────────────────────────
    wallet: {
      async list(): Promise<WalletTransaction[]> {
        const { data, error } = await supabaseClient
          .from("wallet_transactions")
          .select("*")
          .order("created_at", { ascending: false });
        if (error || !data) return [];
        return data.map((r: Record<string, unknown>) => ({
          id: r.id as string,
          type: r.type as WalletTransaction["type"],
          amount: r.amount as number,
          account: r.account as string,
          relatedOrderId: (r.related_order_id as string) ?? undefined,
          relatedSubOrderId: (r.related_sub_order_id as string) ?? undefined,
          note: (r.note as string) ?? "",
          createdAt: r.created_at as string,
        }));
      },

      async add(tx: Omit<WalletTransaction, "id" | "createdAt">): Promise<void> {
        await supabaseClient.from("wallet_transactions").insert({
          type: tx.type,
          amount: tx.amount,
          account: tx.account,
          related_order_id: tx.relatedOrderId ?? null,
          related_sub_order_id: tx.relatedSubOrderId ?? null,
          note: tx.note ?? null,
        });
      },
    },

    // ─── Wishlist ────────────────────────────────────────────────────────────
    wishlist: {
      async list(userId: string): Promise<string[]> {
        const { data, error } = await supabaseClient
          .from("wishlists")
          .select("product_id")
          .eq("user_id", userId);
        if (error || !data) return [];
        return data.map((r) => r.product_id as string);
      },

      async toggle(userId: string, productId: string): Promise<boolean> {
        const existing = await supabaseClient
          .from("wishlists")
          .select("product_id")
          .eq("user_id", userId)
          .eq("product_id", productId)
          .maybeSingle();

        if (existing.data) {
          await supabaseClient.from("wishlists").delete()
            .eq("user_id", userId)
            .eq("product_id", productId);
          return false;
        }
        await supabaseClient.from("wishlists").insert({ user_id: userId, product_id: productId });
        return true;
      },
    },
  },
};

// ============================================================================
// Helpers internes
// ============================================================================

async function getProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error || !data) return null;
  return profileToUser(data);
}

function profileToUser(p: Record<string, unknown>): User {
  return {
    id: p.id as string,
    email: p.email as string,
    fullName: (p.full_name as string) ?? "",
    role: (p.role as UserRole) ?? "client",
    phone: (p.phone as string) ?? undefined,
    shopName: (p.shop_name as string) ?? undefined,
    sellerStatus: (p.seller_status as SellerStatus) ?? undefined,
    createdAt: (p.created_at as string) ?? new Date().toISOString(),
  };
}

function productFromRow(r: Record<string, unknown>): Product {
  return {
    id: r.id as string,
    name: r.name as string,
    description: (r.description as string) ?? "",
    price: r.price as number,
    oldPrice: (r.old_price as number) ?? undefined,
    category: r.category as Product["category"],
    image: (r.image as string) ?? "Package",
    images: (r.images as string[]) ?? undefined,
    stock: r.stock as number,
    featured: (r.featured as boolean) ?? false,
    sellerId: (r.seller_id as string) ?? undefined,
    sellerName: (r.seller_name as string) ?? undefined,
    createdAt: (r.created_at as string) ?? new Date().toISOString(),
  };
}

function orderFromRow(
  o: Record<string, unknown>,
  subs: Record<string, unknown>[],
  timeline: Record<string, unknown>[],
): Order {
  const timelineBySub = new Map<string, TimelineEvent[]>();
  for (const t of timeline) {
    const sid = t.sub_order_id as string;
    if (!timelineBySub.has(sid)) timelineBySub.set(sid, []);
    timelineBySub.get(sid)!.push({
      at: t.created_at as string,
      status: t.status as OrderStatus,
      by: t.by_role as TimelineEvent["by"],
      byName: (t.by_name as string) ?? undefined,
      note: (t.note as string) ?? undefined,
      location: (t.location as string) ?? undefined,
    });
  }

  const subOrders: SubOrder[] = subs.map((s) => {
    const handoff = s.handoff as Record<string, unknown> | null;
    return {
      id: s.id as string,
      orderId: s.order_id as string,
      sellerId: s.seller_id as string,
      sellerName: s.seller_name as string,
      sellerCity: (s.seller_city as string) ?? undefined,
      items: s.items as SubOrder["items"],
      subtotal: s.subtotal as number,
      shipping: s.shipping as number,
      commission: s.commission as number,
      sellerPayout: s.seller_payout as number,
      status: s.status as OrderStatus,
      deliveryCode: s.delivery_code as string,
      handoff: handoff ? {
        handoffAt: handoff.handoff_at as string,
        handoffBy: handoff.handoff_by as string,
        mode: handoff.mode as "home_delivery" | "carrier_pickup",
        carrierName: handoff.carrier_name as string | undefined,
        carrierTrackingNumber: handoff.carrier_tracking_number as string | undefined,
        pickupAddress: handoff.pickup_address as string | undefined,
        note: handoff.note as string | undefined,
        autoConfirmAt: handoff.auto_confirm_at as string,
      } : undefined,
      deliveryConfirmedAt: (s.delivery_confirmed_at as string) ?? undefined,
      autoConfirmed: (s.auto_confirmed as boolean) ?? false,
      payoutReleasedAt: (s.payout_released_at as string) ?? undefined,
      refusalReason: (s.refusal_reason as string) ?? undefined,
      proofUrl: (s.proof_url as string) ?? undefined,
      courier: s.courier_name
        ? { name: s.courier_name as string, phone: (s.courier_phone as string) ?? "" }
        : undefined,
      trackingNote: (s.tracking_note as string) ?? undefined,
      timeline: timelineBySub.get(s.id as string) ?? [],
    };
  });

  const customer = o.customer as Order["customer"];

  return {
    id: o.id as string,
    userId: o.user_id as string,
    customer,
    items: subOrders.flatMap((s) => s.items),
    subtotal: o.subtotal as number,
    shipping: o.shipping as number,
    total: o.total as number,
    paymentMethod: o.payment_method as PaymentMethod,
    paymentDetails: o.payment_details as Order["paymentDetails"] ?? undefined,
    status: o.status as OrderStatus,
    subOrders,
    paymentStatus: o.payment_status as PaymentStatus,
    createdAt: o.created_at as string,
  };
}

function cacheProfile(user: User): void {
  localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(user));
}

function clearProfile(): void {
  localStorage.removeItem(AUTH_PROFILE_KEY);
}
