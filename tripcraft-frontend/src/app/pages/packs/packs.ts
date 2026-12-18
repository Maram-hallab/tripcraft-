import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { PageHero } from '../../components/page-hero/page-hero';
import { PackCard } from '../../components/pack-card/pack-card';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { Pack } from '../../models/catalog.model';
import { CatalogService } from '../../services/catalog.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

type PackSort = 'price_asc' | 'price_desc' | 'rating' | 'duration';

@Component({
  selector: 'app-packs',
  imports: [FormsModule, PageHero, PackCard, LoadingSkeleton, EmptyState],
  templateUrl: './packs.html',
  styleUrl: './packs.css',
})
export class Packs implements OnInit {
  private readonly catalog = inject(CatalogService);

  protected readonly packs = signal<Pack[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly selectedCategory = signal('Tous');
  protected readonly sort = signal<PackSort>('price_asc');

  protected readonly categories = computed(() => [
    'Tous',
    ...new Set(this.packs().map((p) => p.category)),
  ]);

  protected readonly visiblePacks = computed(() => {
    const category = this.selectedCategory();
    const result = this.packs().filter((p) => category === 'Tous' || p.category === category);

    switch (this.sort()) {
      case 'price_desc':
        return result.sort((a, b) => b.price - a.price);
      case 'rating':
        return result.sort((a, b) => b.rating - a.rating);
      case 'duration':
        return result.sort((a, b) => a.durationDays - b.durationDays);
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
    this.catalog.getPacks().subscribe({
      next: (packs) => {
        this.packs.set(packs);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger les packs.'));
        this.loading.set(false);
      },
    });
  }
}
