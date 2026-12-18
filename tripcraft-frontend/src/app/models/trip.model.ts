import { Activity, Flight, Hotel } from './catalog.model';

/** Activité placée sur un jour du séjour (jour 1 = jour d'arrivée). */
export interface PlannedActivity extends Activity {
  day: number;
}

/** Voyage tel qu'il est renvoyé par l'API. */
export interface Trip {
  id: number;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  nights: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
  flight: Flight | null;
  hotel: Hotel | null;
  activities: PlannedActivity[];
}

/** Voyage en cours de préparation dans le planificateur. */
export interface TripDraft {
  /** présent uniquement quand on modifie un voyage déjà enregistré */
  id?: number;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  flight: Flight | null;
  hotel: Hotel | null;
  activities: PlannedActivity[];
}

/** Données envoyées à POST /api/trips et PUT /api/trips/:id. */
export interface TripPayload {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  flightId: number | null;
  hotelId: number | null;
  activities: { id: number; day: number }[];
}
