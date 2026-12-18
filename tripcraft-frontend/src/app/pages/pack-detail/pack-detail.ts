import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { EmptyState } from '../../components/empty-state/empty-state';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { Pack } from '../../models/catalog.model';
import { DtPipe } from '../../pipes/format.pipes';
import { AuthService } from '../../services/auth.service';
import { CatalogService } from '../../services/catalog.service';
import { ReservationService } from '../../services/reservation.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

/** Détail d'un pack + réservation (route /packs/:id). */
@Component({
  selector: 'app-pack-detail',
  imports: [FormsModule, RouterLink, EmptyState, LoadingSkeleton, DtPipe],
  templateUrl: './pack-detail.html',
  styleUrl: './pack-detail.css',
})
export class PackDetail implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly reservations = inject(ReservationService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** Paramètre :id de l'URL (grâce à withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly pack = signal<Pack | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly booking = signal(false);

  protected readonly travelers = signal(2);
  protected readonly travelerOptions = [1, 2, 3, 4, 5, 6];
  protected readonly total = computed(() => (this.pack()?.price ?? 0) * this.travelers());

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.catalog.getPack(Number(this.id())).subscribe({
      next: (pack) => {
        this.pack.set(pack);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Ce pack est introuvable.'));
        this.loading.set(false);
      },
    });
  }

  reserve(): void {
    const pack = this.pack();
    if (!pack) {
      return;
    }

    // il faut être connecté pour réserver : on revient ici après la connexion
    if (!this.auth.isLoggedIn()) {
      this.toast.info('Connectez-vous pour réserver ce pack.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    this.booking.set(true);
    this.reservations.reservePack(pack.id, this.travelers()).subscribe({
      next: () => {
        this.booking.set(false);
        this.toast.success('Réservation enregistrée ! Elle sera confirmée très vite.');
        this.router.navigate(['/reservations']);
      },
      error: (err) => {
        this.booking.set(false);
        this.toast.error(errorMessage(err, 'La réservation a échoué.'));
      },
    });
  }
}
