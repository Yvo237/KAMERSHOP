/**
 * Helpers pour le découpage multi-vendeurs ET le système d'escrow.
 *
 * Workflow logistique (cf. docs/12-ESCROW-AND-DELIVERY.md) :
 *   pending → confirmed → awaiting_pickup → picked_up → in_transit
 *   → out_for_delivery → delivered_pending_confirmation → delivered
 *
 * Branches :
 *   * → cancelled (avant expédition uniquement)
 *   delivered_pending_confirmation → refused | disputed
 *   * → delivery_failed → retry ou refund
 */

import type {
  CartItem, Order, OrderStatus, ShopSettings, SubOrder, TimelineEvent,
} from "./types";
import { getCityMode } from "./cities";

export const KAMERSHOP_SELLER_ID = "kamershop";
export const KAMERSHOP_SELLER_NAME = "KamerShop";

interface SellerGroup {
  sellerId: string;
  sellerName: string;
  sellerCity?: string;
  items: CartItem[];
  subtotal: number;
}

/** Groupe les items du panier par vendeur. */
export function groupCartBySeller(cart: CartItem[]): SellerGroup[] {
  const map = new Map<string, SellerGroup>();
  for (const item of cart) {
    const sid = item.product.sellerId || KAMERSHOP_SELLER_ID;
    const sname = item.product.sellerName || KAMERSHOP_SELLER_NAME;
    if (!map.has(sid)) {
      map.set(sid, { sellerId: sid, sellerName: sname, items: [], subtotal: 0 });
    }
    const g = map.get(sid)!;
    g.items.push(item);
    g.subtotal += item.product.price * item.quantity;
  }
  return Array.from(map.values());
}

/**
 * Frais de livraison/expédition par vendeur, dépendant de la ville du client.
 *
 * Logique :
 *   - Si ville de livraison directe (Douala/Yaoundé) : tarifs `defaultShipping` (1er)
 *     et `perSellerShipping` (suivants).
 *   - Si ville d'expédition (autres) : tarifs `expeditionShipping` et `perSellerExpedition`,
 *     plus élevés car colis transporté par société tierce.
 *   - Livraison/expédition OFFERTE par vendeur si subtotal >= seuil de gratuité.
 *
 * NB : Le seuil de gratuité ne s'applique PAS à l'expédition (le transporteur est
 * payé indépendamment du chiffre d'affaires). Si vous voulez offrir l'expédition
 * sur les gros paniers, ajustez la condition ci-dessous.
 */
export function computeGroupShipping(
  group: SellerGroup,
  index: number,
  settings: ShopSettings,
  customerCity: string = "Douala",
): number {
  const mode = getCityMode(customerCity);

  if (mode === "delivery") {
    // Livraison à domicile (Douala / Yaoundé) - peut être offerte
    if (group.subtotal >= settings.freeShippingThreshold) return 0;
    return index === 0 ? settings.defaultShipping : settings.perSellerShipping;
  }

  // Expédition par transporteur (autres villes) - jamais offerte
  return index === 0 ? settings.expeditionShipping : settings.perSellerExpedition;
}

/** Génère un code à 4 chiffres lisible par téléphone (pas de 0 initial). */
export function generateDeliveryCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

/** Construit les sub-orders + initialise leur timeline + leur code de livraison. */
export function buildSubOrders(
  cart: CartItem[],
  orderId: string,
  settings: ShopSettings,
  initialStatus: OrderStatus = "pending",
  customerCity: string = "Douala",
): SubOrder[] {
  const groups = groupCartBySeller(cart);
  const now = new Date().toISOString();

  return groups.map((g, i) => {
    const shipping = computeGroupShipping(g, i, settings, customerCity);
    const commissionRate = g.sellerId === KAMERSHOP_SELLER_ID ? 0 : settings.commissionRate;
    const commission = Math.round(g.subtotal * commissionRate);

    const timeline: TimelineEvent[] = [{
      at: now, status: initialStatus, by: "system",
      note: "Commande créée",
    }];

    return {
      id: `SUB-${orderId.replace(/^CMD-/, "")}-${i + 1}`,
      orderId,
      sellerId: g.sellerId,
      sellerName: g.sellerName,
      sellerCity: g.sellerCity,
      items: g.items,
      subtotal: g.subtotal,
      shipping,
      commission,
      sellerPayout: g.subtotal - commission,
      status: initialStatus,
      deliveryCode: generateDeliveryCode(),
      timeline,
    };
  });
}

/**
 * Statut global d'une commande à partir des sous-statuts.
 * Logique : on prend la "moins avancée" des sub-orders non annulées.
 */
