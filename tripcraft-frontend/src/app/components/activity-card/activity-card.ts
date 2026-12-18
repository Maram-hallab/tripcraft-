import { Component, computed, inject, input } from '@angular/core';

import { Activity } from '../../models/catalog.model';
import { DtPipe } from '../../pipes/format.pipes';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';

/**
 * Carte d'une activité avec le bouton "Ajouter à mon voyage".
 * Utilisée sur la page Activités et dans le planificateur (version compacte).
 */
@Component({
  selector: 'app-activity-card',
  imports: [DtPipe],
  template: `
    <article class="activity-card card card-hover" [class.compact]="compact()">
      <div class="image">
        <img [src]="activity().imageUrl" [alt]="activity().name" loading="lazy" decoding="async"
             width="600" height="400" />
        @if (!compact()) {
          <span class="badge badge-light category">{{ activity().category }}</span>
        }
        <span class="badge badge-light rating">
          ★ {{ activity().rating }}<span class="sr-only"> sur 5</span>
        </span>
      </div>

      <div class="content">
        <p class="destination"><span aria-hidden="true">📍</span> {{ activity().city }}, {{ activity().country }}</p>
        <h3>{{ activity().name }}</h3>
        @if (!compact()) {
          <p class="description">{{ activity().description }}</p>
        }
        <p class="duration"><span aria-hidden="true">◷</span> {{ activity().duration }}</p>

        <div class="footer">
          <p class="price-tag">{{ activity().price | dt }} <small>/ pers.</small></p>
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-primary]="!inTrip()"
            [class.btn-success]="inTrip()"
            [attr.aria-pressed]="inTrip()"
            [attr.aria-label]="(inTrip() ? 'Retirer de mon voyage : ' : 'Ajouter à mon voyage : ') + activity().name"
            (click)="toggle()"
          >
            {{ inTrip() ? 'Ajoutée ✓' : '+ Ajouter' }}
          </button>
        </div>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }

    .activity-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .image {
      position: relative;
      height: 200px;
      overflow: hidden;
    }

    .compact .image {
      height: 140px;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s;
    }

    .activity-card:hover img {
      transform: scale(1.06);
    }

    .category {
      position: absolute;
      top: 12px;
      left: 12px;
    }

    .rating {
      position: absolute;
      top: 12px;
      right: 12px;
    }

    .content {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 18px;
    }

    .destination {
      margin: 0;
      color: var(--color-teal-dark);
      font-size: 13px;
      font-weight: 600;
    }

    h3 {
      margin: 6px 0;
      font-size: 17px;
    }

    .compact h3 {
      font-size: 15px;
    }

    .description {
      margin: 0 0 8px;
      color: var(--color-muted);
      font-size: 14px;
    }

    .duration {
      flex: 1;
      margin: 0 0 12px;
      font-size: 13px;
    }

    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 12px;
      border-top: 1px solid var(--color-border);
    }

    .price-tag {
      margin: 0;
      font-size: 18px;
    }
  `,
})
export class ActivityCard {
  private readonly trip = inject(TripService);
  private readonly toast = inject(ToastService);

  readonly activity = input.required<Activity>();
  readonly compact = input(false);

  protected readonly inTrip = computed(() =>
    this.trip.draft().activities.some((a) => a.id === this.activity().id),
  );

  toggle(): void {
    const activity = this.activity();
    if (this.inTrip()) {
      this.trip.removeActivity(activity.id);
      this.toast.info(`« ${activity.name} » a été retirée de votre voyage.`);
    } else {
      this.trip.addActivity(activity);
      this.toast.success(`« ${activity.name} » a été ajoutée à votre voyage.`);
    }
  }
}
