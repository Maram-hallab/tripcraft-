import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { PageHero } from '../../components/page-hero/page-hero';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { TripBar } from '../../components/trip-bar/trip-bar';
import { Hotel } from '../../models/catalog.model';
import { DtPipe } from '../../pipes/format.pipes';
import { CatalogService } from '../../services/catalog.service';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

type HotelSort = 'price_asc' | 'price_desc' | 'rating';

const AMENITY_ICONS: Record<string, string> = {
  Piscine: '🏊',
  'Wi-Fi': '📶',
  Restaurant: '🍽',
  Parking: '🚗',
  Spa: '💆',
  'Vue mer': '🌊',
};

@Component({
  selector: 'app-hotels',
  imports: [FormsModule, PageHero, LoadingSkeleton, EmptyState, TripBar, DtPipe],
  templateUrl: './hotels.html',
  styleUrl: './hotels.css',
})
export class Hotels implements OnInit {
  private readonly catalog = inject(CatalogService);
  protected readonly trip = inject(TripService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly hotels = signal<Hotel[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected city = this.route.snapshot.queryParamMap.get('city') ?? this.trip.draft().destination;

  protected readonly selectedStars = signal<number[]>([]);
  protected readonly selectedAmenities = signal<string[]>([]);
  protected readonly maxPrice = signal(500);
  protected readonly sort = signal<HotelSort>('price_asc');

  protected readonly starOptions = [5, 4, 3];
  protected readonly amenityOptions = Object.keys(AMENITY_ICONS);

  protected readonly priceLimit = computed(() =>
    Math.max(500, ...this.hotels().map((h) => h.pricePerNight)),
  );

  protected readonly visibleHotels = computed(() => {
    const stars = this.selectedStars();
    const amenities = this.selectedAmenities();
    const result = this.hotels().filter(
      (h) =>
        h.pricePerNight <= this.maxPrice() &&
        (stars.length === 0 || stars.includes(h.stars)) &&
        amenities.every((a) => h.amenities.includes(a)),
    );

    switch (this.sort()) {
      case 'price_desc':
        return result.sort((a, b) => b.pricePerNight - a.pricePerNight);
      case 'rating':
        return result.sort((a, b) => b.rating - a.rating);
      default:
        return result.sort((a, b) => a.pricePerNight - b.pricePerNight);
    }
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.catalog.getHotels({ city: this.city }).subscribe({
      next: (hotels) => {
        this.hotels.set(hotels);
        this.maxPrice.set(this.priceLimit());
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger les hôtels.'));
        this.loading.set(false);
      },
    });
  }

  search(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { city: this.city || null },
      replaceUrl: true,
    });
    this.load();
  }

  toggle(list: 'stars' | 'amenities', value: number | string, checked: boolean): void {
    if (list === 'stars') {
      const stars = value as number;
      this.selectedStars.update((l) => (checked ? [...l, stars] : l.filter((s) => s !== stars)));
    } else {
      const amenity = value as string;
      this.selectedAmenities.update((l) => (checked ? [...l, amenity] : l.filter((a) => a !== amenity)));
    }
  }

  resetFilters(): void {
    this.selectedStars.set([]);
    this.selectedAmenities.set([]);
    this.maxPrice.set(this.priceLimit());
  }

  icon(amenity: string): string {
    return AMENITY_ICONS[amenity] ?? '•';
  }

  starsLabel(count: number): string {
    return '★'.repeat(count) + '☆'.repeat(5 - count);
  }

  isChosen(hotel: Hotel): boolean {
    return this.trip.draft().hotel?.id === hotel.id;
  }

  choose(hotel: Hotel): void {
    if (this.isChosen(hotel)) {
      this.trip.setHotel(null);
      this.toast.info("L'hôtel a été retiré de votre voyage.");
      return;
    }
    this.trip.setHotel(hotel);
    this.toast.success(`${hotel.name} ajouté à votre voyage.`);
  }
}
