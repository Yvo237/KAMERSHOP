import { create } from "zustand";
import { persist } from "zustand/middleware";
import { supabase } from "../lib/supabase";
import type {
  AdminNotification,
  CartItem,
  EmailLog,
  Language,
  Order,
  OrderStatus,
  Product,
  ShopSettings,
  SubOrder,
  Theme,
  TimelineEvent,
  User,
  WalletTransaction,
} from "./types";
import {
  buildSubOrders, recomputeOrderTotals,
  allowedTransitions,
} from "./orderUtils";
import { sendTransactionalEmail } from "../lib/mailer";
import { persistAdminNotification } from "../lib/realtime";

interface StoreState {
  // Catalog
  products: Product[];
  addProduct: (p: Omit<Product, "id" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  removeProduct: (id: string) => void;

  // Cart
  cart: CartItem[];
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (product: Product, qty?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  cartTotal: () => number;
  cartCount: () => number;

  // Orders
  orders: Order[];
  addOrder: (
    o: Omit<Order, "id" | "createdAt" | "status" | "subOrders" | "paymentStatus">
  ) => Order;
  updateOrderStatus: (id: string, status: OrderStatus) => void;

  /**
   * Action principale de transition logistique.
   * `by` indique qui déclenche la transition (et donc quelles règles s'appliquent).
   * Déclenche automatiquement :
   *   - création d'un TimelineEvent
   *   - mouvement wallet si nécessaire (escrow_in, payout, refund)
   *   - notifications
   */
  transitionSubOrder: (
    orderId: string,
    subOrderId: string,
    newStatus: OrderStatus,
    by: "seller" | "courier" | "client" | "admin" | "system",
    options?: { note?: string; refusalReason?: string; byName?: string }
  ) => { ok: boolean; error?: string };

  /**
   * Enregistre la remise physique du colis (par l'admin ou le livreur).
   * - Pour la livraison à domicile : le coursier KamerShop a remis au client
   * - Pour l'expédition : le colis a été déposé à l'agence du transporteur
   *
   * Démarre la fenêtre d'auto-confirmation (3j domicile, 7j expédition).
   * Le client est notifié et peut contester pendant cette fenêtre.
   */
  recordHandoff: (
    orderId: string,
    subOrderId: string,
    handoff: Omit<import("./types").DeliveryHandoff, "autoConfirmAt">,
  ) => { ok: boolean; error?: string };

  /**
   * Le client conteste la livraison (problème avec le colis).
   * Bloque la libération automatique et passe en "disputed".
   * L'admin doit ensuite arbitrer.
   */
  contestDelivery: (
    orderId: string,
    subOrderId: string,
    reason: string,
  ) => { ok: boolean; error?: string };

  /**
   * Le client confirme manuellement (avant la fin de la fenêtre auto).
   * Optionnel mais améliore l'expérience : libère les fonds plus vite au vendeur.
   */
  confirmDeliveryNow: (
    orderId: string,
    subOrderId: string,
  ) => { ok: boolean; error?: string };

  /**
   * Cron d'auto-confirmation : passe tous les sub-orders dont autoConfirmAt
   * est dépassé en "delivered". Appelé au boot et toutes les minutes.
   */
  runAutoConfirmations: () => number;

  // ===== Favoris (par utilisateur) =====
  /**
   * Map userId → productId[]. Chaque utilisateur a sa propre liste.
   * On utilise un objet indexé plutôt qu'un array pour éviter de retourner
   * un nouveau tableau à chaque sélecteur (piège React #185).
   */
  wishlistByUser: Record<string, string[]>;
  toggleWishlist: (productId: string) => void;

  // Trésorerie (anciennement "wallet" — renommé côté UI pour grand public)
  walletTransactions: WalletTransaction[];
  /** Solde d'un compte (kamershop, seller:<id>, client:<id>) à un instant T */
  walletBalance: (account: string) => number;
  /** @internal Ajoute une transaction (utilisé par transitionSubOrder) */
  _addWalletTx: (tx: Omit<WalletTransaction, "id" | "createdAt">) => void;



  // NOTE : on retire volontairement les helpers `cartGroupedBySeller` et `cartShipping`
  // du store. Ils retournaient un nouvel array/objet à chaque appel et provoquaient
  // une boucle infinie quand utilisés comme sélecteur Zustand (React error #185).
  // Les composants doivent désormais s'abonner à `cart` et dériver avec `useMemo`
  // en appelant directement les helpers de `data/orderUtils.ts`.

  // Auth
  currentUser: User | null;
  setCurrentUser: (u: User | null) => void;

  // Vendeurs (chargés depuis Supabase table profiles)
  refreshUsers: () => void;
  users: User[];
  approveSeller: (id: string) => void;
  rejectSeller: (id: string) => void;
  suspendSeller: (id: string) => void;

  // Notifications (admin inbox)
  notifications: AdminNotification[];
  addNotification: (n: Omit<AdminNotification, "id" | "createdAt" | "read">) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  unreadCount: () => number;

  // Emails transactionnels (journal local + envoi réel via /api/send-email)
  emails: EmailLog[];
  sendEmail: (e: Omit<EmailLog, "id" | "sentAt">) => void;

  // Settings
  settings: ShopSettings;
  updateSettings: (patch: Partial<ShopSettings>) => void;

  // UI preferences
  theme: Theme;
  language: Language;
  setTheme: (t: Theme) => void;
  setLanguage: (l: Language) => void;

  // Data management
  loading: boolean;
  _ready: boolean;
  loadFromSupabase: () => Promise<void>;
  resetData: () => void;
  importData: (data: Partial<Pick<StoreState, "products" | "orders" | "settings">>) => void;
}

const defaultSettings: ShopSettings = {
  shopName: "KamerShop",
  whatsappNumber: "237690000000",
  currency: "FCFA",
  freeShippingThreshold: 50000,
  // Livraison à domicile Douala/Yaoundé
  defaultShipping: 2000,
  perSellerShipping: 1500,
  // Expédition transporteur autres villes (plus cher car partenaire tiers)
  expeditionShipping: 3500,
  perSellerExpedition: 2500,
  commissionRate: 0.08,       // 8% sur les ventes vendeurs
  adminEmail: "yvovami@gmail.com",
};

function genId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      loading: true,
      _ready: false,
      products: [],

      addProduct: (p) => {
        const np: Product = { ...p, id: genId("p"), createdAt: new Date().toISOString() };
        set({ products: [np, ...get().products] });
        supabase.db.products.create(p).then((created) => {
          if (created) set({ products: get().products.map((pr) => pr.id === np.id ? created : pr) });
        }).catch(() => {});
        return np;
      },
      updateProduct: (id, patch) => {
        set({ products: get().products.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
        supabase.db.products.update(id, patch).catch(() => {});
      },
      removeProduct: (id) => {
        set({ products: get().products.filter((p) => p.id !== id) });
        supabase.db.products.remove(id).catch(() => {});
      },

      cart: [],
      cartOpen: false,
      openCart: () => set({ cartOpen: true }),
      closeCart: () => set({ cartOpen: false }),

      addToCart: (product, qty = 1) => {
        const existing = get().cart.find((c) => c.product.id === product.id);
        if (existing) {
          set({
            cart: get().cart.map((c) =>
              c.product.id === product.id
                ? { ...c, quantity: Math.min(c.quantity + qty, product.stock) }
                : c
            ),
          });
        } else {
          set({ cart: [...get().cart, { product, quantity: qty }] });
        }
        set({ cartOpen: true });
      },
      removeFromCart: (productId) =>
        set({ cart: get().cart.filter((c) => c.product.id !== productId) }),
      updateQty: (productId, qty) =>
        set({
          cart: get()
            .cart.map((c) =>
              c.product.id === productId
                ? { ...c, quantity: Math.max(1, Math.min(qty, c.product.stock)) }
                : c
            )
            .filter((c) => c.quantity > 0),
        }),
      clearCart: () => set({ cart: [] }),
      cartTotal: () => get().cart.reduce((s, c) => s + c.product.price * c.quantity, 0),
      cartCount: () => get().cart.reduce((s, c) => s + c.quantity, 0),

      orders: [],
      walletTransactions: [],
      wishlistByUser: {},

      loadFromSupabase: async () => {
        if (get()._ready) return;
        try {
          const [products, settings, orders, wallet] = await Promise.all([
            supabase.db.products.list(),
            supabase.db.settings.get(),
            supabase.db.orders.list(),
            supabase.db.wallet.list(),
          ]);
          const currentUser = get().currentUser;
          let wishlistByUser = get().wishlistByUser;
          if (currentUser) {
            const wl = await supabase.db.wishlist.list(currentUser.id);
            wishlistByUser = { ...wishlistByUser, [currentUser.id]: wl };
          }
          set({
            products: products.length > 0 ? products : [],
            settings: settings ?? get().settings,
            orders,
            walletTransactions: wallet,
            wishlistByUser,
            loading: false,
            _ready: true,
          });
        } catch {
          set({ loading: false, _ready: true });
        }
      },

      toggleWishlist: (productId) => {
        const user = get().currentUser;
        if (!user) return;
        const uid = user.id;
        const current = get().wishlistByUser[uid] || [];
        const updated = current.includes(productId)
          ? current.filter((id) => id !== productId)
          : [...current, productId];
        set({ wishlistByUser: { ...get().wishlistByUser, [uid]: updated } });
        supabase.db.wishlist.toggle(uid, productId).catch(() => {});
      },

      addOrder: (o) => {
        const id = genId("CMD");
        const settings = get().settings;
        // Toute commande est prépayée (Mobile Money obligatoire) :
        // l'argent est déjà en escrow à la création → statut direct "confirmed".
        const initialStatus: OrderStatus = "confirmed";
        // Les frais varient selon la ville du client (livraison vs expédition)
        const subOrders = buildSubOrders(
          o.items, id, settings, initialStatus, o.customer.city,
        );

        const subtotal = subOrders.reduce((s, so) => s + so.subtotal, 0);
        const shipping = subOrders.reduce((s, so) => s + so.shipping, 0);
        const total = subtotal + shipping;

        const no: Order = {
          ...o,
          id,
          subOrders,
          subtotal,
          shipping,
          total,
          createdAt: new Date().toISOString(),
          status: initialStatus,
          // L'argent est déjà en séquestre (paiement Mobile Money capturé avant la création).
          paymentStatus: "in_escrow",
        };
        set({ orders: [no, ...get().orders] });

        // Décrément du stock
        set({
          products: get().products.map((p) => {
            const item = o.items.find((i) => i.product.id === p.id);
            return item ? { ...p, stock: Math.max(0, p.stock - item.quantity) } : p;
          }),
        });

        // Enregistrement du mouvement ESCROW_IN au wallet KamerShop
        get()._addWalletTx({
          type: "escrow_in",
          amount: total,
          account: "kamershop",
          relatedOrderId: id,
          note: `Paiement reçu de ${o.customer.fullName} - ${total} FCFA placé en séquestre`,
        });

        // Notifications + emails par vendeur
        for (const sub of subOrders) {
          if (sub.sellerId !== "kamershop") {
            const securityMsg = "L'argent est sécurisé dans notre séquestre - vous pouvez expédier en toute confiance.";

            get().addNotification({
              type: "new_order",
              title: `Nouvelle vente : ${sub.sellerName}`,
              message: `${sub.id} - ${sub.items.length} article(s) - ${sub.sellerPayout} FCFA net`,
              relatedId: sub.id,
            });
            // L'email vendeur est stocké dans sub.sellerEmail (renseigné lors de l'addOrder)
            if (sub.sellerEmail) {
              get().sendEmail({
                to: sub.sellerEmail,
                subject: `[KamerShop] Nouvelle commande - ${sub.id}`,
                body: `Bonjour ${sub.sellerName},\n\nVous avez une nouvelle commande !\n\nRéférence : ${sub.id}\nClient : ${o.customer.fullName} (${o.customer.city})\nArticles : ${sub.items.length}\nMontant brut : ${sub.subtotal} FCFA\nCommission KamerShop : ${sub.commission} FCFA\nVOTRE VERSEMENT : ${sub.sellerPayout} FCFA\n\n${securityMsg}\n\nProchaines étapes :\n1. Connectez-vous à votre espace vendeur\n2. Préparez et emballez le colis\n3. Cliquez sur "Colis prêt pour ramassage"\n\nL'équipe KamerShop`,
              });
            }
          }
        }

        // Email au client avec son code de livraison
        if (o.customer.email) {
          const codesText = subOrders
            .map((s) => `- ${s.sellerName} : code ${s.deliveryCode}`)
            .join("\n");
          get().sendEmail({
            to: o.customer.email,
            subject: `[KamerShop] Confirmation de votre commande ${id}`,
            body: `Bonjour ${o.customer.fullName},\n\nMerci pour votre commande ${id} d'un montant de ${total} FCFA.\n\nIMPORTANT - Codes de livraison :\nÀ la réception de chaque colis, le livreur vous demandera un code à 4 chiffres. Communiquez-lui le bon code UNIQUEMENT après avoir vérifié le produit. Si le produit n'est pas conforme, ne donnez PAS le code et signalez-nous le problème.\n\n${codesText}\n\nVotre argent est protégé : il ne sera versé au vendeur qu'après confirmation de la livraison.\n\nL'équipe KamerShop`,
          });
        }

        // Persister dans Supabase
        supabase.db.orders.create(no).catch(() => {});

        return no;
      },

      updateOrderStatus: (orderId, status) => {
        // Cascade : applique le statut à TOUS les sub-orders éligibles via transitionSubOrder
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return;
        for (const sub of order.subOrders) {
          get().transitionSubOrder(orderId, sub.id, status, "admin");
        }
      },

      transitionSubOrder: (orderId, subOrderId, newStatus, by, options) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: "Order not found" };
        const sub = order.subOrders.find((s) => s.id === subOrderId);
        if (!sub) return { ok: false, error: "SubOrder not found" };

        // Validation des transitions (l'admin a tous les droits)
        const allowed = allowedTransitions(sub.status, by);
        if (!allowed.includes(newStatus)) {
          return { ok: false, error: `Transition ${sub.status} → ${newStatus} non autorisée pour ${by}` };
        }

        const now = new Date().toISOString();
        const event: TimelineEvent = {
          at: now, status: newStatus, by,
          byName: options?.byName,
          note: options?.note,
        };

        // Update sub-order
        const updatedSub: SubOrder = {
          ...sub,
          status: newStatus,
          timeline: [...sub.timeline, event],
          refusalReason: newStatus === "refused" ? options?.refusalReason : sub.refusalReason,
          deliveryConfirmedAt: newStatus === "delivered" ? now : sub.deliveryConfirmedAt,
          payoutReleasedAt: newStatus === "delivered" ? now : sub.payoutReleasedAt,
        };

        // Side-effects financiers
        // (Plus de cas "cash à la livraison" : tout est prépayé Mobile Money.)

        // Livraison confirmée par le client → libération au vendeur
        if (newStatus === "delivered") {
          if (updatedSub.sellerId !== "kamershop") {
            get()._addWalletTx({
              type: "escrow_release",
              amount: updatedSub.sellerPayout,
              account: `seller:${updatedSub.sellerId}`,
              relatedOrderId: orderId,
              relatedSubOrderId: subOrderId,
              note: `Libération du paiement pour livraison confirmée (${updatedSub.id})`,
            });
            get()._addWalletTx({
              type: "commission",
              amount: updatedSub.commission,
              account: "kamershop",
              relatedOrderId: orderId,
              relatedSubOrderId: subOrderId,
              note: `Commission ${(get().settings.commissionRate * 100).toFixed(0)}% sur ${updatedSub.id}`,
            });
          }

          // Notifier le vendeur via son email stocké dans le sub-order
          if (updatedSub.sellerEmail) {
            get().sendEmail({
              to: updatedSub.sellerEmail,
              subject: `[KamerShop] Versement en cours - ${updatedSub.id}`,
              body: `Bonjour ${updatedSub.sellerName},\n\nBonne nouvelle ! Le client a confirmé la réception de la commande ${updatedSub.id}.\n\nMontant libéré : ${updatedSub.sellerPayout} FCFA\nVersement sur votre Mobile Money sous 48 heures.\n\nMerci de votre confiance,\nL'équipe KamerShop`,
            });
          }
        }

        // Refus / annulation → remboursement client (l'argent est toujours en escrow
        // puisque tout est prépayé)
        if (newStatus === "refused" || newStatus === "cancelled") {
          const refundAmount = updatedSub.subtotal + updatedSub.shipping;
          get()._addWalletTx({
            type: "refund",
            amount: refundAmount,
            account: `client:${order.userId}`,
            relatedOrderId: orderId,
            relatedSubOrderId: subOrderId,
            note: `Remboursement (${newStatus === "refused" ? "refus client" : "annulation"})`,
          });

          // Restituer le stock
          set({
            products: get().products.map((p) => {
              const item = updatedSub.items.find((i) => i.product.id === p.id);
              return item ? { ...p, stock: p.stock + item.quantity } : p;
            }),
          });

          // Notifier vendeur + admin
          get().addNotification({
            type: "info",
            title: newStatus === "refused" ? "Colis refusé par le client" : "Sub-commande annulée",
            message: `${updatedSub.id} (${updatedSub.sellerName}) - ${options?.refusalReason || options?.note || "Aucune raison fournie"}`,
            relatedId: updatedSub.id,
          });
        }

        // 4. Litige
        if (newStatus === "disputed") {
          get().addNotification({
            type: "info",
            title: "LITIGE OUVERT - arbitrage requis",
            message: `${updatedSub.id} - ${options?.refusalReason || "Voir le détail"}`,
            relatedId: updatedSub.id,
          });
        }

        // Persiste l'ordre mis à jour
        set({
          orders: get().orders.map((o) => {
            if (o.id !== orderId) return o;
            const newSubs = o.subOrders.map((s) => (s.id === subOrderId ? updatedSub : s));
            const recomputed = recomputeOrderTotals({ ...o, subOrders: newSubs });

            // Calcul du paymentStatus global
            const allDelivered = newSubs.every((s) => s.status === "delivered" || s.status === "cancelled" || s.status === "refused");
            const someDelivered = newSubs.some((s) => s.status === "delivered");
            const allRefundedOrCancelled = newSubs.every((s) => s.status === "cancelled" || s.status === "refused");

            let newPaymentStatus = recomputed.paymentStatus;
            if (allRefundedOrCancelled && o.paymentStatus !== "awaiting_payment") {
              newPaymentStatus = "refunded";
            } else if (allDelivered && someDelivered) {
              newPaymentStatus = "released";
            } else if (someDelivered) {
              newPaymentStatus = "partially_released";
            }

            return { ...recomputed, paymentStatus: newPaymentStatus };
          }),
        });

        // Persister dans Supabase
        supabase.db.orders.updateSubOrder(orderId, updatedSub).catch(() => {});

        return { ok: true };
      },

      recordHandoff: (orderId, subOrderId, handoff) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: "Commande introuvable" };
        const sub = order.subOrders.find((s) => s.id === subOrderId);
        if (!sub) return { ok: false, error: "Sous-commande introuvable" };

