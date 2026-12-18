import { Component, inject } from '@angular/core';

import { ToastService } from '../../services/toast.service';

/** Affiche les notifications du ToastService (en bas à droite de l'écran). */
@Component({
  selector: 'app-toast-container',
  template: `
    <!-- aria-live : les lecteurs d'écran annoncent les nouvelles notifications -->
    <div class="toasts" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class.toast-success]="toast.type === 'success'"
             [class.toast-error]="toast.type === 'error'" role="status">
          <span class="icon" aria-hidden="true">
            {{ toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : 'i' }}
          </span>
          <p>{{ toast.message }}</p>
          <button
            type="button"
            class="close"
            aria-label="Fermer la notification"
            (click)="toastService.dismiss(toast.id)"
          >
            ×
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 3000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: min(380px, calc(100vw - 40px));
    }

    .toast {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px 14px 14px 16px;
      border-radius: var(--radius-md);
      background: var(--color-navy);
      color: var(--color-white);
      box-shadow: var(--shadow-md);
      animation: fade-in-up 0.3s ease;
    }

    .toast p {
      flex: 1;
      margin: 2px 0 0;
      font-size: 14px;
    }

    .icon {
      flex-shrink: 0;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      font-size: 13px;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.2);
    }

    .toast-success .icon {
      background: var(--color-teal);
      color: var(--color-navy);
    }

    .toast-error {
      background: var(--color-danger);
    }

    .close {
      border: none;
      background: none;
      color: inherit;
      font-size: 20px;
      line-height: 1;
      opacity: 0.8;
    }
  `,
})
export class ToastContainer {
  protected readonly toastService = inject(ToastService);
}
