import { Component, computed, input } from '@angular/core';

import { ReservationStatus, STATUS_LABELS } from '../../models/reservation.model';

/** Pastille colorée indiquant le statut d'une réservation. */
@Component({
  selector: 'app-status-badge',
  template: `<span [class]="'status ' + status()">{{ label() }}</span>`,
  styles: `
    .status {
      display: inline-block;
      padding: 4px 12px;
      border-radius: var(--radius-pill);
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }

    .en_attente {
      background: var(--color-warning-bg);
      color: var(--color-warning);
    }

    .confirmee {
      background: var(--color-success-bg);
      color: var(--color-success);
    }

    .annulee {
      background: var(--color-danger-bg);
      color: var(--color-danger);
    }
  `,
})
export class StatusBadge {
  readonly status = input.required<ReservationStatus>();
  protected readonly label = computed(() => STATUS_LABELS[this.status()]);
}
