import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';

import { API_URL } from '../../config/api.config';
import { User } from '../../models/user.model';
import { FrDatePipe } from '../../pipes/format.pipes';
import { AuthService } from '../../services/auth.service';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';

/** Page "Mon profil" : informations du compte et raccourcis. */
@Component({
  selector: 'app-profile',
  imports: [RouterLink, FrDatePipe],
  template: `
    <section class="section profile">
      <div class="card profile-card fade-in">
        <span class="avatar" aria-hidden="true">{{ initials() }}</span>
        <div>
          <span class="section-label">Mon profil</span>
          <h1>{{ details()?.full_name ?? auth.user()?.full_name }}</h1>
          <dl>
            <div><dt>Email</dt><dd>{{ details()?.email ?? auth.user()?.email }}</dd></div>
            <div><dt>Téléphone</dt><dd>{{ details()?.phone || 'Non renseigné' }}</dd></div>
            <div><dt>Rôle</dt><dd>{{ auth.isAdmin() ? 'Administrateur' : 'Voyageur' }}</dd></div>
            @if (details()?.created_at) {
              <div><dt>Membre depuis</dt><dd>{{ details()?.created_at | frDate }}</dd></div>
            }
          </dl>
        </div>
      </div>

      <h2 class="shortcuts-title">Raccourcis</h2>
      <div class="shortcuts">
        <a routerLink="/planner" class="shortcut card card-hover">
          <span aria-hidden="true">🧭</span>
          <strong>Planificateur</strong>
          <small>{{ trip.itemCount() }} élément(s) dans le voyage en cours</small>
        </a>
        <a routerLink="/my-trips" class="shortcut card card-hover">
          <span aria-hidden="true">🗺</span>
          <strong>Mes voyages</strong>
          <small>Modifier ou réserver</small>
        </a>
        <a routerLink="/reservations" class="shortcut card card-hover">
          <span aria-hidden="true">🎫</span>
          <strong>Mes réservations</strong>
          <small>Suivre leur statut</small>
        </a>
        @if (auth.isAdmin()) {
          <a routerLink="/admin" class="shortcut card card-hover">
            <span aria-hidden="true">🛠</span>
            <strong>Administration</strong>
            <small>Packs, réservations, messages</small>
          </a>
        }
      </div>

      <button type="button" class="btn btn-danger" (click)="logout()">Se déconnecter</button>
    </section>
  `,
  styles: `
    .profile {
      max-width: 1000px;
      margin: 0 auto;
    }

    .profile-card {
      display: flex;
      align-items: center;
      gap: 28px;
      padding: 32px;
    }

    .avatar {
      display: grid;
      place-items: center;
      width: 96px;
      height: 96px;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--color-navy);
      color: var(--color-white);
      font-size: 34px;
      font-weight: 700;
    }

    h1 {
      margin: 6px 0 12px;
      font-size: 28px;
    }

    dl {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 30px;
      margin: 0;
    }

    dt {
      color: var(--color-muted);
      font-size: 12px;
    }

    dd {
      margin: 0;
      font-weight: 600;
      overflow-wrap: anywhere;
    }

    .shortcuts-title {
      margin: 36px 0 16px;
      font-size: 20px;
    }

    .shortcuts {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 18px;
      margin-bottom: 30px;
    }

    .shortcut {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 22px;
      color: var(--color-navy);
      text-decoration: none;
    }

    .shortcut span {
      font-size: 28px;
    }

    .shortcut small {
      color: var(--color-muted);
    }

    @media (max-width: 650px) {
      .profile-card {
        flex-direction: column;
        text-align: center;
      }

      dl {
        grid-template-columns: 1fr;
        text-align: left;
      }
    }
  `,
})
export class Profile implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly trip = inject(TripService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  /** Infos complètes lues depuis l'API (/users/me). */
  protected readonly details = signal<User | null>(null);

  protected initials(): string {
    const name = this.auth.user()?.full_name ?? '';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  ngOnInit(): void {
    this.http.get<User>(`${API_URL}/users/me`).subscribe({
      next: (user) => this.details.set(user),
      // en cas d'erreur on garde simplement les infos de la session
      error: () => this.details.set(null),
    });
  }

  logout(): void {
    this.auth.logout();
    this.toast.info('Vous êtes déconnecté. À bientôt !');
    this.router.navigate(['/']);
  }
}
