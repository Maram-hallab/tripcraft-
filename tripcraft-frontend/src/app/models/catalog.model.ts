/** Vol (prix aller-retour par passager, en DT). */
export interface Flight {
  id: number;
  airline: string;
  fromCity: string;
  fromCode: string;
  toCity: string;
  toCode: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
  price: number;
}

/** Hôtel (prix par chambre et par nuit). */
export interface Hotel {
  id: number;
  name: string;
  city: string;
  country: string;
  stars: number;
  pricePerNight: number;
  rating: number;
  description: string;
  amenities: string[];
  badge: string | null;
  imageUrl: string;
}

/** Activité (prix par personne). */
export interface Activity {
  id: number;
  name: string;
  city: string;
  country: string;
  category: string;
  duration: string;
  price: number;
  rating: number;
  description: string;
  imageUrl: string;
}

/** Pack tout prêt (prix par personne). */
export interface Pack {
  id: number;
  name: string;
  destination: string;
  durationDays: number;
  nights: number;
  price: number;
  category: string;
  rating: number;
  description: string;
  includes: string[];
  imageUrl: string;
  badge: string | null;
  featured: boolean;
}

/** Filtres envoyés à l'API (tous optionnels). */
export type CatalogQuery = Record<string, string | number | boolean | undefined | null>;
