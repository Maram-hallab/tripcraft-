import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_URL } from '../config/api.config';
import { Activity, CatalogQuery, Flight, Hotel, Pack } from '../models/catalog.model';

export type CatalogResource = 'flights' | 'hotels' | 'activities' | 'packs';

/**
 * Accès au catalogue : vols, hôtels, activités et packs.
 * Lecture pour tout le monde, création / modification / suppression pour les admins.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  getFlights(query: CatalogQuery = {}): Observable<Flight[]> {
    return this.list<Flight>('flights', query);
  }

  getHotels(query: CatalogQuery = {}): Observable<Hotel[]> {
    return this.list<Hotel>('hotels', query);
  }

  getActivities(query: CatalogQuery = {}): Observable<Activity[]> {
    return this.list<Activity>('activities', query);
  }

  getPacks(query: CatalogQuery = {}): Observable<Pack[]> {
    return this.list<Pack>('packs', query);
  }

  getPack(id: number): Observable<Pack> {
    return this.http.get<Pack>(`${API_URL}/packs/${id}`);
  }

  // ----- Administration -----

  create<T>(resource: CatalogResource, item: Partial<T>): Observable<T> {
    return this.http.post<T>(`${API_URL}/${resource}`, item);
  }

  update<T>(resource: CatalogResource, id: number, item: Partial<T>): Observable<T> {
    return this.http.put<T>(`${API_URL}/${resource}/${id}`, item);
  }

  delete(resource: CatalogResource, id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/${resource}/${id}`);
  }

  /** Construit l'URL avec les filtres non vides (?city=Djerba&sort=price_asc). */
  private list<T>(resource: CatalogResource, query: CatalogQuery): Observable<T[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<T[]>(`${API_URL}/${resource}`, { params });
  }
}