        // La remise n'est possible que si le colis est sorti en livraison
        // (out_for_delivery) ou en transit (pour les expéditions)
        const allowedFrom: import("./types").OrderStatus[] = [
          "out_for_delivery", "in_transit",
        ];
        if (!allowedFrom.includes(sub.status)) {
          return {
            ok: false,
            error: `Impossible d'enregistrer la remise : la commande doit être au statut "En cours de livraison" ou "En transit" (actuel : ${sub.status})`,
          };
        }

        // Calcul de la date d'auto-confirmation
        const handoffDate = new Date(handoff.handoffAt);
        const fenetreJours = handoff.mode === "home_delivery" ? 3 : 7;
        const autoConfirmAt = new Date(
          handoffDate.getTime() + fenetreJours * 24 * 60 * 60 * 1000,
        ).toISOString();

        const completeHandoff: import("./types").DeliveryHandoff = {
          ...handoff,
          autoConfirmAt,
        };

        // Update sub-order : statut + handoff
        set({
          orders: get().orders.map((o) => {
            if (o.id !== orderId) return o;
            const newSubs: SubOrder[] = o.subOrders.map((s) => {
              if (s.id !== subOrderId) return s;
              const event: TimelineEvent = {
                at: handoff.handoffAt,
                status: "delivered_pending_confirmation",
                by: "admin",
                byName: handoff.handoffBy,
                note: handoff.mode === "home_delivery"
                  ? `Remis au client à domicile par ${handoff.handoffBy}. Confirmation auto le ${new Date(autoConfirmAt).toLocaleDateString("fr-FR")} si pas de contestation.`
                  : `Déposé à l'agence ${handoff.carrierName} (${handoff.pickupAddress || "?"}). Code retrait : ${handoff.carrierTrackingNumber || "?"}. Confirmation auto le ${new Date(autoConfirmAt).toLocaleDateString("fr-FR")} si pas de contestation.`,
              };
              return {
                ...s,
                status: "delivered_pending_confirmation" as OrderStatus,
                handoff: completeHandoff,
                timeline: [...s.timeline, event],
              };
            });
            return recomputeOrderTotals({ ...o, subOrders: newSubs });
          }),
        });

