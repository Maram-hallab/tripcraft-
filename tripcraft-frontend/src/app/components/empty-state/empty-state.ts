import { Component, input } from '@angular/core';

/**
 * Message affiché quand une liste est vide ou quand le chargement a échoué.
 * Des boutons d'action peuvent être placés entre les balises.
 */
@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty fade-in" [class.error]="type() === 'error'" [attr.role]="type() === 'error' ? 'alert' : null">
      <span class="icon" aria-hidden="true">{{ icon() }}</span>
      <h3>{{ heading() }}</h3>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <div class="actions">
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .empty {
      padding: 48px 24px;
      border: 2px dashed var(--color-border);
      border-radius: var(--radius-lg);
      text-align: center;
      background: var(--color-bg-soft);
    }

    .empty.error {
      border-color: #f0b4b4;
      background: var(--color-danger-bg);
    }

    .icon {
      font-size: 40px;
    }

    h3 {
      margin: 10px 0 6px;
      font-size: 19px;
    }

    p {
      max-width: 460px;
      margin: 0 auto;
      color: var(--color-muted);
    }

    .actions {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 18px;
    }

    .actions:empty {
      display: none;
    }
  `,
})
export class EmptyState {
  readonly icon = input('🧳');
  readonly heading = input.required<string>();
  readonly message = input('');
  readonly type = input<'empty' | 'error'>('empty');
}
