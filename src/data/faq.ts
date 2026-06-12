export type FaqCategory =
  | "orders" | "delivery" | "payment" | "returns" | "account" | "sellers" | "trust";

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: { fr: string; en: string };
  answer: { fr: string; en: string };
}

export const FAQ: FaqItem[] = [
  // ============= TRUST (le plus important - à mettre en premier) =============
  {
    id: "trust-1",
    category: "trust",
    question: {
      fr: "Comment êtes-vous sûrs de me protéger contre les arnaques ?",
      en: "How do you protect me against scams?",
    },
    answer: {
      fr: "KamerShop utilise un système de séquestre (escrow) : votre argent est conservé chez nous, PAS chez le vendeur, jusqu'à ce que vous receviez votre colis et que vous confirmiez sa bonne réception avec votre code à 4 chiffres. Si le produit n'est pas conforme, vous pouvez refuser le colis et être intégralement remboursé. C'est notre engagement.",
      en: "KamerShop uses an escrow system: your money stays with us, NOT with the seller, until you receive your parcel and confirm receipt with your 4-digit code. If the product doesn't match, you can refuse it and get a full refund. This is our commitment.",
    },
  },
  {
    id: "trust-2",
    category: "trust",
    question: {
      fr: "Comment savez-vous que j'ai bien reçu mon colis ?",
      en: "How do you know I received my parcel?",
    },
    answer: {
      fr: "Quand notre coursier vous remet le colis (à Douala/Yaoundé) ou quand nous le déposons à l'agence du transporteur dans votre ville, l'événement est enregistré dans votre espace 'Mes commandes'. Vous recevez immédiatement une notification email. À partir de ce moment, vous avez une fenêtre de contestation (3 jours pour la livraison à domicile, 7 jours pour l'expédition). Sans contestation, la commande est automatiquement validée et le vendeur est payé. Vous pouvez aussi confirmer manuellement plus tôt si tout est OK.",
      en: "When our courier hands you the parcel (Douala/Yaoundé) or when we drop it at the carrier's agency in your city, the event is recorded in your 'My orders'. You immediately receive an email notification. From that moment, you have a contestation window (3 days for home delivery, 7 days for shipping). Without contestation, the order is automatically validated and the seller is paid. You can also confirm manually earlier if all is fine.",
    },
  },
  {
    id: "trust-3",
    category: "trust",
    question: {
      fr: "Et si je détecte un problème après réception ?",
      en: "What if I find a problem after receipt?",
    },
    answer: {
      fr: "Tant que vous êtes dans la fenêtre de contestation, allez dans 'Mes commandes' et cliquez sur 'Signaler un problème'. Décrivez ce qui ne va pas (produit endommagé, non conforme, manquant...). Le paiement au vendeur est IMMÉDIATEMENT SUSPENDU et notre équipe arbitre sous 48h ouvrées. Si vous avez raison, vous êtes intégralement remboursé.",
      en: "While in the contestation window, go to 'My orders' and click 'Report a problem'. Describe what's wrong (damaged product, non-compliant, missing...). The seller payment is IMMEDIATELY SUSPENDED and our team arbitrates within 48 business hours. If you're right, you're fully refunded.",
    },
  },
  {
    id: "trust-4",
    category: "trust",
    question: {
      fr: "Et le vendeur, comment est-il protégé ?",
      en: "And how is the seller protected?",
    },
    answer: {
      fr: "Pour le vendeur, c'est tout aussi sécurisé : il sait que votre argent est déjà dans notre séquestre AVANT qu'il n'expédie son colis. Aucun risque d'envoyer une marchandise sans être payé. En cas de refus injustifié de votre part, le vendeur est protégé par notre service d'arbitrage et le colis lui revient.",
      en: "For sellers it's just as safe: they know your money is already in our escrow BEFORE they ship. No risk of sending goods without being paid. In case of unjustified refusal, the seller is protected by our arbitration service and the parcel comes back.",
    },
  },
  {
    id: "trust-5",
    category: "trust",
    question: {
      fr: "Que se passe-t-il en cas de litige (le produit est différent de la photo) ?",
      en: "What happens in case of a dispute?",
    },
    answer: {
      fr: "Au moment de la livraison, ne donnez pas le code et cliquez sur 'Signaler un problème'. Vous décrivez le souci, ajoutez une photo si possible. L'argent reste bloqué dans le séquestre et notre équipe arbitre sous 48h ouvrées. Selon la décision, l'argent est libéré au vendeur OU remboursé au client.",
      en: "On delivery, don't share the code and click 'Report an issue'. Describe the problem, add a photo if possible. The money stays in escrow and our team arbitrates within 48 business hours. Based on the decision, funds are released to the seller OR refunded to the client.",
    },
  },

  // ============= ORDERS =============
  {
    id: "ord-1",
    category: "orders",
    question: {
      fr: "Comment passer une commande ?",
      en: "How do I place an order?",
    },
    answer: {
      fr: "Parcourez le catalogue, ajoutez les produits au panier puis cliquez sur 'Commander'. Vous devez être connecté pour finaliser. Renseignez votre adresse de livraison, choisissez votre mode de paiement et validez. Vous recevez un récapitulatif par email avec vos codes de livraison.",
      en: "Browse the catalog, add products to your cart and click 'Checkout'. You must be signed in to complete. Enter your delivery address, choose payment method and confirm. You'll receive a summary email with your delivery codes.",
    },
  },
  {
    id: "ord-2",
    category: "orders",
    question: {
      fr: "Que se passe-t-il si je commande chez plusieurs vendeurs en même temps ?",
      en: "What happens if I order from multiple sellers at once?",
    },
    answer: {
      fr: "C'est tout à fait possible. Votre commande est automatiquement répartie : chaque vendeur prépare et expédie ses propres produits. Vous ne payez qu'une seule fois, mais vous recevrez plusieurs colis (souvent de villes différentes). Chaque colis a son propre code à 4 chiffres. Suivez chacun depuis 'Mes commandes'.",
      en: "Absolutely possible. Your order is automatically split: each seller prepares and ships their own products. You pay only once, but you'll get multiple parcels (often from different cities). Each parcel has its own 4-digit code. Track them all from 'My orders'.",
    },
  },
  {
    id: "ord-3",
    category: "orders",
    question: {
      fr: "Comment suivre l'état de ma commande ?",
      en: "How do I track my order?",
    },
    answer: {
      fr: "Allez dans 'Mes commandes' depuis votre profil. Pour chaque colis, vous voyez un suivi détaillé : Confirmée → Prête pour ramassage → Récupérée → En transit → En livraison → Livrée. Notre équipe vous appelle ou vous contacte par WhatsApp aux étapes clés.",
      en: "Go to 'My orders' from your profile. For each parcel, you see detailed tracking: Confirmed → Ready for pickup → Picked up → In transit → Out for delivery → Delivered. Our team calls or WhatsApps you at key steps.",
    },
  },
  {
    id: "ord-4",
    category: "orders",
    question: {
      fr: "Puis-je annuler ma commande ?",
      en: "Can I cancel my order?",
    },
    answer: {
      fr: "Oui, tant qu'aucun vendeur n'a marqué votre colis comme 'Prêt pour ramassage'. Contactez notre support par WhatsApp avec votre numéro de commande. Si la commande est déjà partie, vous pourrez la refuser à la livraison.",
      en: "Yes, as long as no seller has marked your parcel as 'Ready for pickup'. Contact our support via WhatsApp with your order number. If already shipped, you can refuse on delivery.",
    },
  },

  // ============= DELIVERY =============
  {
    id: "del-1",
    category: "delivery",
    question: {
      fr: "Comment se passe la livraison à Douala ou Yaoundé ?",
      en: "How does delivery work in Douala or Yaoundé?",
    },
    answer: {
      fr: "À Douala et Yaoundé, nous livrons directement à votre adresse par notre propre coursier sous 24 à 48 heures. Le livreur vous appelle avant de passer, vous inspectez le colis, et vous lui donnez votre code à 4 chiffres si tout est conforme. C'est notre mode de livraison standard.",
      en: "In Douala and Yaoundé, we deliver directly to your address with our own courier within 24-48 hours. The courier calls before arriving, you inspect the parcel, and give your 4-digit code if everything is fine. This is our standard delivery mode.",
    },
  },
  {
    id: "del-2",
    category: "delivery",
    question: {
      fr: "Et si je suis dans une autre ville (Bafoussam, Garoua, Bamenda...) ?",
      en: "What if I'm in another city (Bafoussam, Garoua, Bamenda...)?",
    },
    answer: {
      fr: "Pour toutes les autres villes camerounaises, nous expédions votre colis via un transporteur partenaire (Buca Voyages, General Express, etc.). Le colis arrive à l'agence du transporteur dans votre ville sous 2 à 7 jours selon la distance. Vous le retirez sur place avec votre pièce d'identité et votre code à 4 chiffres. Vous serez prévenu par appel ou SMS dès qu'il est disponible.",
      en: "For all other Cameroonian cities, we ship via a partner carrier (Buca Voyages, General Express, etc.). The parcel arrives at the carrier's agency in your city within 2-7 days depending on distance. You pick it up there with your ID and 4-digit code. You'll be notified by call or SMS when it's available.",
    },
  },
  {
    id: "del-3",
    category: "delivery",
    question: {
      fr: "Pourquoi cette différence entre Douala/Yaoundé et les autres villes ?",
      en: "Why this difference between Douala/Yaoundé and other cities?",
    },
    answer: {
      fr: "Nous avons notre propre flotte de coursiers à Douala et Yaoundé, ce qui nous permet de garantir la livraison à domicile. Pour les autres villes, nous nous appuyons sur des transporteurs nationaux fiables qui ont des agences partout : c'est plus rapide et plus économique que d'envoyer un coursier sur 500 km. Nous travaillons à étendre la livraison à domicile à plus de villes en 2025.",
      en: "We have our own courier fleet in Douala and Yaoundé which lets us guarantee home delivery. For other cities, we rely on reliable national carriers with agencies everywhere: it's faster and cheaper than sending a courier 500km away. We're working to extend home delivery to more cities in 2025.",
    },
  },
  {
    id: "del-4",
    category: "delivery",
    question: {
      fr: "Quels sont les délais exacts ?",
      en: "What are the exact delivery times?",
    },
    answer: {
      fr: "Livraison à domicile : Douala et Yaoundé en 24-48h. Expédition par transporteur : Edéa, Limbé, Kribi, Buea, Bafoussam, Dschang, Nkongsamba en 2-3 jours ; Bamenda, Ebolowa, Bertoua, Ngaoundéré en 3-5 jours ; Garoua, Maroua en 5-7 jours. Les délais sont indicatifs et peuvent varier selon le transporteur.",
      en: "Home delivery: Douala/Yaoundé in 24-48h. Carrier shipping: Edéa, Limbé, Kribi, Buea, Bafoussam, Dschang, Nkongsamba in 2-3 days; Bamenda, Ebolowa, Bertoua, Ngaoundéré in 3-5 days; Garoua, Maroua in 5-7 days. Times are indicative and may vary by carrier.",
    },
  },
  {
    id: "del-5",
    category: "delivery",
    question: {
      fr: "Combien coûte la livraison ?",
      en: "How much does delivery cost?",
    },
    answer: {
      fr: "Livraison à domicile (Douala/Yaoundé) : 2 000 FCFA pour le premier vendeur, 1 500 FCFA par vendeur additionnel. OFFERTE pour chaque vendeur dont vous avez commandé pour 50 000 FCFA ou plus. Expédition transporteur (autres villes) : 3 500 FCFA pour le premier vendeur, 2 500 FCFA par vendeur additionnel. Les frais d'expédition ne sont pas offerts car ils sont facturés par le transporteur tiers. Le détail est toujours affiché au checkout.",
      en: "Home delivery (Douala/Yaoundé): 2,000 FCFA for the first seller, 1,500 FCFA per additional seller. FREE for each seller you ordered 50,000+ FCFA from. Carrier shipping (other cities): 3,500 FCFA for the first seller, 2,500 FCFA per additional seller. Shipping fees are not waived since they're billed by the 3rd-party carrier. Details always shown at checkout.",
    },
  },
  {
    id: "del-6",
    category: "delivery",
    question: {
      fr: "Et si je suis absent au moment de la livraison à domicile ?",
      en: "What if I'm not home at delivery time?",
    },
    answer: {
      fr: "Le livreur vous appellera à l'avance. S'il ne vous trouve pas, la livraison est marquée 'échec' et reprogrammée gratuitement le lendemain. Après 2 échecs, vous devrez payer une nouvelle tentative ou la commande est annulée et remboursée (hors frais de livraison déjà engagés).",
      en: "The courier calls ahead. If you're not there, delivery is marked 'failed' and rescheduled for free the next day. After 2 failures, you'll pay for a new attempt or the order is cancelled and refunded (minus already-incurred delivery fees).",
    },
  },
  {
    id: "del-7",
    category: "delivery",
    question: {
      fr: "Combien de temps mon colis reste-t-il en agence de retrait ?",
      en: "How long does my parcel stay at the pickup agency?",
    },
    answer: {
      fr: "Le transporteur garde votre colis 7 jours ouvrés en agence après sa réception. Au-delà, le colis est renvoyé chez le vendeur et la commande est annulée. Vous serez remboursé du prix des produits, mais les frais d'expédition resteront acquis au transporteur. Pensez à venir le récupérer rapidement après notre notification.",
      en: "The carrier holds your parcel for 7 business days at the agency after receipt. After that, it's returned to the seller and the order is cancelled. You'll be refunded for the products, but shipping fees stay with the carrier. Please pick up promptly after our notification.",
    },
  },

  // ============= PAYMENT =============
  {
    id: "pay-1",
    category: "payment",
    question: {
      fr: "Quels modes de paiement acceptez-vous ?",
      en: "Which payment methods do you accept?",
    },
    answer: {
      fr: "Uniquement MTN Mobile Money (MOMO) et Orange Money (OM). Le paiement se fait en ligne au moment de passer la commande. Nous n'acceptons PAS le paiement à la livraison : c'est la condition pour garantir au vendeur qu'il sera payé même s'il expédie depuis Bafoussam vers Maroua, et c'est notre système de séquestre qui protège votre argent jusqu'à la confirmation de réception.",
      en: "Only MTN Mobile Money (MOMO) and Orange Money (OM). Payment is done online when placing the order. We do NOT accept cash on delivery: this is the condition to guarantee the seller will be paid even when shipping from Bafoussam to Maroua, and our escrow system protects your money until delivery confirmation.",
    },
  },
  {
    id: "pay-2",
    category: "payment",
    question: {
      fr: "Pourquoi pas de paiement à la livraison ?",
      en: "Why no cash on delivery?",
    },
    answer: {
      fr: "Trois raisons : (1) Pour les expéditions vers les autres villes, le transporteur tiers ne peut pas encaisser pour nous ni vous remettre un reçu sécurisé. (2) Les vendeurs n'enverraient jamais de marchandise sans garantie d'être payés — ils refuseraient les commandes hors Douala/Yaoundé. (3) Le séquestre KamerShop ne fonctionne que si l'argent est BLOQUÉ avant l'expédition. Vous restez intégralement protégé : c'est NOUS qui gardons votre argent jusqu'à confirmation, pas le vendeur.",
      en: "Three reasons: (1) For shipping to other cities, the 3rd-party carrier can't collect for us nor give you a secure receipt. (2) Sellers would never ship without payment guarantee — they'd refuse orders outside Douala/Yaoundé. (3) The KamerShop escrow only works if money is LOCKED before shipping. You remain fully protected: WE hold your money until confirmation, not the seller.",
    },
  },
  {
    id: "pay-3",
    category: "payment",
    question: {
      fr: "Comment se passe le paiement MOMO/OM ?",
      en: "How does the MOMO/OM payment work?",
    },
    answer: {
      fr: "Au moment de valider votre commande : (1) vous entrez votre numéro MOMO ou OM, (2) vous validez, (3) vous recevez une notification sur votre téléphone, (4) vous composez *126# (MOMO) ou #150*4# (OM) et confirmez avec votre code secret, (5) le débit est effectué et l'argent placé immédiatement dans notre séquestre. Tout se passe en moins d'une minute.",
      en: "When validating your order: (1) you enter your MOMO or OM number, (2) you confirm, (3) you receive a notification on your phone, (4) you dial *126# (MOMO) or #150*4# (OM) and confirm with your secret code, (5) the debit is processed and the money immediately placed in our escrow. All in less than a minute.",
    },
  },
  {
    id: "pay-4",
    category: "payment",
    question: {
      fr: "Vous gardez mon argent ? C'est sûr ?",
      en: "You hold my money? Is it safe?",
    },
    answer: {
      fr: "Oui, c'est précisément le but du séquestre : nous sommes un tiers de confiance. KamerShop est une société camerounaise enregistrée. Vos fonds sont conservés dans un compte dédié, séparé de notre trésorerie d'exploitation. En cas de problème (vendeur défaillant, colis non livré, produit non conforme), vous êtes intégralement remboursé sur le même compte MOMO/OM sous 5 jours ouvrés.",
      en: "Yes, that's the whole point of escrow: we're a trusted third party. KamerShop is a registered Cameroonian company. Your funds are held in a dedicated account, separate from operating cash. In case of issue (failing seller, undelivered parcel, non-compliant product), you're fully refunded on the same MOMO/OM account within 5 business days.",
    },
  },
  {
    id: "pay-5",
    category: "payment",
    question: {
      fr: "Que faire si le débit MOMO/OM échoue ?",
      en: "What if the MOMO/OM debit fails?",
    },
    answer: {
      fr: "Vérifiez votre solde et réessayez. Causes les plus fréquentes : solde insuffisant, mauvais code secret, délai dépassé (60 secondes), réseau Mobile Money temporairement indisponible. Aucune commande n'est créée tant que le paiement n'a pas réussi. Si le problème persiste, contactez notre support WhatsApp.",
      en: "Check your balance and try again. Common causes: insufficient balance, wrong secret code, timeout (60 seconds), Mobile Money network temporarily unavailable. No order is created until payment succeeds. If the issue persists, contact our WhatsApp support.",
    },
  },

  // ============= RETURNS =============
  {
    id: "ret-1",
    category: "returns",
    question: {
      fr: "Comment retourner un produit après livraison ?",
      en: "How do I return a product after delivery?",
    },
    answer: {
      fr: "Le meilleur moment pour 'retourner' un produit est AVANT de valider le code de livraison : si quelque chose ne va pas, refusez directement le colis au livreur, vous êtes remboursé sans frais. Si vous avez déjà confirmé, vous avez 7 jours pour le renvoyer (à vos frais sauf défaut avéré). Contactez notre support.",
      en: "The best time to 'return' is BEFORE confirming the delivery code: if something's wrong, refuse the parcel directly to the courier — full refund, no fees. If you've already confirmed, you have 7 days to send it back (at your cost unless defective). Contact support.",
    },
  },
  {
    id: "ret-2",
    category: "returns",
    question: {
      fr: "Délai de remboursement ?",
      en: "Refund timeframe?",
    },
    answer: {
      fr: "Si vous refusez à la livraison : remboursement automatique sous 5 jours ouvrés (même mode de paiement). Si retour après confirmation : 5 jours ouvrés après réception et contrôle du produit retourné.",
      en: "If refused at delivery: automatic refund within 5 business days (same payment method). If returned after confirmation: 5 business days after receipt and inspection.",
    },
  },

  // ============= ACCOUNT =============
  {
    id: "acc-1",
    category: "account",
    question: {
      fr: "Pourquoi créer un compte ?",
      en: "Why create an account?",
    },
    answer: {
      fr: "Un compte est obligatoire pour passer commande (sécurité du suivi). Vous pouvez ainsi suivre vos colis, voir les codes de livraison, contacter les vendeurs, sauvegarder vos adresses.",
      en: "An account is required to order (tracking security). You can then follow your parcels, see delivery codes, contact sellers, save addresses.",
    },
  },
  {
    id: "acc-2",
    category: "account",
    question: {
      fr: "Mot de passe oublié ?",
      en: "Forgot password?",
    },
    answer: {
      fr: "Contactez notre support WhatsApp ou par email à contact@kamershop.cm avec l'adresse email de votre compte.",
      en: "Contact our WhatsApp support or email contact@kamershop.cm with your account email.",
    },
  },
  {
    id: "acc-3",
    category: "account",
    question: {
      fr: "Comment supprimer mon compte ?",
      en: "How to delete my account?",
    },
    answer: {
      fr: "Envoyez 'Suppression de compte' à contact@kamershop.cm. Vos données sont supprimées sous 30 jours, sauf les commandes en cours et les obligations légales (factures conservées 10 ans).",
      en: "Email 'Account deletion' to contact@kamershop.cm. Data is deleted within 30 days, except ongoing orders and legal obligations (invoices kept 10 years).",
    },
  },

  // ============= SELLERS =============
  {
    id: "sel-1",
    category: "sellers",
    question: {
      fr: "Comment devenir vendeur ?",
      en: "How do I become a seller?",
    },
    answer: {
      fr: "À l'inscription, choisissez 'Vendeur', renseignez le nom de votre boutique et votre téléphone. Votre compte est créé en statut 'En attente'. Notre équipe valide sous 48h ouvrées et vous recevez un email d'activation.",
      en: "On signup, choose 'Seller', provide your shop name and phone. Account created in 'Pending'. Our team validates within 48 business hours and you receive an activation email.",
    },
  },
  {
    id: "sel-2",
    category: "sellers",
    question: {
      fr: "Quelle est la commission KamerShop ?",
      en: "What's the KamerShop commission?",
    },
    answer: {
      fr: "8% sur chaque vente conclue (livrée et confirmée). Aucun frais d'inscription, aucun abonnement mensuel. Si la commande est annulée ou refusée, aucune commission n'est prélevée.",
      en: "8% on each completed sale (delivered and confirmed). No registration fee, no monthly subscription. If the order is cancelled or refused, no commission is charged.",
    },
  },
  {
    id: "sel-3",
    category: "sellers",
    question: {
      fr: "Comment puis-je expédier en confiance ?",
      en: "How can I ship with confidence?",
    },
    answer: {
      fr: "Avant que vous n'expédiez, l'argent du client est déjà sécurisé dans notre séquestre. Vous le voyez clairement dans votre espace vendeur : 'Argent sécurisé - vous pouvez expédier'. Une fois le client a confirmé la réception avec son code, votre versement est libéré sous 48h sur votre Mobile Money.",
      en: "Before you ship, the client's money is already secured in our escrow. You see it clearly in your seller space: 'Funds secured — you can ship'. Once the client confirms with their code, your payout is released within 48h to your Mobile Money.",
    },
  },
  {
    id: "sel-4",
    category: "sellers",
    question: {
      fr: "Que se passe-t-il si le client refuse le colis ?",
      en: "What if the client refuses the parcel?",
    },
    answer: {
      fr: "Le client doit indiquer une raison. Le colis vous revient et le client est remboursé. Si vous estimez le refus abusif, ouvrez un litige depuis votre espace vendeur : notre équipe arbitre sous 48h sur la base des preuves (photos, descriptions, échanges).",
      en: "The client must give a reason. The parcel comes back to you and the client is refunded. If you think the refusal is unfair, open a dispute from your seller space: our team arbitrates within 48h based on evidence (photos, descriptions, conversations).",
    },
  },
  {
    id: "sel-5",
    category: "sellers",
    question: {
      fr: "Comment ajouter mes produits ?",
      en: "How do I add my products?",
    },
    answer: {
      fr: "Une fois votre compte vendeur activé, allez dans 'Espace vendeur' → 'Ajouter un produit'. Uploadez jusqu'à 5 photos (JPG/PNG, 5 Mo max chacune), remplissez nom, prix, catégorie, stock et publiez. Le produit apparaît immédiatement dans le catalogue.",
      en: "Once activated, go to 'Seller space' → 'Add a product'. Upload up to 5 photos (JPG/PNG, 5MB max each), fill name, price, category, stock and publish. Product appears immediately in the catalog.",
    },
  },
  {
    id: "sel-6",
    category: "sellers",
    question: {
      fr: "Quand suis-je payé ?",
      en: "When do I get paid?",
    },
    answer: {
      fr: "Dès que le client confirme la réception avec le code à 4 chiffres, votre payout (montant net après commission) est libéré dans votre wallet KamerShop. Les versements sur votre compte Mobile Money sont effectués chaque vendredi pour tous les payouts confirmés la semaine précédente.",
      en: "As soon as the client confirms with the 4-digit code, your payout (net after commission) is released to your KamerShop wallet. Transfers to your Mobile Money happen every Friday for all payouts confirmed the previous week.",
    },
  },
];
