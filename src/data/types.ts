export type Category =
  | "electronics"
  | "fashion"
  | "home"
  | "beauty"
  | "food"
  | "sport"
  | "kids";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  oldPrice?: number;
  category: Category;
  image: string;             // nom d'icône lucide (fallback) ex: "Smartphone"
  images?: string[];         // URLs / data-URLs (base64) uploadées par le vendeur
  stock: number;
  featured?: boolean;
  sellerId?: string;
  sellerName?: string;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

/** Note 1-5 étoiles laissée par un client sur un produit. */
export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title?: string;
  comment: string;
  /** Achat vérifié si le client a une commande livrée contenant ce produit */
  verifiedPurchase: boolean;
  /** Compteur de "utile" (autres clients qui ont voté) */
  helpfulCount: number;
  createdAt: string;
}

/**
 * Statuts d'une sub-order, alignés sur le workflow logistique réel.
 *
 * Pipeline standard :
 *   pending → confirmed → awaiting_pickup → picked_up → in_transit
 *   → out_for_delivery → delivered_pending_confirmation → delivered
 *
 * Branches d'exception :
 *   delivery_failed (échec livraison) → renvoi vendeur ou retry
 *   refused (client refuse à la livraison) → remboursement
 *   cancelled (annulation avant expédition) → remboursement immédiat
 *   disputed (litige ouvert) → arbitrage admin
 */
export type OrderStatus =
  | "pending"                            // commande créée, paiement en attente
  | "confirmed"                          // paiement reçu (escrow), vendeur notifié
  | "awaiting_pickup"                    // vendeur a marqué le colis prêt
  | "picked_up"                          // livreur a récupéré
  | "in_transit"                         // en route inter-villes
  | "out_for_delivery"                   // en cours de livraison finale
  | "delivered_pending_confirmation"     // remis au client, attente du code
  | "delivered"                          // confirmé, argent libéré au vendeur
  | "delivery_failed"                    // échec livraison (client absent...)
  | "refused"                            // client a refusé à la réception
  | "cancelled"                          // annulé avant expédition
  | "disputed";                          // litige en cours d'arbitrage

/**
 * Modes de paiement supportés.
 *
 * KamerShop est en PAIEMENT D'AVANCE OBLIGATOIRE (toujours via Mobile Money).
 * Pas de paiement à la livraison : l'argent doit être en séquestre AVANT que le
 * vendeur n'expédie quoi que ce soit. C'est la condition pour garantir à la fois :
 *   - au vendeur qu'il sera payé même s'il expédie depuis Bafoussam vers Maroua,
 *   - au client que le séquestre KamerShop protège son argent jusqu'à confirmation.
 *
 * La carte bancaire et le cash à la livraison ont été retirés volontairement.
 */
export type PaymentMethod = "mobile_money" | "orange_money";

/**
 * État du paiement de la commande globale (vue escrow).
 *
 *   in_escrow          : KamerShop détient l'argent (cas par défaut à la création
 *                        puisque tout est prépayé)
 *   partially_released : certains sub-orders livrés, fonds libérés au prorata
 *   released           : tous les sub-orders livrés, fonds totalement libérés
 *   refunded           : commande annulée/refusée, argent rendu au client
 *
 * Note : "awaiting_payment" est conservé dans l'enum pour compatibilité historique
 * mais ne devrait plus apparaître depuis la suppression du cash à la livraison.
 */
export type PaymentStatus =
  | "awaiting_payment"
  | "in_escrow"
  | "partially_released"
  | "released"
  | "refunded";

/**
 * Transaction du wallet (mouvement financier).
 * Utilisé pour l'audit financier KamerShop / vendeurs.
 */
export type WalletTxType =
  | "escrow_in"        // client paie → entre dans le séquestre KamerShop
  | "escrow_release"   // sortie du séquestre vers vendeur (livraison confirmée)
  | "commission"       // commission prélevée pour KamerShop
  | "refund"           // remboursement au client
  | "payout";          // versement effectif au vendeur (vers Mobile Money)

export interface WalletTransaction {
  id: string;
  type: WalletTxType;
  amount: number;
  /** Compte concerné : "kamershop", "client:<userId>", "seller:<sellerId>" */
  account: string;
  relatedOrderId?: string;
  relatedSubOrderId?: string;
  note: string;
  createdAt: string;
}

/**
 * SubOrder = la partie d'une commande qui concerne UN vendeur.
 * Chaque vendeur ne voit / ne gère que ses propres sub-orders.
 * Le total client = somme des subtotals + somme des shippings.
 */
/**
 * Événement du timeline logistique (audit trail).
 * Chaque transition de statut crée un événement horodaté.
 */
export interface TimelineEvent {
  at: string;                            // ISO date
  status: OrderStatus;
  by: "system" | "seller" | "courier" | "client" | "admin";
  byName?: string;
  note?: string;
  /** Géolocalisation optionnelle (futur) */
  location?: string;
}

