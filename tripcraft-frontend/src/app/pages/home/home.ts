import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { PageHero } from '../../components/page-hero/page-hero';
import { PackCard } from '../../components/pack-card/pack-card';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { Pack } from '../../models/catalog.model';
import { CatalogService } from '../../services/catalog.service';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink, PageHero, PackCard, LoadingSkeleton, EmptyState],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly trip = inject(TripService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  // Packs mis en avant
  protected readonly packs = signal<Pack[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  // Formulaire de recherche (pré-rempli avec le voyage en cours)
  protected search = {
    from: 'Tunis',
    destination: this.trip.draft().destination,
    startDate: this.trip.draft().startDate,
    endDate: this.trip.draft().endDate,
    travelers: this.trip.draft().travelers,
    budget: this.trip.draft().budget,
  };

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly travelerOptions = [1, 2, 3, 4, 5, 6];

  ngOnInit(): void {
    this.loadPacks();
  }

  loadPacks(): void {
    this.loading.set(true);
    this.error.set('');
    this.catalog.getPacks({ featured: true }).subscribe({
      next: (packs) => {
        this.packs.set(packs.slice(0, 3));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger les packs.'));
        this.loading.set(false);
      },
    });
  }

  /** On enregistre les infos dans le voyage en cours, puis on passe au choix du vol. */
  startTrip(): void {
    const { from, destination, startDate, endDate, travelers, budget } = this.search;

    if (startDate && endDate && endDate < startDate) {
      this.toast.error('La date de retour doit être après la date de départ.');
      return;
    }

    this.trip.update({ destination, startDate, endDate, travelers, budget });
    this.toast.success('C’est parti ! Choisissez maintenant votre vol.');
    this.router.navigate(['/flights'], { queryParams: { from, to: destination } });
  }
}
