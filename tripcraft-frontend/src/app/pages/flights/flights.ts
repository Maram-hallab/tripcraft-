import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { PageHero } from '../../components/page-hero/page-hero';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { TripBar } from '../../components/trip-bar/trip-bar';
import { Flight } from '../../models/catalog.model';
import { DtPipe } from '../../pipes/format.pipes';
import { CatalogService } from '../../services/catalog.service';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

type FlightSort = 'price_asc' | 'price_desc' | 'departure';

@Component({
  selector: 'app-flights',
  imports: [FormsModule, PageHero, LoadingSkeleton, EmptyState, TripBar, DtPipe],
  templateUrl: './flights.html',
  styleUrl: './flights.css',
})
export class Flights implements OnInit {
  private readonly catalog = inject(CatalogService);
  protected readonly trip = inject(TripService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Données reçues de l'API
  protected readonly flights = signal<Flight[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  // Recherche (envoyée à l'API)
  protected from = this.route.snapshot.queryParamMap.get('from') ?? '';
  protected to = this.route.snapshot.queryParamMap.get('to') ?? this.trip.draft().destination;

  // Filtres et tri (appliqués directement dans le navigateur)
  protected readonly selectedAirlines = signal<string[]>([]);
  protected readonly maxPrice = signal(1000);
  protected readonly directOnly = signal(false);
  protected readonly sort = signal<FlightSort>('price_asc');

  protected readonly airlines = computed(() =>
    [...new Set(this.flights().map((f) => f.airline))].sort(),
  );

  protected readonly priceLimit = computed(() =>
    Math.max(1000, ...this.flights().map((f) => f.price)),
  );

  protected readonly visibleFlights = computed(() => {
    const airlines = this.selectedAirlines();
    const result = this.flights().filter(
      (f) =>
        f.price <= this.maxPrice() &&
        (!this.directOnly() || f.stops === 0) &&
        (airlines.length === 0 || airlines.includes(f.airline)),
    );

    switch (this.sort()) {
      case 'price_desc':
        return result.sort((a, b) => b.price - a.price);
      case 'departure':
        return result.sort((a, b) => a.departureTime.localeCompare(b.departureTime));
      default:
        return result.sort((a, b) => a.price - b.price);
    }
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.catalog.getFlights({ from: this.from, to: this.to }).subscribe({
      next: (flights) => {
        this.flights.set(flights);
        this.maxPrice.set(this.priceLimit());
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger les vols.'));
        this.loading.set(false);
      },
    });
  }

  /** Nouvelle recherche : on met à jour l'URL (partageable) et on recharge. */
  search(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { from: this.from || null, to: this.to || null },
      replaceUrl: true,
    });
    this.load();
  }

  toggleAirline(airline: string, checked: boolean): void {
    this.selectedAirlines.update((list) =>
      checked ? [...list, airline] : list.filter((a) => a !== airline),
    );
  }

  resetFilters(): void {
    this.selectedAirlines.set([]);
    this.directOnly.set(false);
    this.maxPrice.set(this.priceLimit());
  }

  isChosen(flight: Flight): boolean {
    return this.trip.draft().flight?.id === flight.id;
  }

  choose(flight: Flight): void {
    if (this.isChosen(flight)) {
      this.trip.setFlight(null);
      this.toast.info('Le vol a été retiré de votre voyage.');
      return;
    }
    this.trip.setFlight(flight);
    this.toast.success(`Vol ${flight.fromCode} → ${flight.toCode} ajouté à votre voyage.`);
  }
}
