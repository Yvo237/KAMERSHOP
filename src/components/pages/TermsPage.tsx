import { useTranslation } from "react-i18next";
import { FileText, Printer } from "lucide-react";

interface Props {
  onBack: () => void;
}

interface Section {
  id: string;
  title: { fr: string; en: string };
  body: { fr: string; en: string };
}

// Date de la dernière mise à jour — à incrémenter à chaque modification substantielle
const LAST_UPDATED = "2026-01-15";

const SECTIONS: Section[] = [
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "object",
    title: { fr: "1. Objet et acceptation", en: "1. Purpose and acceptance" },
    body: {
      fr: "Les présentes Conditions Générales d'Utilisation (ci-après « CGU ») régissent l'accès et l'utilisation de la plateforme KamerShop, une marketplace en ligne 100 % camerounaise permettant à des acheteurs (clients) et à des vendeurs indépendants validés de réaliser des transactions commerciales en toute sécurité.\n\nToute personne qui crée un compte, parcourt la plateforme, passe commande ou publie un produit accepte sans réserve les présentes CGU. Si vous n'acceptez pas ces conditions, vous ne devez pas utiliser la plateforme.",
      en: "These Terms and Conditions (\"T&C\") govern access to and use of the KamerShop platform, a 100% Cameroonian online marketplace enabling buyers (clients) and validated independent sellers to conduct commercial transactions securely.\n\nAnyone who creates an account, browses the platform, places an order, or lists a product unconditionally accepts these T&C. If you do not accept these terms, you must not use the platform.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "parties",
    title: { fr: "2. Les acteurs de la plateforme", en: "2. Platform actors" },
    body: {
      fr: "La plateforme KamerShop implique trois types d'acteurs :\n\n(a) Le CLIENT : toute personne physique majeure qui achète des produits sur la plateforme. Le client doit être âgé d'au moins 18 ans ou disposer d'une autorisation parentale.\n\n(b) Le VENDEUR : toute personne physique ou morale qui propose ses produits sur la plateforme après validation manuelle de son compte par KamerShop. Le vendeur est un commerçant indépendant qui agit en son nom propre et reste seul responsable de la qualité, de la conformité et de la légalité de ses produits.\n\n(c) KAMERSHOP : la société exploitant la plateforme, qui agit exclusivement comme intermédiaire technique, garant financier (protection du paiement) et arbitre en cas de litige. KamerShop n'est PAS partie au contrat de vente conclu entre le client et le vendeur tiers et n'est donc pas revendeur des produits des vendeurs.",
      en: "The KamerShop platform involves three types of actors:\n\n(a) The CLIENT: any adult individual who purchases products on the platform. The client must be at least 18 years old or have parental authorization.\n\n(b) The SELLER: any individual or legal entity who lists products on the platform after manual validation of their account by KamerShop. The seller is an independent merchant acting in their own name and remains solely responsible for the quality, compliance, and legality of their products.\n\n(c) KAMERSHOP: the company operating the platform, acting exclusively as a technical intermediary, financial guarantor (payment protection), and arbitrator in case of dispute. KamerShop is NOT a party to the sales contract between the client and the third-party seller and is therefore not a reseller of sellers' products.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "account",
    title: { fr: "3. Création et gestion de compte", en: "3. Account creation and management" },
    body: {
      fr: "3.1 — TYPES DE COMPTES. Deux types de comptes sont ouverts au public : CLIENT (activation immédiate à l'inscription) et VENDEUR (activation soumise à validation manuelle de l'équipe KamerShop sous 48 heures ouvrées). Le compte ADMINISTRATEUR est créé exclusivement par KamerShop.\n\n3.2 — CONDITIONS D'INSCRIPTION. L'utilisateur doit fournir des informations exactes, complètes et à jour : nom complet, adresse email valide, numéro de téléphone camerounais actif. Toute information falsifiée entraîne la suspension immédiate du compte.\n\n3.3 — SÉCURITÉ DU COMPTE. L'utilisateur est seul responsable de la confidentialité de ses identifiants et de toute activité réalisée depuis son compte. En cas de suspicion de compromission, l'utilisateur doit contacter immédiatement le support via WhatsApp ou contact@kamershop.cm. KamerShop ne demandera jamais votre mot de passe.\n\n3.4 — SUSPENSION ET RÉSILIATION. KamerShop se réserve le droit de suspendre ou supprimer tout compte en cas de violation des présentes CGU, d'activité frauduleuse, de litiges récurrents ou d'inactivité prolongée (plus de 24 mois sans connexion). L'utilisateur peut demander la fermeture de son compte à tout moment en écrivant à contact@kamershop.cm. Les commandes en cours seront menées à terme avant la clôture effective.",
      en: "3.1 — ACCOUNT TYPES. Two account types are open to the public: CLIENT (immediate activation upon registration) and SELLER (activation subject to manual validation by KamerShop team within 48 business hours). ADMINISTRATOR account is created exclusively by KamerShop.\n\n3.2 — REGISTRATION CONDITIONS. The user must provide accurate, complete, and up-to-date information: full name, valid email address, active Cameroonian phone number. Any falsified information results in immediate account suspension.\n\n3.3 — ACCOUNT SECURITY. The user is solely responsible for the confidentiality of their credentials and all activity carried out from their account. In case of suspected compromise, the user must immediately contact support via WhatsApp or contact@kamershop.cm. KamerShop will never ask for your password.\n\n3.4 — SUSPENSION AND TERMINATION. KamerShop reserves the right to suspend or delete any account for violation of these T&C, fraudulent activity, recurring disputes, or extended inactivity (more than 24 months without login). Users may request account closure at any time by writing to contact@kamershop.cm. Ongoing orders will be completed before effective closure.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "products",
    title: { fr: "4. Produits — Règles et interdictions", en: "4. Products — Rules and prohibitions" },
    body: {
      fr: "4.1 — PRODUITS AUTORISÉS. Les vendeurs peuvent proposer tout produit légal au Cameroun, neuf ou d'occasion, dans les catégories disponibles sur la plateforme : électronique, mode, maison, beauté, alimentation, sport, enfants.\n\n4.2 — PRODUITS STRICTEMENT INTERDITS. Sont formellement prohibés sur KamerShop : les armes et munitions ; les drogues et stupéfiants ; les médicaments sur ordonnance sans habilitation pharmaceutique ; les produits contrefaits ou portant atteinte aux droits de propriété intellectuelle ; les animaux vivants ; les produits alimentaires non conformes aux normes sanitaires camerounaises ; les contenus à caractère pornographique ou pédopornographique ; les produits issus d'activités illicites ; tout produit dont la vente est interdite par la législation camerounaise en vigueur.\n\n4.3 — CONFORMITÉ DES ANNONCES. Les vendeurs s'engagent à ce que les photos, descriptions, prix et stocks publiés soient exacts, à jour et non trompeurs. KamerShop se réserve le droit de retirer sans préavis tout produit ne respectant pas ces règles.\n\n4.4 — SANCTIONS. La publication de produits interdits entraîne la suspension immédiate du compte vendeur, la suppression de toutes ses annonces et, le cas échéant, un signalement aux autorités compétentes.",
      en: "4.1 — PERMITTED PRODUCTS. Sellers may offer any product legal in Cameroon, new or second-hand, in the categories available on the platform: electronics, fashion, home, beauty, food, sport, kids.\n\n4.2 — STRICTLY PROHIBITED PRODUCTS. Formally prohibited on KamerShop: weapons and ammunition; drugs and narcotics; prescription medications without pharmaceutical accreditation; counterfeit products or those infringing intellectual property rights; live animals; food products not compliant with Cameroonian health standards; pornographic or child pornography content; products from illegal activities; any product whose sale is prohibited by current Cameroonian legislation.\n\n4.3 — LISTING COMPLIANCE. Sellers commit to ensuring that published photos, descriptions, prices, and stock are accurate, up-to-date, and non-misleading. KamerShop reserves the right to remove without notice any product not complying with these rules.\n\n4.4 — SANCTIONS. Publishing prohibited products results in immediate seller account suspension, deletion of all listings, and where applicable, reporting to relevant authorities.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "orders",
    title: { fr: "5. Commandes et paiement", en: "5. Orders and payment" },
    body: {
      fr: "5.1 — COMMANDES MULTI-VENDEURS. Un panier client peut contenir des produits de plusieurs vendeurs. Lors de la validation, la commande globale est automatiquement décomposée en sous-commandes, une par vendeur. Chaque sous-commande a son propre numéro, son propre statut de livraison et ses propres frais. Le client effectue un paiement unique pour l'ensemble.\n\n5.2 — MODES DE PAIEMENT. KamerShop accepte exclusivement le paiement en ligne par Mobile Money : MTN Mobile Money (MOMO) et Orange Money (OM). Le paiement à la livraison, par carte bancaire ou tout autre moyen n'est pas accepté.\n\n5.3 — PAIEMENT D'AVANCE OBLIGATOIRE. Toute commande doit être intégralement payée avant validation. Aucune commande n'est enregistrée tant que le débit MOMO/OM n'est pas confirmé par l'opérateur.\n\n5.4 — PROTECTION DU PAIEMENT. Dès la confirmation du paiement, les fonds sont conservés par KamerShop sur un compte dédié, séparé de la trésorerie d'exploitation. Aucun vendeur ne reçoit directement l'argent du client. Les fonds sont libérés au vendeur uniquement après confirmation de la bonne réception par le client ou à l'issue de la fenêtre de contestation (cf. article 7).\n\n5.5 — LIBÉRATION DES FONDS. Les fonds sont versés au vendeur (après déduction de la commission KamerShop de 8 %) chaque vendredi pour toutes les ventes confirmées la semaine précédente, sur le compte Mobile Money du vendeur enregistré dans son espace vendeur.\n\n5.6 — REMBOURSEMENT. En cas d'annulation justifiée, de problème avéré avec le produit ou de non-livraison, le client est intégralement remboursé sur le compte MOMO/OM utilisé lors du paiement, sous 5 jours ouvrés maximum.\n\n5.7 — PRIX. Tous les prix sont affichés en Francs CFA (FCFA), toutes taxes comprises. Les frais de livraison ou d'expédition sont calculés et affichés au checkout avant validation de la commande.",
      en: "5.1 — MULTI-SELLER ORDERS. A client cart may contain products from multiple sellers. Upon validation, the global order is automatically split into sub-orders, one per seller. Each sub-order has its own number, delivery status, and fees. The client makes a single payment for everything.\n\n5.2 — PAYMENT METHODS. KamerShop exclusively accepts online payment via Mobile Money: MTN Mobile Money (MOMO) and Orange Money (OM). Cash on delivery, credit card, or any other means are not accepted.\n\n5.3 — MANDATORY UPFRONT PAYMENT. Every order must be fully paid before validation. No order is registered until the MOMO/OM debit is confirmed by the operator.\n\n5.4 — PAYMENT PROTECTION. Upon payment confirmation, funds are held by KamerShop in a dedicated account, separate from operating cash. No seller receives client money directly. Funds are released to the seller only after the client confirms satisfactory receipt or at the end of the contestation window (cf. article 7).\n\n5.5 — FUND RELEASE. Funds are paid to the seller (after deducting KamerShop's 8% commission) every Friday for all sales confirmed the previous week, to the seller's Mobile Money account registered in their seller space.\n\n5.6 — REFUND. In case of justified cancellation, proven product issue, or non-delivery, the client is fully refunded to the MOMO/OM account used for payment, within 5 business days maximum.\n\n5.7 — PRICES. All prices are displayed in CFA Francs (FCFA), all taxes included. Delivery or shipping fees are calculated and displayed at checkout before order validation.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "delivery",
    title: { fr: "6. Livraison et expédition", en: "6. Delivery and shipping" },
    body: {
      fr: "KamerShop opère selon deux modes logistiques selon la ville du client :\n\n6.1 — LIVRAISON À DOMICILE (Douala et Yaoundé). Le colis est remis directement à l'adresse du client sous 24 à 48 heures. Frais : 2 000 FCFA pour le premier vendeur, 1 500 FCFA par vendeur supplémentaire. Livraison offerte si le sous-total du vendeur atteint 50 000 FCFA.\n\n6.2 — EXPÉDITION PAR TRANSPORTEUR PARTENAIRE (autres villes). Pour toutes les villes hors Douala et Yaoundé, le colis est confié à un transporteur partenaire (Buca Voyages, General Express ou équivalent). Le client est informé du nom du transporteur et de l'adresse de l'agence de retrait. Il retire son colis à l'agence sur présentation d'une pièce d'identité. Délais indicatifs : 2 à 7 jours. Frais : 3 500 FCFA pour le premier vendeur, 2 500 FCFA par vendeur supplémentaire. Ces frais ne bénéficient pas du seuil de gratuité.\n\n6.3 — CONSERVATION EN AGENCE. Le colis reste disponible 7 jours ouvrés à l'agence de retrait. Au-delà, il est retourné au vendeur et la commande est annulée. Le client est remboursé du prix des produits, mais les frais d'expédition restent acquis au transporteur.\n\n6.4 — ENREGISTREMENT DE LA REMISE. KamerShop enregistre dans l'application chaque remise effective : l'heure et les informations de remise pour la livraison à domicile, et le dépôt à l'agence avec les informations de retrait pour l'expédition. Le client est notifié par email à chaque étape.\n\n6.5 — RESPONSABILITÉ. KamerShop est responsable de la bonne organisation de la livraison et du remboursement en cas de non-livraison imputable à la plateforme. Pour les expéditions via transporteur tiers, la responsabilité du transport est portée par le transporteur conformément à ses propres conditions. En cas de force majeure (catastrophe naturelle, grève, crise sanitaire, décision gouvernementale), KamerShop ne peut être tenue responsable des retards.",
      en: "KamerShop operates under two logistics modes depending on the client's city:\n\n6.1 — HOME DELIVERY (Douala and Yaoundé). The parcel is delivered directly to the client's address within 24 to 48 hours. Fees: 2,000 FCFA for the first seller, 1,500 FCFA per additional seller. Free delivery if the seller's subtotal reaches 50,000 FCFA.\n\n6.2 — CARRIER SHIPPING (other cities). For all cities outside Douala and Yaoundé, the parcel is entrusted to a partner carrier (Buca Voyages, General Express or equivalent). The client is informed of the carrier name and pickup agency address. They pick up at the agency with an ID. Indicative times: 2 to 7 days. Fees: 3,500 FCFA for the first seller, 2,500 FCFA per additional seller. These fees do not benefit from the free shipping threshold.\n\n6.3 — AGENCY HOLDING. The parcel is held at the pickup agency for 7 business days. After that, it is returned to the seller and the order cancelled. The client is refunded the product price, but shipping fees remain with the carrier.\n\n6.4 — HANDOFF RECORDING. KamerShop records in the application each effective handoff: time and delivery info for home delivery, and agency drop-off with pickup information for shipping. The client is notified by email at each step.\n\n6.5 — LIABILITY. KamerShop is responsible for properly organizing delivery and for refunds in case of non-delivery attributable to the platform. For shipments via third-party carriers, transport liability is borne by the carrier under their own terms. In case of force majeure (natural disaster, strike, health crisis, government decision), KamerShop cannot be held responsible for delays.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "confirmation",
    title: { fr: "7. Confirmation de réception et fenêtre de contestation", en: "7. Receipt confirmation and contestation window" },
    body: {
      fr: "7.1 — NOTIFICATION DE REMISE. Dès que KamerShop enregistre la remise du colis (livraison à domicile ou dépôt en agence), le client reçoit un email de notification avec les informations pertinentes et la date limite de contestation.\n\n7.2 — FENÊTRE DE CONTESTATION. À compter de la notification de remise, le client dispose d'un délai pour signaler tout problème :\n  — 3 jours calendaires pour les livraisons à domicile (Douala / Yaoundé)\n  — 7 jours calendaires pour les expéditions en agence (autres villes)\nDurant cette fenêtre, le client peut : (a) confirmer manuellement la bonne réception depuis son espace « Mes commandes », ce qui libère immédiatement les fonds au vendeur ; ou (b) signaler un problème, ce qui ouvre un litige et bloque les fonds.\n\n7.3 — VALIDATION AUTOMATIQUE. Si le client n'effectue aucune action avant l'expiration de la fenêtre, la commande est automatiquement validée comme livrée et conforme. Les fonds sont alors libérés au vendeur dans les 48 heures suivantes.\n\n7.4 — CONTESTATION TARDIVE. Toute contestation après expiration de la fenêtre est forclose. Le client conserve néanmoins la possibilité de contacter le support pour un examen amiable, sans garantie de résultat.",
      en: "7.1 — HANDOFF NOTIFICATION. As soon as KamerShop records the parcel handoff (home delivery or agency drop-off), the client receives an email notification with relevant information and the contestation deadline.\n\n7.2 — CONTESTATION WINDOW. From the handoff notification, the client has a period to report any issue:\n  — 3 calendar days for home deliveries (Douala / Yaoundé)\n  — 7 calendar days for agency pickups (other cities)\nDuring this window, the client may: (a) manually confirm satisfactory receipt from their 'My orders' space, which immediately releases funds to the seller; or (b) report a problem, which opens a dispute and freezes the funds.\n\n7.3 — AUTOMATIC VALIDATION. If the client takes no action before the window expires, the order is automatically validated as delivered and compliant. Funds are then released to the seller within the following 48 hours.\n\n7.4 — LATE CONTESTATION. Any contestation after the window expires is time-barred. The client may however contact support for an amicable review, without guarantee of outcome.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "disputes",
    title: { fr: "8. Litiges et arbitrage", en: "8. Disputes and arbitration" },
    body: {
      fr: "8.1 — OUVERTURE D'UN LITIGE. Pendant la fenêtre de contestation, le client peut signaler un problème (produit endommagé, non conforme, manquant, mauvais article) depuis son espace « Mes commandes ». Une description écrite du problème est obligatoire. Une photo peut être jointe si disponible.\n\n8.2 — TRAITEMENT. Dès l'ouverture du litige, les fonds sont bloqués. KamerShop dispose de 48 heures ouvrées pour arbitrer sur la base des éléments fournis par les deux parties.\n\n8.3 — ISSUES POSSIBLES. (a) Remboursement total du client : si le produit est avéré non conforme ou non livré. (b) Libération des fonds au vendeur : si le client est débouté (refus abusif, problème non avéré). (c) Solution amiable intermédiaire : remboursement partiel négocié entre les parties. La décision de KamerShop est exécutoire dans le cadre de la plateforme.\n\n8.4 — RECOURS JUDICIAIRE. La décision de KamerShop n'éteint pas le droit au recours judiciaire. Tout litige persistant peut être porté devant les juridictions camerounaises compétentes (cf. article 15).\n\n8.5 — MAUVAISE FOI. En cas de litiges répétés abusifs, KamerShop se réserve le droit de suspendre le compte du client et de facturer des frais de dossier.",
      en: "8.1 — OPENING A DISPUTE. During the contestation window, the client may report a problem (damaged, non-compliant, missing, or wrong item) from their 'My orders' space. A written description of the problem is mandatory. A photo may be attached if available.\n\n8.2 — PROCESSING. Upon dispute opening, funds are frozen. KamerShop has 48 business hours to arbitrate based on elements provided by both parties.\n\n8.3 — POSSIBLE OUTCOMES. (a) Full client refund: if the product is proven non-compliant or undelivered. (b) Fund release to seller: if the client is dismissed (abusive refusal, unproven issue). (c) Intermediate amicable solution: partial refund negotiated between parties. KamerShop's decision is enforceable within the platform framework.\n\n8.4 — LEGAL RECOURSE. KamerShop's decision does not extinguish the right to legal recourse. Any persistent dispute may be brought before competent Cameroonian courts (cf. article 15).\n\n8.5 — BAD FAITH. In case of repeated abusive disputes, KamerShop reserves the right to suspend the client's account and charge an administrative fee.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "returns",
    title: { fr: "9. Retours et remboursements", en: "9. Returns and refunds" },
    body: {
      fr: "9.1 — RETOUR AVANT CONFIRMATION. Le meilleur moment pour signaler un problème est pendant la fenêtre de contestation, avant la validation automatique. Dans ce cas le retour est géré dans le cadre du litige (cf. article 8) sans frais pour le client si le problème est avéré.\n\n9.2 — RETOUR APRÈS CONFIRMATION VOLONTAIRE. Si le client a volontairement confirmé la réception mais souhaite retourner le produit, il dispose de 7 jours à compter de cette confirmation. Conditions : produit non utilisé, emballage d'origine intact, tous les accessoires présents. Les frais de retour sont à la charge du client sauf vice caché avéré.\n\n9.3 — PRODUITS NON RETOURNABLES. Sont exclus de tout retour : les produits alimentaires, les cosmétiques ou produits d'hygiène ouverts, les articles personnalisés ou sur-mesure, les sous-vêtements et maillots de bain.\n\n9.4 — DÉLAI DE REMBOURSEMENT. Tout remboursement validé est effectué sur le compte MOMO/OM d'origine dans un délai maximum de 5 jours ouvrés.",
      en: "9.1 — RETURN BEFORE CONFIRMATION. The best time to report a problem is during the contestation window, before automatic validation. In that case, the return is handled within the dispute process (cf. article 8) at no cost to the client if the issue is proven.\n\n9.2 — RETURN AFTER VOLUNTARY CONFIRMATION. If the client has voluntarily confirmed receipt but wishes to return the product, they have 7 days from that confirmation. Conditions: unused product, original packaging intact, all accessories present. Return shipping is at the client's expense unless a hidden defect is proven.\n\n9.3 — NON-RETURNABLE PRODUCTS. Excluded from any return: food products, opened cosmetics or hygiene products, personalized or custom-made items, underwear, and swimwear.\n\n9.4 — REFUND TIMELINE. Any validated refund is made to the original MOMO/OM account within a maximum of 5 business days.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "sellers",
    title: { fr: "10. Obligations et droits des vendeurs", en: "10. Seller obligations and rights" },
    body: {
      fr: "10.1 — OBLIGATIONS DES VENDEURS. Tout vendeur s'engage à : (a) fournir des descriptions, photos et prix fidèles à la réalité ; (b) maintenir les stocks affichés à jour et honorer toute commande acceptée ; (c) préparer et confirmer la disponibilité du colis sous 48 heures après réception de la commande ; (d) ne proposer que des produits légaux, authentiques et conformes aux normes camerounaises ; (e) ne jamais solliciter un paiement direct auprès d'un client en dehors de la plateforme, sous peine de suspension définitive ; (f) coopérer loyalement en cas de litige et fournir tout justificatif demandé par KamerShop.\n\n10.2 — COMMISSION. KamerShop prélève une commission de 8 % sur chaque vente livrée et confirmée. Aucune commission n'est due sur les commandes annulées ou remboursées.\n\n10.3 — VERSEMENTS. Les paiements aux vendeurs sont effectués chaque vendredi via Mobile Money, pour toutes les ventes confirmées au cours de la semaine précédente. Le vendeur doit avoir enregistré un numéro MOMO ou OM valide dans son espace vendeur.\n\n10.4 — DROITS DES VENDEURS. Le vendeur a accès à un tableau de bord lui permettant de suivre ses ventes, gérer son catalogue (avec photos), recevoir des notifications et consulter ses revenus. Le vendeur peut contester une décision d'arbitrage dans les 48 heures via le support.",
      en: "10.1 — SELLER OBLIGATIONS. Every seller commits to: (a) providing accurate descriptions, photos, and prices; (b) keeping displayed stock up-to-date and honoring all accepted orders; (c) preparing and confirming parcel availability within 48 hours of receiving the order; (d) listing only legal, authentic products compliant with Cameroonian standards; (e) never soliciting direct payment from a client outside the platform, under penalty of permanent suspension; (f) cooperating fairly in case of dispute and providing any documents requested by KamerShop.\n\n10.2 — COMMISSION. KamerShop charges an 8% commission on each delivered and confirmed sale. No commission is due on cancelled or refunded orders.\n\n10.3 — PAYOUTS. Payments to sellers are made every Friday via Mobile Money, for all sales confirmed during the previous week. The seller must have registered a valid MOMO or OM number in their seller space.\n\n10.4 — SELLER RIGHTS. The seller has access to a dashboard to track sales, manage their catalog (with photos), receive notifications, and view their revenue. The seller may contest an arbitration decision within 48 hours via support.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "reviews",
    title: { fr: "11. Avis, notations et favoris", en: "11. Reviews, ratings, and wishlist" },
    body: {
      fr: "11.1 — AVIS CLIENTS. Les clients ayant finalisé une commande peuvent laisser un avis noté de 1 à 5 étoiles sur les produits reçus. Les avis sont soumis à modération. Tout avis diffamatoire, frauduleux, faux ou hors-sujet sera supprimé sans préavis.\n\n11.2 — BADGE « ACHAT VÉRIFIÉ ». Le badge « Achat vérifié » est attribué automatiquement aux avis laissés par des clients ayant effectivement reçu le produit concerné. Ce badge garantit l'authenticité de l'expérience d'achat.\n\n11.3 — FAVORIS (WISHLIST). Chaque utilisateur connecté peut ajouter des produits à sa liste de favoris personnelle. Cette liste est privée et propre à chaque compte utilisateur. Elle ne constitue pas une réservation ou un engagement d'achat.\n\n11.4 — INTERDICTIONS. Il est interdit de : publier de faux avis sur ses propres produits ou ceux d'un concurrent ; inciter un tiers à publier un avis en échange d'une contrepartie. Ces pratiques sont passibles de suspension définitive du compte.",
      en: "11.1 — CLIENT REVIEWS. Clients who have completed an order may leave a 1 to 5-star review on received products. Reviews are subject to moderation. Any defamatory, fraudulent, fake, or off-topic review will be deleted without notice.\n\n11.2 — 'VERIFIED PURCHASE' BADGE. The 'Verified Purchase' badge is automatically awarded to reviews left by clients who have actually received the product in question. This badge guarantees the authenticity of the purchase experience.\n\n11.3 — WISHLIST. Each logged-in user can add products to their personal wishlist. This list is private and specific to each user account. It does not constitute a reservation or purchase commitment.\n\n11.4 — PROHIBITIONS. It is prohibited to: publish fake reviews on one's own products or a competitor's; incentivize a third party to publish a review in exchange for compensation. These practices are punishable by permanent account suspension.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "kamershop-role",
    title: { fr: "12. Rôle et limites de responsabilité de KamerShop", en: "12. KamerShop's role and liability limits" },
    body: {
      fr: "12.1 — RÔLE DE KAMERSHOP. KamerShop agit comme : (a) intermédiaire technique mettant en relation acheteurs et vendeurs ; (b) garant financier conservant les fonds pendant la durée de la livraison ; (c) arbitre neutre en cas de litige.\n\n12.2 — RESPONSABILITÉ DE KAMERSHOP. KamerShop est responsable du bon fonctionnement technique de la plateforme, de la sécurité des transactions financières et du remboursement en cas de non-livraison imputable à la plateforme.\n\n12.3 — LIMITES DE RESPONSABILITÉ. KamerShop n'est pas responsable de : (a) la qualité, l'authenticité ou la conformité des produits vendus par des vendeurs tiers ; (b) l'inexactitude des descriptions ou photos publiées par les vendeurs ; (c) les retards causés par un transporteur tiers ou un cas de force majeure ; (d) les dommages indirects, pertes d'exploitation ou pertes de données.\n\n12.4 — DISPONIBILITÉ. KamerShop s'efforce d'assurer la disponibilité de la plateforme 24h/24, 7j/7, mais ne peut garantir l'absence d'interruptions dues à des opérations de maintenance ou à des incidents techniques.",
      en: "12.1 — KAMERSHOP'S ROLE. KamerShop acts as: (a) technical intermediary connecting buyers and sellers; (b) financial guarantor holding funds during the delivery period; (c) neutral arbitrator in case of dispute.\n\n12.2 — KAMERSHOP LIABILITY. KamerShop is responsible for the proper technical functioning of the platform, the security of financial transactions, and refunds in case of non-delivery attributable to the platform.\n\n12.3 — LIABILITY LIMITS. KamerShop is not responsible for: (a) the quality, authenticity, or compliance of products sold by third-party sellers; (b) inaccuracy of descriptions or photos published by sellers; (c) delays caused by a third-party carrier or force majeure; (d) indirect damages, business losses, or data loss.\n\n12.4 — AVAILABILITY. KamerShop strives to ensure platform availability 24/7 but cannot guarantee the absence of interruptions due to maintenance operations or technical incidents.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "ip",
    title: { fr: "13. Propriété intellectuelle", en: "13. Intellectual property" },
    body: {
      fr: "13.1 — DROITS KAMERSHOP. L'ensemble du contenu de la plateforme (nom, logo, charte graphique, code source, architecture, textes) est la propriété exclusive de KamerShop ou de ses partenaires. Toute reproduction, modification ou exploitation sans autorisation écrite préalable est interdite.\n\n13.2 — DROITS DES VENDEURS. Les photos, descriptions et contenus publiés par les vendeurs restent leur propriété. En les publiant sur la plateforme, le vendeur accorde à KamerShop une licence non exclusive, mondiale et gratuite pour les afficher, les reproduire et les promouvoir dans le cadre du service.\n\n13.3 — SIGNALEMENT D'ATTEINTE. Toute personne constatant une atteinte à ses droits de propriété intellectuelle sur la plateforme peut le signaler à contact@kamershop.cm. KamerShop traitera le signalement sous 72 heures.",
      en: "13.1 — KAMERSHOP RIGHTS. All platform content (name, logo, visual identity, source code, architecture, texts) is the exclusive property of KamerShop or its partners. Any reproduction, modification, or exploitation without prior written authorization is prohibited.\n\n13.2 — SELLER RIGHTS. Photos, descriptions, and content published by sellers remain their property. By publishing them on the platform, the seller grants KamerShop a non-exclusive, worldwide, royalty-free license to display, reproduce, and promote them within the scope of the service.\n\n13.3 — INFRINGEMENT REPORTING. Anyone identifying an infringement of their intellectual property rights on the platform may report it to contact@kamershop.cm. KamerShop will process the report within 72 hours.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "data",
    title: { fr: "14. Protection des données personnelles", en: "14. Personal data protection" },
    body: {
      fr: "14.1 — DONNÉES COLLECTÉES. KamerShop collecte uniquement les données nécessaires au fonctionnement du service : identité (nom, prénom), email, numéro de téléphone, adresse de livraison et historique des transactions.\n\n14.2 — UTILISATION. Ces données sont utilisées pour : gérer les commandes et les livraisons ; communiquer avec l'utilisateur (confirmations, notifications) ; prévenir la fraude ; améliorer la plateforme.\n\n14.3 — PARTAGE. Le nom et le numéro de téléphone du client sont communiqués au vendeur et, le cas échéant, au transporteur partenaire, uniquement pour les besoins de la livraison. Aucune donnée personnelle n'est vendue à des tiers à des fins commerciales.\n\n14.4 — DROITS. L'utilisateur dispose d'un droit d'accès, de rectification, de suppression et d'opposition à l'utilisation de ses données. Il peut exercer ces droits en écrivant à contact@kamershop.cm. La demande sera traitée sous 30 jours.\n\n14.5 — CONSERVATION. Les données sont conservées pendant la durée de la relation contractuelle et 3 ans après le dernier achat ou la fermeture du compte. Les données de facturation sont conservées 10 ans conformément aux obligations légales.\n\n14.6 — CADRE LÉGAL. Le traitement des données personnelles est effectué conformément à la loi camerounaise n° 2010-012 du 21 décembre 2010 relative à la cybersécurité et à la cybercriminalité.",
      en: "14.1 — DATA COLLECTED. KamerShop only collects data necessary for the service: identity (name, surname), email, phone number, delivery address, and transaction history.\n\n14.2 — USE. This data is used to: manage orders and deliveries; communicate with the user (confirmations, notifications); prevent fraud; improve the platform.\n\n14.3 — SHARING. The client's name and phone number are shared with the seller and, where applicable, the partner carrier, solely for delivery purposes. No personal data is sold to third parties for commercial purposes.\n\n14.4 — RIGHTS. The user has the right to access, correct, delete, and object to the use of their data. They may exercise these rights by writing to contact@kamershop.cm. The request will be processed within 30 days.\n\n14.5 — RETENTION. Data is retained for the duration of the contractual relationship and 3 years after the last purchase or account closure. Billing data is retained for 10 years per legal obligations.\n\n14.6 — LEGAL FRAMEWORK. The processing of personal data is carried out in accordance with Cameroonian law no. 2010-012 of 21 December 2010 on cybersecurity and cybercrime.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "law",
    title: { fr: "15. Loi applicable et règlement des litiges", en: "15. Applicable law and dispute resolution" },
    body: {
      fr: "15.1 — LOI APPLICABLE. Les présentes CGU sont régies par le droit camerounais en vigueur.\n\n15.2 — RÉSOLUTION AMIABLE. En cas de litige relatif aux présentes CGU, les parties s'engagent à rechercher en priorité une solution amiable en contactant le support KamerShop à contact@kamershop.cm. Un délai de 15 jours est accordé pour parvenir à un accord amiable.\n\n15.3 — JURIDICTION COMPÉTENTE. À défaut de résolution amiable, tout litige sera soumis à la compétence exclusive des tribunaux de Douala, Cameroun. Le client consommateur conserve toutefois la possibilité de saisir le tribunal de son lieu de résidence si la loi camerounaise le lui permet.",
      en: "15.1 — APPLICABLE LAW. These T&C are governed by current Cameroonian law.\n\n15.2 — AMICABLE RESOLUTION. In case of dispute relating to these T&C, the parties commit to first seeking an amicable solution by contacting KamerShop support at contact@kamershop.cm. A period of 15 days is granted to reach an amicable agreement.\n\n15.3 — COMPETENT JURISDICTION. In the absence of amicable resolution, any dispute will be subject to the exclusive jurisdiction of the Douala courts, Cameroon. Consumer clients however retain the option to refer to the court of their place of residence if permitted by Cameroonian law.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "evolution",
    title: { fr: "16. Modification des CGU", en: "16. Changes to the Terms" },
    body: {
      fr: "KamerShop se réserve le droit de modifier les présentes CGU à tout moment pour s'adapter aux évolutions légales, techniques ou commerciales de la plateforme. Toute modification substantielle sera notifiée aux utilisateurs par email au moins 15 jours avant son entrée en vigueur. La date de la dernière mise à jour est affichée en haut de cette page. La poursuite de l'utilisation de la plateforme après la date d'entrée en vigueur des nouvelles CGU vaut acceptation de celles-ci. L'utilisateur qui refuse les modifications peut demander la fermeture de son compte sans frais.",
      en: "KamerShop reserves the right to modify these T&C at any time to adapt to legal, technical, or commercial changes to the platform. Any substantial change will be notified to users by email at least 15 days before taking effect. The date of the last update is shown at the top of this page. Continued use of the platform after the effective date of the new T&C constitutes acceptance thereof. A user who rejects the changes may request account closure free of charge.",
    },
  },
  // ──────────────────────────────────────────────────────────────────────────
  {
    id: "contact",
    title: { fr: "17. Contact et support", en: "17. Contact and support" },
    body: {
      fr: "Pour toute question relative aux présentes CGU, pour exercer vos droits ou pour contacter notre équipe support :\n\nEmail : contact@kamershop.cm\nWhatsApp : +237 690 00 00 00\nAdresse : Akwa, Douala, Cameroun\n\nNotre support est disponible 7 jours sur 7, de 8h à 20h (heure de Douala, UTC+1). Les demandes reçues hors de ces horaires seront traitées le jour ouvré suivant.",
      en: "For any questions relating to these T&C, to exercise your rights, or to contact our support team:\n\nEmail: contact@kamershop.cm\nWhatsApp: +237 690 00 00 00\nAddress: Akwa, Douala, Cameroon\n\nOur support is available 7 days a week, 8am to 8pm (Douala time, UTC+1). Requests received outside these hours will be processed the next business day.",
    },
  },
];

export default function TermsPage({ onBack: _onBack }: Props) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language === "en" ? "en" : "fr") as "fr" | "en";

  const updateDate = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-US", {
    day: "numeric", month: "long", year: "numeric",
  }).format(new Date(LAST_UPDATED));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          <div className="inline-flex w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 items-center justify-center mb-3">
            <FileText className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            {t("terms.title")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t("terms.subtitle", { date: updateDate })}
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2"
        >
          <Printer className="w-4 h-4" /> {t("terms.print")}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
        {/* Sommaire latéral */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 px-3">
            {t("terms.summary")}
          </p>
          <nav className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 space-y-0.5 max-h-[70vh] overflow-y-auto">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="block px-3 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 hover:text-emerald-700 dark:hover:text-emerald-400 transition"
              >
                {s.title[lang]}
              </a>
            ))}
          </nav>
        </aside>

        {/* Contenu des articles */}
        <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
          <p className="text-sm bg-emerald-50 dark:bg-emerald-900/20 border-l-4 border-emerald-500 text-emerald-900 dark:text-emerald-200 p-3 rounded mb-6">
            {t("terms.acceptance")}
          </p>

          <div className="space-y-8">
            {SECTIONS.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-20">
                <h2 className="text-base font-black text-slate-900 dark:text-white mb-2 pb-1 border-b border-slate-100 dark:border-slate-800">
                  {s.title[lang]}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {s.body[lang]}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
