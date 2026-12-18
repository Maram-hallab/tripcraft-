import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DtPipe } from '../../pipes/format.pipes';
import { TripService } from '../../services/trip.service';

/**
 * Petite barre "Mon voyage" affichée en bas des pages Vols, Hôtels et Activités :
 * elle résume le voyage en cours (éléments, total, budget) et mène au planificateur.
 */
@Component({
  selector: 'app-trip-bar',
  imports: [RouterLink, DtPipe],
  template: `
    @if (trip.itemCount() > 0) {
      <aside class="trip-bar fade-in" aria-label="Résumé de mon voyage">
        <div class="summary">
          <span class="icon" aria-hidden="true">🧳</span>
          <div>
            <strong>{{ trip.draft().name || 'Mon voyage' }}</strong>
            <span class="details">
              {{ trip.draft().flight ? '✈ Vol · ' : '' }}{{ trip.draft().hotel ? '🏨 Hôtel · ' : '' }}{{ trip.draft().activities.length }} activité(s)
            </span>
          </div>
        </div>

        <div class="money">
          <span>Total <strong>{{ trip.total() | dt }}</strong></span>
          @if (trip.draft().budget > 0) {
            <span [class.over]="trip.overBudget()">
              {{ trip.overBudget() ? 'Dépassement' : 'Reste' }}
              <strong>{{ trip.remainingAbs() | dt }}</strong>
            </span>
          }
        </div>

        <a routerLink="/planner" class="btn btn-primary btn-sm">Voir mon voyage →</a>
      </aside>
    }
  `,
  styles: `
    .trip-bar {
      position: sticky;
      bottom: 16px;
      z-index: 900;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      margin: 0 var(--page-padding) 16px;
      padding: 14px 20px;
      border-radius: var(--radius-lg);
      background: var(--color-navy);
      color: var(--color-white);
      box-shadow: var(--shadow-md);
    }

    .summary {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .icon {
      font-size: 26px;
    }

    .details {
      display: block;
      font-size: 13px;
      opacity: 0.85;
    }

    .money {
      display: flex;
      gap: 20px;
      font-size: 14px;
    }

    .money strong {
      color: var(--color-yellow);
    }

    .over strong {
      color: #ffb3a8;
    }

    @media (max-width: 600px) {
      .money {
        width: 100%;
        justify-content: space-between;
      }

      .btn {
        width: 100%;
      }
    }
  `,
})
export class TripBar {
  protected readonly trip = inject(TripService);
}
