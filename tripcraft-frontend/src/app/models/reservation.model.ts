export type ReservationStatus = 'en_attente' | 'confirmee' | 'annulee';

export interface Reservation {
  id: number;
  status: ReservationStatus;
  travelers: number;
  totalPrice: number;
  createdAt: string;
  tripId: number | null;
  tripName: string | null;
  startDate: string | null;
  packId: number | null;
  packName: string | null;
  destination: string | null;
  userName: string;
  userEmail: string;
}

export interface AdminStats {
  users: number;
  trips: number;
  reservations: number;
  pendingReservations: number;
  revenue: number;
  packs: number;
  messages: number;
}

export interface ContactMessage {
  id?: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt?: string;
}

/** Libellés affichés pour chaque statut. */
export const STATUS_LABELS: Record<ReservationStatus, string> = {
  en_attente: 'En attente',
  confirmee: 'Confirmée',
  annulee: 'Annulée',
};