/**
 * Informations sur la remise effective au client.
 * Renseignées par :
 *   - LIVRAISON DOUALA/YAOUNDÉ : par l'admin/livreur quand il remet le colis
 *   - EXPÉDITION AUTRES VILLES : par l'admin quand il dépose à l'agence du transporteur
 */
export interface DeliveryHandoff {
  /** Date/heure de la remise (au client ou à l'agence) */
  handoffAt: string;
  /** Qui a confirmé la remise (livreur / admin) */
  handoffBy: string;
  /** Mode de remise */
  mode: "home_delivery" | "carrier_pickup";
  /** Si carrier_pickup : nom du transporteur (Buca Voyages, etc.) */
  carrierName?: string;
  /** Si carrier_pickup : numéro de bordereau / référence pour retrait par le client */
  carrierTrackingNumber?: string;
  /** Si carrier_pickup : adresse de l'agence de retrait */
  pickupAddress?: string;
  /** Note libre (état du colis, particularités…) */
  note?: string;
  /**
   * Date après laquelle la commande est AUTOMATIQUEMENT confirmée (livrée + paiement libéré)
   * si le client n'a pas contesté. Calculée selon le mode :
   *   - home_delivery  → handoffAt + 3 jours
   *   - carrier_pickup → handoffAt + 7 jours
   */
  autoConfirmAt: string;
}

export interface SubOrder {
  id: string;
  orderId: string;
  sellerId: string;
  sellerName: string;
  sellerEmail?: string;   // stocké à la création pour pouvoir envoyer les emails sans requête BDD
  sellerCity?: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  commission: number;
  sellerPayout: number;
  status: OrderStatus;

  /**
   * @deprecated Remplacé par le système de confirmation par l'admin + auto-confirmation.
   * Conservé pour rétrocompatibilité avec les anciennes commandes.
   */
  deliveryCode: string;

  /** Renseigné quand le colis est remis (au client ou à l'agence) */
  handoff?: DeliveryHandoff;
  /** Date de confirmation finale (par contestation ou auto) */
  deliveryConfirmedAt?: string;
  /** Si confirmé automatiquement (passé la fenêtre de contestation), true */
  autoConfirmed?: boolean;
  /** Date de libération des fonds au vendeur */
  payoutReleasedAt?: string;
  /** Raison de refus / contestation */
  refusalReason?: string;
  /** Preuve photo en cas de litige */
  proofUrl?: string;

  /** Livreur assigné (optionnel) */
  courier?: { name: string; phone: string };
  trackingNote?: string;

  /** Historique complet des transitions */
  timeline: TimelineEvent[];
}

/** Détails du paiement effectif (numéro Mobile Money, référence transaction…) */
export interface PaymentDetails {
  /** Numéro Mobile Money utilisé pour le paiement (MOMO / Orange Money) */
  payerPhone?: string;
  /** Référence de la transaction côté opérateur (MOMO Ref, etc.) */
  providerRef?: string;
  /** Date d'encaissement effectif (entrée en séquestre) */
  capturedAt?: string;
}

export interface Order {
  id: string;
  userId: string;
  customer: {
    fullName: string;
    phone: string;
    email?: string;
    address: string;
    city: string;
    notes?: string;
  };
  /** Items à plat pour l'affichage récap client (concaténation des subOrders) */
  items: CartItem[];
  subtotal: number;            // somme de tous les items
  shipping: number;            // somme des shippings de tous les sub-orders
  total: number;               // subtotal + shipping
  paymentMethod: PaymentMethod;
  paymentDetails?: PaymentDetails;
  /** Statut global calculé depuis les sub-orders (voir computeGlobalStatus) */
  status: OrderStatus;
  /** Découpage par vendeur — c'est LA donnée structurante */
  subOrders: SubOrder[];
  /** État du paiement escrow */
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export type UserRole = "admin" | "client" | "seller";
export type SellerStatus = "pending" | "active" | "rejected";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  sellerStatus?: SellerStatus;   // uniquement si role = seller
  shopName?: string;             // pour vendeurs
  phone?: string;
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  type: "seller_request" | "new_order" | "info";
  title: string;
  message: string;
  relatedId?: string;
  read: boolean;
  createdAt: string;
}

export interface EmailLog {
  id: string;
  to: string;
  subject: string;
  body: string;
  link?: string;
  sentAt: string;
}

export interface ShopSettings {
  shopName: string;
  whatsappNumber: string;
  currency: string;
  freeShippingThreshold: number;
  /** Frais de livraison à domicile (Douala / Yaoundé) - 1er vendeur */
  defaultShipping: number;
  /** Frais de livraison par vendeur supplémentaire dans la même commande multi-vendeurs */
  perSellerShipping: number;
  /** Frais d'expédition vers les autres villes (1er vendeur). Plus élevé car transporteur tiers. */
  expeditionShipping: number;
  /** Frais d'expédition par vendeur supplémentaire (multi-vendeurs hors Douala/Yaoundé) */
  perSellerExpedition: number;
  /** Taux de commission KamerShop appliqué sur les ventes vendeurs (0 = pas de commission) */
  commissionRate: number;
  adminEmail: string;
}

export type Theme = "light" | "dark";
export type Language = "fr" | "en";