const STATUS_RANK: Record<OrderStatus, number> = {
  pending: 0,
  confirmed: 1,
  awaiting_pickup: 2,
  picked_up: 3,
  in_transit: 4,
  out_for_delivery: 5,
  delivered_pending_confirmation: 6,
  delivered: 7,
  delivery_failed: -1,    // exceptionnel
  refused: -2,
  cancelled: -3,
  disputed: -4,
};

export function computeGlobalStatus(subOrders: SubOrder[]): OrderStatus {
  if (subOrders.length === 0) return "pending";

  const active = subOrders.filter((s) =>
    s.status !== "cancelled" && s.status !== "refused"
  );

  if (active.length === 0) {
    // tous refusés ou annulés
    if (subOrders.every((s) => s.status === "cancelled")) return "cancelled";
    if (subOrders.every((s) => s.status === "refused")) return "refused";
    return "cancelled";
  }

  // Si UN sub-order est en litige → le tout est en litige (escalation)
  if (subOrders.some((s) => s.status === "disputed")) return "disputed";
  // Si UN sub-order a échoué la livraison → flag
  if (active.some((s) => s.status === "delivery_failed")) return "delivery_failed";

  // Sinon on prend la "moins avancée"
  const minRank = Math.min(...active.map((s) => STATUS_RANK[s.status]));
  const sub = active.find((s) => STATUS_RANK[s.status] === minRank);
  return sub?.status || "pending";
}

/** Recalcule les totaux d'une Order à partir de ses sub-orders (ignore les annulés/refusés). */
export function recomputeOrderTotals(order: Order): Order {
  const active = order.subOrders.filter((s) =>
    s.status !== "cancelled" && s.status !== "refused"
  );
  const subtotal = active.reduce((s, so) => s + so.subtotal, 0);
  const shipping = active.reduce((s, so) => s + so.shipping, 0);
  return {
    ...order,
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: computeGlobalStatus(order.subOrders),
    items: active.flatMap((s) => s.items),
  };
}

/**
 * Définit la transition autorisée pour un sub-order.
 * Retourne la liste des prochains statuts possibles selon l'acteur.
 */
export function allowedTransitions(
  current: OrderStatus,
  by: "seller" | "courier" | "client" | "admin" | "system"
): OrderStatus[] {
  // Le système (cron auto-confirmation) peut faire la transition critique
  if (by === "system") {
    if (current === "delivered_pending_confirmation") return ["delivered"];
    return [];
  }
  // L'admin peut tout faire (super-pouvoirs)
  if (by === "admin") {
    return [
      "pending", "confirmed", "awaiting_pickup", "picked_up", "in_transit",
      "out_for_delivery", "delivered_pending_confirmation", "delivered",
      "delivery_failed", "refused", "cancelled", "disputed",
    ];
  }

  if (by === "seller") {
    switch (current) {
      case "confirmed": return ["awaiting_pickup", "cancelled"];
      case "awaiting_pickup": return ["cancelled"];
      case "delivery_failed": return ["awaiting_pickup", "cancelled"];
      default: return [];
    }
  }

  if (by === "courier") {
    switch (current) {
      case "awaiting_pickup": return ["picked_up"];
      case "picked_up": return ["in_transit"];
      case "in_transit": return ["out_for_delivery"];
      case "out_for_delivery": return ["delivered_pending_confirmation", "delivery_failed"];
      default: return [];
    }
  }

  if (by === "client") {
    switch (current) {
      case "delivered_pending_confirmation": return ["delivered", "refused", "disputed"];
      default: return [];
    }
  }

  return [];
}

/** Libellé court d'un statut pour l'UI. */
export const STATUS_LABEL_KEY: Record<OrderStatus, string> = {
  pending: "status.pending",
  confirmed: "status.confirmed",
  awaiting_pickup: "status.awaitingPickup",
  picked_up: "status.pickedUp",
  in_transit: "status.inTransit",
  out_for_delivery: "status.outForDelivery",
  delivered_pending_confirmation: "status.deliveredPendingConfirmation",
  delivered: "status.delivered",
  delivery_failed: "status.deliveryFailed",
  refused: "status.refused",
  cancelled: "status.cancelled",
  disputed: "status.disputed",
};

/** Couleur Tailwind associée à chaque statut (badges, pills). */
export const STATUS_COLOR: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  awaiting_pickup: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  picked_up: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  in_transit: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  out_for_delivery: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  delivered_pending_confirmation: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  delivered: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  delivery_failed: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  refused: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  cancelled: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  disputed: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
};