        // Notification client + email
        const updated = get().orders.find((o) => o.id === orderId);
        const updatedSub = updated?.subOrders.find((s) => s.id === subOrderId);
        if (updated && updatedSub) {
          get().addNotification({
            type: "info",
            title: handoff.mode === "home_delivery"
              ? `Colis ${subOrderId} remis au client`
              : `Colis ${subOrderId} déposé à l'agence`,
            message: `${updated.customer.fullName} - confirmation auto le ${new Date(autoConfirmAt).toLocaleDateString("fr-FR")}`,
            relatedId: subOrderId,
          });

          if (updated.customer.email) {
            const isHome = handoff.mode === "home_delivery";
            get().sendEmail({
              to: updated.customer.email,
              subject: isHome
                ? `[KamerShop] Colis livré - ${subOrderId}`
                : `[KamerShop] Votre colis est disponible à l'agence - ${subOrderId}`,
              body: isHome
                ? `Bonjour ${updated.customer.fullName},\n\nVotre colis ${subOrderId} (${updatedSub.sellerName}) vient de vous être remis par notre coursier.\n\nSi tout est conforme, vous n'avez rien à faire : la commande sera automatiquement validée le ${new Date(autoConfirmAt).toLocaleDateString("fr-FR")} et le vendeur sera payé.\n\nSi vous rencontrez un problème (produit endommagé, non conforme...), connectez-vous à votre espace "Mes commandes" et cliquez sur "Signaler un problème" AVANT cette date.\n\nMerci de votre confiance,\nL'équipe KamerShop`
                : `Bonjour ${updated.customer.fullName},\n\nBonne nouvelle ! Votre colis ${subOrderId} (${updatedSub.sellerName}) est disponible au retrait.\n\nLieu : agence ${handoff.carrierName}\nAdresse : ${handoff.pickupAddress || "(voir contact transporteur)"}\nCode/Bordereau de retrait : ${handoff.carrierTrackingNumber || "(à demander)"}\n\nPensez à venir avec une pièce d'identité.\n\nIMPORTANT : Une fois le colis retiré, vous avez 7 jours pour signaler un problème depuis votre espace "Mes commandes". Sans contestation, la commande sera automatiquement validée le ${new Date(autoConfirmAt).toLocaleDateString("fr-FR")}.\n\nMerci,\nL'équipe KamerShop`,
            });
          }
        }

