import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PageHero } from '../../components/page-hero/page-hero';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { StatusBadge } from '../../components/status-badge/status-badge';
import { Reservation, ReservationStatus, STATUS_LABELS } from '../../models/reservation.model';
import { DtPipe, FrDatePipe } from '../../pipes/format.pipes';
import { ReservationService } from '../../services/reservation.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

type StatusFilter = 'tous' | ReservationStatus;

/** Suivi des réservations de l'utilisateur (avec annulation). */
@Component({
  selector: 'app-reservations',
  imports: [RouterLink, PageHero, LoadingSkeleton, EmptyState, StatusBadge, DtPipe, FrDatePipe],
  templateUrl: './reservations.html',
  styleUrl: './reservations.css',
})
export class Reservations implements OnInit {
  private readonly reservationService = inject(ReservationService);
  private readonly toast = inject(ToastService);

  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly confirmCancelId = signal<number | null>(null);

  protected readonly filter = signal<StatusFilter>('tous');
  protected readonly filters: { value: StatusFilter; label: string }[] = [
    { value: 'tous', label: 'Toutes' },
    { value: 'en_attente', label: STATUS_LABELS.en_attente },
    { value: 'confirmee', label: STATUS_LABELS.confirmee },
    { value: 'annulee', label: STATUS_LABELS.annulee },
  ];

  protected readonly visible = computed(() =>
    this.filter() === 'tous'
      ? this.reservations()
      : this.reservations().filter((r) => r.status === this.filter()),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.reservationService.getMine().subscribe({
      next: (list) => {
        this.reservations.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger vos réservations.'));
        this.loading.set(false);
      },
    });
  }

  cancel(reservation: Reservation): void {
    if (this.confirmCancelId() !== reservation.id) {
      this.confirmCancelId.set(reservation.id);
      return;
    }

    this.busyId.set(reservation.id);
    this.reservationService.updateStatus(reservation.id, 'annulee').subscribe({
      next: (updated) => {
        this.reservations.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
        this.busyId.set(null);
        this.confirmCancelId.set(null);
        this.toast.info('Votre réservation a été annulée.');
      },
      error: (err) => {
        this.busyId.set(null);
        this.toast.error(errorMessage(err, "L'annulation a échoué."));
      },
    });
  }
}
