import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../config/api.config';
import {
  AdminStats,
  ContactMessage,
  Reservation,
  ReservationStatus,
} from '../models/reservation.model';

/**
 * Réservations, messages de contact et statistiques admin.
 */
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);

  getMine(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${API_URL}/reservations`);
  }

  reserveTrip(tripId: number): Observable<Reservation> {
    return this.http.post<Reservation>(`${API_URL}/reservations`, { tripId });
  }

  reservePack(packId: number, travelers: number): Observable<Reservation> {
    return this.http.post<Reservation>(`${API_URL}/reservations`, { packId, travelers });
  }

  updateStatus(id: number, status: ReservationStatus): Observable<Reservation> {
    return this.http.patch<Reservation>(`${API_URL}/reservations/${id}/status`, { status });
  }

  // ----- Contact -----

  sendMessage(message: ContactMessage): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_URL}/messages`, message);
  }

  // ----- Administration -----

  getAll(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(`${API_URL}/reservations/all`);
  }

  getStats(): Observable<AdminStats> {
    return this.http.get<AdminStats>(`${API_URL}/admin/stats`);
  }

  getMessages(): Observable<ContactMessage[]> {
    return this.http.get<ContactMessage[]>(`${API_URL}/messages`);
  }
}
