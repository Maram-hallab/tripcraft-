import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { PageHero } from '../../components/page-hero/page-hero';
import { ActivityCard } from '../../components/activity-card/activity-card';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { TripBar } from '../../components/trip-bar/trip-bar';
import { Activity } from '../../models/catalog.model';
import { CatalogService } from '../../services/catalog.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

@Component({
  selector: 'app-activities',
  imports: [FormsModule, PageHero, ActivityCard, LoadingSkeleton, EmptyState, TripBar],
  templateUrl: './activities.html',
  styleUrl: './activities.css',
})
export class Activities implements OnInit {
  private readonly catalog = inject(CatalogService);

  protected readonly activities = signal<Activity[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly selectedCategory = signal('Toutes');
  protected readonly searchText = signal('');

  /** Catégories construites à partir des données reçues. */
  protected readonly categories = computed(() => [
    'Toutes',
    ...new Set(this.activities().map((a) => a.category)),
  ]);

  protected readonly filteredActivities = computed(() => {
    const category = this.selectedCategory();
    const text = this.searchText().trim().toLowerCase();
    return this.activities().filter(
      (a) =>
        (category === 'Toutes' || a.category === category) &&
        (!text || `${a.name} ${a.city}`.toLowerCase().includes(text)),
    );
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.catalog.getActivities({ sort: 'rating' }).subscribe({
      next: (activities) => {
        this.activities.set(activities);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Impossible de charger les activités.'));
        this.loading.set(false);
      },
    });
  }

  resetFilters(): void {
    this.selectedCategory.set('Toutes');
    this.searchText.set('');
  }
}
