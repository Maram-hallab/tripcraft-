import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { PageHero } from '../../components/page-hero/page-hero';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { StatusBadge } from '../../components/status-badge/status-badge';
import { Trip } from '../../models/trip.model';
import { Reservation } from '../../models/reservation.model';
import { DtPipe, FrDatePipe } from '../../pipes/format.pipes';
import { TripService } from '../../services/trip.service';
import { ReservationService } from '../../services/reservation.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

/** Liste des voyages enregistrés : modifier, réserver ou supprimer. */
@Component({
  selector: 'app-my-trips',
  imports: [RouterLink, PageHero, LoadingSkeleton, EmptyState, StatusBadge, DtPipe, FrDatePipe],
  templateUrl: './my-trips.html',
  styleUrl: './my-trips.css',
})
export class MyTrips implements OnInit {
  private readonly tripService = inject(TripService);
  private readonly reservationService = inject(ReservationService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly trips = signal<Trip[]>([]);
  /** réservation active de chaque voyage (clé = id du voyage) */
  protected readonly reservationByTrip = signal<Map<number, Reservation>>(new Map());
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly busyId = signal<number | null>(null);
  protected readonly confirmDeleteId = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      trips: this.tripService.getMyTrips(),
      reservations: this.reservationService.getMine(),
    }).subscribe({
      next: ({ trips, reservations }) => {
        const map = new Map<number, Reservation>();
        for (const r of reservations) {
          if (r.tripId && r.status !== 'annulee') {
            map.set(r.tripId, r);
          }
        }
        this.trips.set(trips);
        this.reservationByTrip.set(map);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger vos voyages.'));
        this.loading.set(false);
      },
    });
  }

  edit(trip: Trip): void {
    this.tripService.edit(trip);
    this.router.navigate(['/planner']);
  }

  reserve(trip: Trip): void {
    this.busyId.set(trip.id);
    this.reservationService.reserveTrip(trip.id).subscribe({
      next: (reservation) => {
        this.reservationByTrip.update((map) => new Map(map).set(trip.id, reservation));
        this.busyId.set(null);
        this.toast.success(`« ${trip.name} » est réservé ! Suivez-le dans « Mes réservations ».`);
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err, 'La réservation a échoué.'));
      },
    });
  }

  /** Suppression en deux clics pour éviter les erreurs. */
  remove(trip: Trip): void {
    if (this.confirmDeleteId() !== trip.id) {
      this.confirmDeleteId.set(trip.id);
      return;
    }

    this.busyId.set(trip.id);
    this.tripService.deleteTrip(trip.id).subscribe({
      next: () => {
        this.trips.update((list) => list.filter((t) => t.id !== trip.id));
        this.busyId.set(null);
        this.confirmDeleteId.set(null);
        this.toast.info(`Le voyage « ${trip.name} » a été supprimé.`);
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err, 'La suppression a échoué.'));
      },
    });
  }

  newTrip(): void {
    this.tripService.reset();
    this.router.navigate(['/planner']);
  }
}
