import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { EmptyState } from '../../components/empty-state/empty-state';
import { StatusBadge } from '../../components/status-badge/status-badge';
import { Pack } from '../../models/catalog.model';
import {
  AdminStats,
  ContactMessage,
  Reservation,
  ReservationStatus,
  STATUS_LABELS,
} from '../../models/reservation.model';
import { DtPipe, FrDatePipe } from '../../pipes/format.pipes';
import { CatalogService } from '../../services/catalog.service';
import { ReservationService } from '../../services/reservation.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

type AdminTab = 'dashboard' | 'reservations' | 'packs' | 'messages';

/** Formulaire d'un pack (les éléments inclus sont saisis un par ligne). */
interface PackForm {
  id?: number;
  name: string;
  destination: string;
  durationDays: number;
  nights: number;
  price: number;
  category: string;
  rating: number;
  description: string;
  includesText: string;
  imageUrl: string;
  badge: string;
  featured: boolean;
}

const emptyPackForm = (): PackForm => ({
  name: '',
  destination: '',
  durationDays: 3,
  nights: 2,
  price: 500,
  category: 'Plage',
  rating: 4.5,
  description: '',
  includesText: '',
  imageUrl: '',
  badge: '',
  featured: false,
});

/** Espace administrateur : statistiques, réservations, packs et messages. */
@Component({
  selector: 'app-admin',
  imports: [FormsModule, LoadingSkeleton, EmptyState, StatusBadge, DtPipe, FrDatePipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly reservationService = inject(ReservationService);
  private readonly toast = inject(ToastService);

  protected readonly tab = signal<AdminTab>('dashboard');
  protected readonly tabs: { id: AdminTab; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' },
    { id: 'reservations', label: 'Réservations' },
    { id: 'packs', label: 'Packs' },
    { id: 'messages', label: 'Messages' },
  ];

  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly reservations = signal<Reservation[]>([]);
  protected readonly packs = signal<Pack[]>([]);
  protected readonly messages = signal<ContactMessage[]>([]);

  protected readonly statuses = Object.entries(STATUS_LABELS) as [ReservationStatus, string][];
  protected readonly categories = ['Plage', 'Culture', 'Aventure', 'Nature'];

  // formulaire des packs
  protected packForm: PackForm = emptyPackForm();
  protected readonly showPackForm = signal(false);
  protected readonly savingPack = signal(false);
  protected readonly confirmDeleteId = signal<number | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      stats: this.reservationService.getStats(),
      reservations: this.reservationService.getAll(),
      packs: this.catalog.getPacks(),
      messages: this.reservationService.getMessages(),
    }).subscribe({
      next: (data) => {
        this.stats.set(data.stats);
        this.reservations.set(data.reservations);
        this.packs.set(data.packs);
        this.messages.set(data.messages);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, "Impossible de charger l'administration."));
        this.loading.set(false);
      },
    });
  }

  /** Recharge uniquement les chiffres du tableau de bord. */
  private refreshStats(): void {
    this.reservationService.getStats().subscribe((stats) => this.stats.set(stats));
  }

  // ----- Réservations -----

  changeStatus(reservation: Reservation, status: ReservationStatus): void {
    this.reservationService.updateStatus(reservation.id, status).subscribe({
      next: (updated) => {
        this.reservations.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
        this.refreshStats();
        this.toast.success(`Réservation n° ${updated.id} : ${STATUS_LABELS[updated.status]}.`);
      },
      error: (err) => this.toast.error(errorMessage(err, 'Le statut n’a pas pu être modifié.')),
    });
  }

  // ----- Packs -----

  newPack(): void {
    this.packForm = emptyPackForm();
    this.showPackForm.set(true);
  }

  editPack(pack: Pack): void {
    this.packForm = {
      id: pack.id,
      name: pack.name,
      destination: pack.destination,
      durationDays: pack.durationDays,
      nights: pack.nights,
      price: pack.price,
      category: pack.category,
      rating: pack.rating,
      description: pack.description,
      includesText: pack.includes.join('\n'),
      imageUrl: pack.imageUrl,
      badge: pack.badge ?? '',
      featured: pack.featured,
    };
    this.showPackForm.set(true);
  }

  cancelPackForm(): void {
    this.showPackForm.set(false);
  }

  savePack(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.toast.error('Complétez les champs obligatoires du pack.');
      return;
    }

    const { id, includesText, ...fields } = this.packForm;
    const payload: Partial<Pack> = {
      ...fields,
      badge: fields.badge.trim() || null,
      includes: includesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };

    this.savingPack.set(true);
    const request = id
      ? this.catalog.update<Pack>('packs', id, payload)
      : this.catalog.create<Pack>('packs', payload);

    request.subscribe({
      next: (saved) => {
        this.packs.update((list) =>
          id ? list.map((p) => (p.id === saved.id ? saved : p)) : [...list, saved],
        );
        this.savingPack.set(false);
        this.showPackForm.set(false);
        this.refreshStats();
        this.toast.success(id ? 'Pack modifié.' : 'Pack ajouté au catalogue.');
      },
      error: (err) => {
        this.savingPack.set(false);
        this.toast.error(errorMessage(err, "Le pack n'a pas pu être enregistré."));
      },
    });
  }

  deletePack(pack: Pack): void {
    if (this.confirmDeleteId() !== pack.id) {
      this.confirmDeleteId.set(pack.id);
      return;
    }

    this.catalog.delete('packs', pack.id).subscribe({
      next: () => {
        this.packs.update((list) => list.filter((p) => p.id !== pack.id));
        this.confirmDeleteId.set(null);
        this.refreshStats();
        this.toast.info(`Le pack « ${pack.name} » a été supprimé.`);
      },
      error: (err) => this.toast.error(errorMessage(err, 'La suppression a échoué.')),
    });
  }
}
