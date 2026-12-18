import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { API_URL } from '../config/api.config';
import { Activity, Flight, Hotel } from '../models/catalog.model';
import { PlannedActivity, Trip, TripDraft, TripPayload } from '../models/trip.model';

const DRAFT_KEY = 'tripcraft-draft';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const emptyDraft = (): TripDraft => ({
  name: '',
  destination: '',
  startDate: '',
  endDate: '',
  travelers: 1,
  budget: 1500,
  flight: null,
  hotel: null,
  activities: [],
});

/** Nombre de nuits entre deux dates au format AAAA-MM-JJ. */
export function countNights(startDate: string, endDate: string): number {
  if (!startDate || !endDate) {
    return 0;
  }
  const nights = Math.round((Date.parse(endDate) - Date.parse(startDate)) / MS_PER_DAY);
  return Math.max(nights, 0);
}

/**
 * Le "panier" du planificateur : le voyage en cours de préparation.
 *
 * Il est partagé par toutes les pages : on peut ajouter un vol depuis la page
 * Vols, un hôtel depuis la page Hôtels, puis retrouver tout dans le
 * planificateur. Il est sauvegardé dans le navigateur (localStorage) pour ne
 * rien perdre en cas de rechargement de la page.
 *
 * Calcul du prix (identique au backend) :
 *   vol = prix × voyageurs · hôtel = prix/nuit × nuits × chambres (1 pour 2)
 *   activités = somme des prix × voyageurs
 */
@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly http = inject(HttpClient);

  private readonly state = signal<TripDraft>(this.restoreDraft());
  readonly draft = this.state.asReadonly();

  readonly isEditing = computed(() => this.state().id !== undefined);
  readonly nights = computed(() => countNights(this.state().startDate, this.state().endDate));
  readonly dayCount = computed(() => this.nights() + 1);
  readonly rooms = computed(() => Math.ceil(this.state().travelers / 2));

  readonly flightCost = computed(() => (this.state().flight?.price ?? 0) * this.state().travelers);
  readonly hotelCost = computed(
    () => (this.state().hotel?.pricePerNight ?? 0) * this.nights() * this.rooms(),
  );
  readonly activitiesCost = computed(
    () => this.state().activities.reduce((sum, a) => sum + a.price, 0) * this.state().travelers,
  );
  readonly total = computed(() => this.flightCost() + this.hotelCost() + this.activitiesCost());
  readonly remaining = computed(() => this.state().budget - this.total());
  readonly remainingAbs = computed(() => Math.abs(this.remaining()));
  readonly overBudget = computed(() => this.state().budget > 0 && this.remaining() < 0);
  readonly budgetPercent = computed(() => {
    const budget = this.state().budget;
    return budget > 0 ? Math.min(Math.round((this.total() / budget) * 100), 100) : 0;
  });

  /** Nombre d'éléments dans le voyage (affiché dans la barre "Mon voyage"). */
  readonly itemCount = computed(() => {
    const d = this.state();
    return (d.flight ? 1 : 0) + (d.hotel ? 1 : 0) + d.activities.length;
  });

  /** Activités regroupées par jour, pour afficher le programme. */
  readonly program = computed(() => {
    const { startDate, activities } = this.state();
    return Array.from({ length: this.dayCount() }, (_, index) => {
      const day = index + 1;
      const date = startDate ? new Date(Date.parse(startDate) + index * MS_PER_DAY) : null;
      return {
        day,
        date,
        activities: activities.filter((a) => a.day === day),
      };
    });
  });

  constructor() {
    // Sauvegarde automatique à chaque modification du voyage
    effect(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(this.state()));
      } catch {
        // stockage indisponible (navigation privée) : on ignore
      }
    });
  }

  // ----- Modification du voyage en cours -----

  update(changes: Partial<Omit<TripDraft, 'flight' | 'hotel' | 'activities'>>): void {
    this.state.update((draft) => ({ ...draft, ...changes }));
    // si le séjour raccourcit, on ramène les activités sur le dernier jour
    const lastDay = this.dayCount();
    this.state.update((draft) => ({
      ...draft,
      activities: draft.activities.map((a) => (a.day > lastDay ? { ...a, day: lastDay } : a)),
    }));
  }

  setFlight(flight: Flight | null): void {
    this.state.update((draft) => ({
      ...draft,
      flight,
      destination: draft.destination || flight?.toCity || '',
    }));
  }

  setHotel(hotel: Hotel | null): void {
    this.state.update((draft) => ({
      ...draft,
      hotel,
      destination: draft.destination || hotel?.city || '',
    }));
  }

  addActivity(activity: Activity, day = 1): void {
    if (this.hasActivity(activity.id)) {
      return;
    }
    const planned: PlannedActivity = { ...activity, day: Math.min(day, this.dayCount()) };
    this.state.update((draft) => ({
      ...draft,
      activities: [...draft.activities, planned],
      destination: draft.destination || activity.city,
    }));
  }

  removeActivity(id: number): void {
    this.state.update((draft) => ({
      ...draft,
      activities: draft.activities.filter((a) => a.id !== id),
    }));
  }

  moveActivity(id: number, day: number): void {
    this.state.update((draft) => ({
      ...draft,
      activities: draft.activities.map((a) => (a.id === id ? { ...a, day } : a)),
    }));
  }

  hasActivity(id: number): boolean {
    return this.state().activities.some((a) => a.id === id);
  }

  /** Recommencer un voyage vide. */
  reset(): void {
    this.state.set(emptyDraft());
  }

  /** Charger un voyage enregistré dans le planificateur pour le modifier. */
  edit(trip: Trip): void {
    this.state.set({
      id: trip.id,
      name: trip.name,
      destination: trip.destination,
      startDate: trip.startDate,
      endDate: trip.endDate,
      travelers: trip.travelers,
      budget: trip.budget,
      flight: trip.flight,
      hotel: trip.hotel,
      activities: trip.activities,
    });
  }

  // ----- API -----

  /** Crée le voyage (POST) ou le met à jour s'il existe déjà (PUT). */
  save(): Observable<Trip> {
    const draft = this.state();
    const request = draft.id
      ? this.http.put<Trip>(`${API_URL}/trips/${draft.id}`, this.toPayload(draft))
      : this.http.post<Trip>(`${API_URL}/trips`, this.toPayload(draft));

    // on garde l'id renvoyé : les prochains enregistrements feront une mise à jour
    return request.pipe(tap((trip) => this.state.update((d) => ({ ...d, id: trip.id }))));
  }

  getMyTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(`${API_URL}/trips`);
  }

  getTrip(id: number): Observable<Trip> {
    return this.http.get<Trip>(`${API_URL}/trips/${id}`);
  }

  deleteTrip(id: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/trips/${id}`).pipe(
      tap(() => {
        // si on supprime le voyage ouvert dans le planificateur, on le vide
        if (this.state().id === id) {
          this.reset();
        }
      }),
    );
  }

  private toPayload(draft: TripDraft): TripPayload {
    return {
      name: draft.name,
      destination: draft.destination,
      startDate: draft.startDate,
      endDate: draft.endDate,
      travelers: draft.travelers,
      budget: draft.budget,
      flightId: draft.flight?.id ?? null,
      hotelId: draft.hotel?.id ?? null,
      activities: draft.activities.map((a) => ({ id: a.id, day: a.day })),
    };
  }

  private restoreDraft(): TripDraft {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      return saved ? { ...emptyDraft(), ...JSON.parse(saved) } : emptyDraft();
    } catch {
      return emptyDraft();
    }
  }
}
