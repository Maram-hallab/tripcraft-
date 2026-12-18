import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, switchMap } from 'rxjs';

import { PageHero } from '../../components/page-hero/page-hero';
import { ActivityCard } from '../../components/activity-card/activity-card';
import { LoadingSkeleton } from '../../components/loading-skeleton/loading-skeleton';
import { Activity } from '../../models/catalog.model';
import { DtPipe, FrDatePipe } from '../../pipes/format.pipes';
import { AuthService } from '../../services/auth.service';
import { CatalogService } from '../../services/catalog.service';
import { ReservationService } from '../../services/reservation.service';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

/**
 * Planificateur : l'utilisateur compose son voyage en 4 étapes
 * (infos → vol et hôtel → activités → programme jour par jour),
 * avec le budget suivi en temps réel dans la colonne de droite.
 * Toutes les données du voyage sont dans TripService.
 */
@Component({
  selector: 'app-planner',
  imports: [FormsModule, RouterLink, PageHero, ActivityCard, LoadingSkeleton, DtPipe, FrDatePipe],
  templateUrl: './planner.html',
  styleUrl: './planner.css',
})
export class Planner implements OnInit {
  protected readonly trip = inject(TripService);
  private readonly catalog = inject(CatalogService);
  private readonly reservations = inject(ReservationService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly travelerOptions = [1, 2, 3, 4, 5, 6];

  protected readonly activities = signal<Activity[]>([]);
  protected readonly loadingActivities = signal(true);

  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly confirmReset = signal(false);

  /** Activités proposées : celles de la destination choisie (sinon toutes). */
  protected readonly suggestions = computed(() => {
    const destination = this.trip.draft().destination.trim().toLowerCase();
    const all = this.activities();
    const local = all.filter((a) => destination && a.city.toLowerCase().includes(destination));
    return local.length ? local : all;
  });

  protected readonly hasLocalSuggestions = computed(() => {
    const destination = this.trip.draft().destination.trim().toLowerCase();
    return !!destination && this.activities().some((a) => a.city.toLowerCase().includes(destination));
  });

  /** Erreurs du formulaire (affichées après un premier essai d'enregistrement). */
  protected readonly formErrors = computed(() => {
    const d = this.trip.draft();
    return {
      name: !d.name.trim() ? 'Donnez un nom à votre voyage.' : '',
      destination: !d.destination.trim() ? 'Indiquez une destination.' : '',
      startDate: !d.startDate ? 'Choisissez la date de départ.' : '',
      endDate: !d.endDate
        ? 'Choisissez la date de retour.'
        : d.endDate < d.startDate
          ? 'La date de retour doit être après le départ.'
          : '',
    };
  });

  /** Liste des jours du séjour [1, 2, 3…] pour le menu « déplacer au jour… ». */
  protected readonly dayOptions = computed(() =>
    Array.from({ length: this.trip.dayCount() }, (_, i) => i + 1),
  );

  protected readonly isValid = computed(() => Object.values(this.formErrors()).every((e) => !e));

  ngOnInit(): void {
    this.catalog.getActivities({ sort: 'rating' }).subscribe({
      next: (activities) => {
        this.activities.set(activities);
        this.loadingActivities.set(false);
      },
      error: () => this.loadingActivities.set(false),
    });
  }

  /** Enregistre le voyage (création ou mise à jour). */
  save(thenReserve = false): void {
    this.submitted.set(true);

    if (!this.isValid()) {
      this.toast.error('Complétez les informations du voyage (étape 1).');
      document.getElementById('step-info')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (thenReserve && this.trip.total() === 0) {
      this.toast.error('Ajoutez au moins un vol, un hôtel ou une activité avant de réserver.');
      return;
    }

    // le brouillon est gardé dans le navigateur : rien n'est perdu pendant la connexion
    if (!this.auth.isLoggedIn()) {
      this.toast.info('Connectez-vous pour enregistrer votre voyage. Il vous attendra ici.');
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/planner' } });
      return;
    }

    this.saving.set(true);
    const request: Observable<unknown> = thenReserve
          ? this.trip.save().pipe(switchMap((trip) => this.reservations.reserveTrip(trip.id)))
      : this.trip.save();

    request.subscribe({
      next: () => {
        this.saving.set(false);
        if (thenReserve) {
          this.toast.success('Voyage réservé ! Vous le retrouverez dans « Mes réservations ».');
          this.trip.reset();
          this.router.navigate(['/reservations']);
        } else {
          this.toast.success('Votre voyage est enregistré.');
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(errorMessage(err, "Le voyage n'a pas pu être enregistré."));
      },
    });
  }

  /** "Recommencer" demande une confirmation (deuxième clic). */
  reset(): void {
    if (!this.confirmReset()) {
      this.confirmReset.set(true);
      setTimeout(() => this.confirmReset.set(false), 4000);
      return;
    }
    this.trip.reset();
    this.confirmReset.set(false);
    this.submitted.set(false);
    this.toast.info('Nouveau voyage : à vous de jouer !');
  }

}
