/**
 * Référentiel des villes desservies par KamerShop.
 *
 * Deux modes logistiques :
 *
 *   - "delivery"  → Livraison à domicile par notre coursier
 *                   Concerne uniquement Douala et Yaoundé pour l'instant.
 *                   Délai court (24-48h), tarif standard.
 *
 *   - "shipping"  → Expédition via transporteur partenaire (Buca Voyages,
 *                   General Express, etc.) jusqu'à l'agence de la ville.
 *                   Le client retire son colis à l'agence sur présentation
 *                   d'une pièce d'identité et du code de livraison à 4 chiffres.
 *                   Délai 3-7 jours, surcoût d'expédition inter-villes.
 *
 * Pour ajouter une nouvelle ville, ajouter une entrée ici. Si Douala/Yaoundé
 * passent en mode "shipping" temporairement (rupture de coursier), changer
 * juste le `mode`.
 */

export type CityMode = "delivery" | "shipping";

export interface CityInfo {
  name: string;
  mode: CityMode;
  /** Délai indicatif affiché au client (texte court) */
  eta: string;
  /** Région administrative camerounaise */
  region: string;
}

export const CITIES: CityInfo[] = [
  // ─── Livraison à domicile (Douala & Yaoundé) ───────────────────────────
  { name: "Douala", mode: "delivery", eta: "24-48h", region: "Littoral" },
  { name: "Yaoundé", mode: "delivery", eta: "24-48h", region: "Centre" },

  // ─── Expédition par transporteur ────────────────────────────────────────
  { name: "Bafoussam", mode: "shipping", eta: "2-3 jours", region: "Ouest" },
  { name: "Bamenda", mode: "shipping", eta: "3-4 jours", region: "Nord-Ouest" },
  { name: "Buea", mode: "shipping", eta: "2-3 jours", region: "Sud-Ouest" },
  { name: "Limbé", mode: "shipping", eta: "2-3 jours", region: "Sud-Ouest" },
  { name: "Kribi", mode: "shipping", eta: "2-3 jours", region: "Sud" },
  { name: "Ebolowa", mode: "shipping", eta: "3-4 jours", region: "Sud" },
  { name: "Bertoua", mode: "shipping", eta: "3-5 jours", region: "Est" },
  { name: "Ngaoundéré", mode: "shipping", eta: "4-5 jours", region: "Adamaoua" },
  { name: "Garoua", mode: "shipping", eta: "5-7 jours", region: "Nord" },
  { name: "Maroua", mode: "shipping", eta: "5-7 jours", region: "Extrême-Nord" },
  { name: "Dschang", mode: "shipping", eta: "2-3 jours", region: "Ouest" },
  { name: "Edéa", mode: "shipping", eta: "2 jours", region: "Littoral" },
  { name: "Nkongsamba", mode: "shipping", eta: "2-3 jours", region: "Littoral" },
];

/** Trouve une ville par nom (insensible à la casse, accents tolérés). */
export function findCity(name: string): CityInfo | undefined {
  const norm = name.trim().toLowerCase();
  return CITIES.find((c) => c.name.toLowerCase() === norm);
}

/** Retourne le mode de la ville, "shipping" par défaut si inconnue. */
export function getCityMode(name: string): CityMode {
  return findCity(name)?.mode ?? "shipping";
}

/** Liste des noms de villes en livraison directe. */
export const DELIVERY_CITIES = CITIES.filter((c) => c.mode === "delivery").map((c) => c.name);

/** Liste des noms de villes en expédition. */
export const SHIPPING_CITIES = CITIES.filter((c) => c.mode === "shipping").map((c) => c.name);
