import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

/**
 * Petites notifications en bas de l'écran.
 * Elles remplacent les alert() du navigateur, qui bloquent la page.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('error', message, 6000);
  }

  info(message: string): void {
    this.show('info', message);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }

  private show(type: ToastType, message: string, duration = 4000): void {
    const id = this.nextId++;
    // on garde au maximum 3 notifications à l'écran
    this.toasts.update((list) => [...list.slice(-2), { id, type, message }]);
    setTimeout(() => this.dismiss(id), duration);
  }
}