        return { ok: true };
      },

      contestDelivery: (orderId, subOrderId, reason) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: "Commande introuvable" };
        const sub = order.subOrders.find((s) => s.id === subOrderId);
        if (!sub) return { ok: false, error: "Sous-commande introuvable" };

        if (sub.status !== "delivered_pending_confirmation") {
          return {
            ok: false,
            error: "La contestation n'est possible qu'après la remise du colis et avant la confirmation.",
          };
        }

        // Vérifier qu'on est encore dans la fenêtre de contestation
        if (sub.handoff?.autoConfirmAt) {
          if (new Date() > new Date(sub.handoff.autoConfirmAt)) {
            return {
              ok: false,
              error: "Le délai de contestation est dépassé. Contactez notre support.",
            };
          }
        }

        return get().transitionSubOrder(orderId, subOrderId, "disputed", "client", {
          byName: order.customer.fullName,
          refusalReason: reason,
          note: `Contestation client : ${reason}`,
        });
      },

      confirmDeliveryNow: (orderId, subOrderId) => {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: "Commande introuvable" };
        const sub = order.subOrders.find((s) => s.id === subOrderId);
        if (!sub) return { ok: false, error: "Sous-commande introuvable" };

        if (sub.status !== "delivered_pending_confirmation") {
          return { ok: false, error: "Cette commande n'est pas en attente de confirmation." };
        }

        return get().transitionSubOrder(orderId, subOrderId, "delivered", "client", {
          byName: order.customer.fullName,
          note: "Confirmation manuelle par le client",
        });
      },

      runAutoConfirmations: () => {
        const now = new Date();
        let count = 0;
        const subs: { orderId: string; subId: string }[] = [];

        // Récupérer toutes les sub-orders éligibles (sans muter en pleine itération)
        for (const o of get().orders) {
          for (const s of o.subOrders) {
            if (
              s.status === "delivered_pending_confirmation" &&
              s.handoff?.autoConfirmAt &&
              new Date(s.handoff.autoConfirmAt) <= now
            ) {
              subs.push({ orderId: o.id, subId: s.id });
            }
          }
        }

        for (const { orderId, subId } of subs) {
          const res = get().transitionSubOrder(orderId, subId, "delivered", "system", {
            byName: "Auto-confirmation",
            note: "Confirmation automatique (délai de contestation dépassé)",
          });
          if (res.ok) {
            // Marquer comme auto-confirmé
            set({
              orders: get().orders.map((o) => {
                if (o.id !== orderId) return o;
                return {
                  ...o,
                  subOrders: o.subOrders.map((s) =>
                    s.id === subId ? { ...s, autoConfirmed: true } : s,
                  ),
                };
              }),
            });
            count++;
          }
        }
        return count;
      },

      _addWalletTx: (tx: Omit<WalletTransaction, "id" | "createdAt">) => {
        const full: WalletTransaction = {
          ...tx,
          id: genId("WTX"),
          createdAt: new Date().toISOString(),
        };
        set({ walletTransactions: [full, ...get().walletTransactions] });
        supabase.db.wallet.add(tx).catch(() => {});
      },

      walletBalance: (account) => {
        return get().walletTransactions.reduce((sum, tx) => {
          if (tx.account !== account) return sum;
          // Crédits
          if (tx.type === "escrow_in" || tx.type === "escrow_release" || tx.type === "commission" || tx.type === "refund") {
            return sum + tx.amount;
          }
          // Débits
          if (tx.type === "payout") return sum - tx.amount;
          return sum;
        }, 0);
      },

      // helpers panier groupé : intentionnellement retirés (cf. note interface ci-dessus)

      currentUser: null,
      setCurrentUser: (u) => set({ currentUser: u }),

      users: [],

      refreshUsers: () => {
        // Chargement des vendeurs depuis Supabase en arrière-plan
        supabase.auth.listSellers().then((sellers) => {
          set({ users: sellers });
        }).catch(() => {/* silencieux */});
      },

      approveSeller: (id) => {
        const targetUser = get().users.find((u) => u.id === id);
        supabase.auth.updateSellerStatus(id, "active").then(({ error }) => {
          if (error) return;
          if (targetUser) {
            get().sendEmail({
              to: targetUser.email,
              subject: "Votre compte vendeur est activé - KamerShop",
              body: `Bonjour ${targetUser.fullName},\n\nBonne nouvelle ! Votre compte vendeur "${targetUser.shopName ?? "KamerShop"}" a été approuvé.\n\nVous pouvez maintenant vous connecter et commencer à vendre vos produits.\n\nBienvenue dans la famille KamerShop,\nL'équipe KamerShop`,
              link: `${window.location.origin}/login`,
            });
          }
          const cu = get().currentUser;
          if (cu?.id === id) set({ currentUser: { ...cu, sellerStatus: "active" } });
          get().refreshUsers();
        });
      },

      rejectSeller: (id) => {
        const targetUser = get().users.find((u) => u.id === id);
        supabase.auth.updateSellerStatus(id, "rejected").then(({ error }) => {
          if (error) return;
          if (targetUser) {
            get().sendEmail({
              to: targetUser.email,
              subject: "Votre demande vendeur - KamerShop",
              body: `Bonjour ${targetUser.fullName},\n\nAprès examen, votre demande de compte vendeur n'a pas pu être acceptée à ce stade.\n\nN'hésitez pas à contacter notre support pour plus d'informations.\n\nCordialement,\nL'équipe KamerShop`,
            });
          }
          get().refreshUsers();
        });
      },

      suspendSeller: (id) => {
        supabase.auth.updateSellerStatus(id, "pending").then(() => {
          get().refreshUsers();
        });
      },

      notifications: [],
      addNotification: (n) => {
        const notif: AdminNotification = {
          ...n,
          id: genId("notif"),
          read: false,
          createdAt: new Date().toISOString(),
        };
        // Stocker localement (toujours, même en prod pour affichage immédiat)
        set({ notifications: [notif, ...get().notifications] });
        // Persister dans Supabase en arrière-plan (mode prod uniquement)
        // Le Realtime dispatche ensuite aux autres onglets / sessions admin
        persistAdminNotification(n).catch(() => {/* silencieux */});
      },
      markNotificationRead: (id) =>
        set({
          notifications: get().notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }),
      markAllNotificationsRead: () =>
        set({
          notifications: get().notifications.map((n) => ({ ...n, read: true })),
        }),
      unreadCount: () => get().notifications.filter((n) => !n.read).length,

      emails: [],
      sendEmail: (e) => {
        // 1. Stocker dans le journal local (admin → onglet "Emails envoyés")
        const log: EmailLog = {
          ...e,
          id: genId("mail"),
          sentAt: new Date().toISOString(),
        };
        set({ emails: [log, ...get().emails] });

        // 2. Envoyer réellement en arrière-plan (mode prod uniquement)
        sendTransactionalEmail({
          to: e.to,
          subject: e.subject,
          body: e.body,
          link: e.link,
        }).catch(() => {/* silencieux — le log local reste accessible */});
      },

      settings: defaultSettings,
      updateSettings: (patch) => {
        set({ settings: { ...get().settings, ...patch } });
        supabase.db.settings.update(patch).catch(() => {});
      },

      theme: (localStorage.getItem("kamershop_theme") as Theme) || "light",
      language: (localStorage.getItem("kamershop_lang") as Language) || "fr",
      setTheme: (t) => {
        localStorage.setItem("kamershop_theme", t);
        if (t === "dark") document.documentElement.classList.add("dark");
        else document.documentElement.classList.remove("dark");
        set({ theme: t });
      },
      setLanguage: (l) => {
        localStorage.setItem("kamershop_lang", l);
        set({ language: l });
      },

      resetData: () =>
        set({
          products: [],
          orders: [],
          cart: [],
          notifications: [],
          emails: [],
          walletTransactions: [],
          wishlistByUser: {},
          settings: defaultSettings,
        }),
      importData: (data) =>
        set({
          ...(data.products ? { products: data.products } : {}),
          ...(data.orders ? { orders: data.orders } : {}),
          ...(data.settings ? { settings: data.settings } : {}),
        }),
    }),
    {
      name: "kamershop-store",
      // v4 : suppression des données de démo (products.json vide),
      // suppression du seed admin hardcodé, mots de passe hashés dans le mock.
      version: 5,
      partialize: (s) => ({
        cart: s.cart,
        notifications: s.notifications,
        emails: s.emails,
        wishlistByUser: s.wishlistByUser,
        theme: s.theme,
        language: s.language,
      }),
      /**
       * Migration des anciennes versions du store.
       * Plutôt qu'essayer de migrer la donnée existante (risqué), on repart proprement
       * sur les seeds car les anciennes commandes n'avaient ni subOrders, ni paymentStatus,
       * ni deliveryCode, ni timeline. Les laisser passer ferait crasher l'UI.
       *
       * Le cart, les notifs et les emails sont aussi remis à zéro car ils référencent
       * potentiellement des anciennes données.
       */
      migrate: (_persistedState: any, fromVersion: number) => {
        // v4 et antérieur : produits, commandes, settings, wallet étaient en localStorage
        // v5 : ces données sont chargées depuis Supabase. On ne garde que le cart,
        //      wishlist, notifications, emails, theme, language du localStorage.
        if (fromVersion < 5) {
          return {
            cart: _persistedState.cart ?? [],
            wishlistByUser: _persistedState.wishlistByUser ?? {},
            notifications: _persistedState.notifications ?? [],
            emails: _persistedState.emails ?? [],
            theme: _persistedState.theme ?? "light",
            language: _persistedState.language ?? "fr",
          };
        }
        return _persistedState;
      },
      /**
       * Filet de sécurité : si pour une raison X la donnée persistée est corrompue
       * (sub-orders sans timeline, statut inconnu, etc.), on log et on repart neuf.
       */
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          try { localStorage.removeItem("kamershop-store"); } catch {/* noop */}
          return;
        }
        if (!state) return;
        // Rien à valider : les données serveur sont chargées depuis Supabase
      },
    }
  )
);

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
