import { Component, HostListener, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../services/auth.service';
import { TripService } from '../../services/trip.service';
import { ToastService } from '../../services/toast.service';

/**
 * Barre de navigation commune à toutes les pages.
 * - Sur mobile / tablette : menu "burger" qui s'ouvre et se ferme.
 * - Affiche le nombre d'éléments du voyage en cours à côté de "Planificateur".
 * - Menu utilisateur (profil, voyages, réservations, admin, déconnexion).
 */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {
  protected readonly auth = inject(AuthService);
  protected readonly trip = inject(TripService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly userMenuOpen = signal(false);

  protected readonly links = [
    { path: '/', label: 'Accueil', exact: true },
    { path: '/flights', label: 'Vols', exact: false },
    { path: '/hotels', label: 'Hôtels', exact: false },
    { path: '/activities', label: 'Activités', exact: false },
    { path: '/packs', label: 'Packs', exact: false },
    { path: '/planner', label: 'Planificateur', exact: false },
    { path: '/contact', label: 'Contact', exact: false },
  ];

  constructor() {
    // on referme les menus après chaque changement de page
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeMenus());
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
    this.userMenuOpen.set(false);
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update((open) => !open);
  }

  logout(): void {
    this.auth.logout();
    this.closeMenus();
    this.toast.info('Vous êtes déconnecté. À bientôt !');
    this.router.navigate(['/']);
  }

  /** Touche Échap : ferme les menus ouverts. */
  @HostListener('document:keydown.escape')
  closeMenus(): void {
    this.menuOpen.set(false);
    this.userMenuOpen.set(false);
  }
}
