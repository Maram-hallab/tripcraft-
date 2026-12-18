import { Component, computed, input } from '@angular/core';

/**
 * Squelettes gris animés affichés pendant le chargement des données.
 * variant="card" → cartes avec image ; variant="row" → lignes horizontales.
 */
@Component({
  selector: 'app-loading-skeleton',
  template: `
    <div class="wrapper" [class.cards]="variant() === 'card'" role="status" aria-live="polite">
      <span class="sr-only">Chargement en cours…</span>
      @for (item of items(); track item) {
        @if (variant() === 'card') {
          <div class="skeleton-card" aria-hidden="true">
            <div class="skeleton image"></div>
            <div class="body">
              <div class="skeleton line short"></div>
              <div class="skeleton line"></div>
              <div class="skeleton line"></div>
              <div class="skeleton line medium"></div>
            </div>
          </div>
        } @else {
          <div class="skeleton-row" aria-hidden="true">
            <div class="skeleton avatar"></div>
            <div class="body">
              <div class="skeleton line medium"></div>
              <div class="skeleton line short"></div>
            </div>
            <div class="skeleton button"></div>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .wrapper {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .wrapper.cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 26px;
    }

    .skeleton-card,
    .skeleton-row {
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      overflow: hidden;
      background: var(--color-white);
    }

    .skeleton-row {
      display: flex;
      align-items: center;
      gap: 18px;
      padding: 22px;
    }

    .image {
      height: 200px;
      border-radius: 0;
    }

    .body {
      flex: 1;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .skeleton-row .body {
      padding: 0;
    }

    .line {
      height: 12px;
    }

    .short {
      width: 40%;
    }

    .medium {
      width: 70%;
    }

    .avatar {
      width: 48px;
      height: 48px;
      border-radius: 50%;
    }

    .button {
      width: 120px;
      height: 40px;
    }
  `,
})
export class LoadingSkeleton {
  readonly count = input(3);
  readonly variant = input<'card' | 'row'>('card');

  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}
