import { Routes } from '@angular/router';

import { adminGuard, authGuard } from './guards/auth.guard';

/**
 * Toutes les pages sont chargées à la demande (lazy loading) :
 * le code d'une page n'est téléchargé que lorsqu'on l'ouvre,
 * ce qui allège le chargement initial du site.
 */
export const routes: Routes = [
  {
    path: '',
    title: 'Accueil',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'flights',
    title: 'Vols',
    loadComponent: () => import('./pages/flights/flights').then((m) => m.Flights),
  },
  {
    path: 'hotels',
    title: 'Hôtels',
    loadComponent: () => import('./pages/hotels/hotels').then((m) => m.Hotels),
  },
  {
    path: 'activities',
    title: 'Activités',
    loadComponent: () => import('./pages/activities/activities').then((m) => m.Activities),
  },
  {
    path: 'packs',
    title: 'Packs voyage',
    loadComponent: () => import('./pages/packs/packs').then((m) => m.Packs),
  },
  {
    path: 'packs/:id',
    title: 'Détail du pack',
    loadComponent: () => import('./pages/pack-detail/pack-detail').then((m) => m.PackDetail),
  },
  {
    path: 'planner',
    title: 'Planificateur',
    loadComponent: () => import('./pages/planner/planner').then((m) => m.Planner),
  },
  {
    path: 'contact',
    title: 'Contact',
    loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact),
  },
  {
    path: 'login',
    title: 'Connexion',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Créer un compte',
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
  },

  // Espace personnel (connexion obligatoire)
  {
    path: 'my-trips',
    title: 'Mes voyages',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/my-trips/my-trips').then((m) => m.MyTrips),
  },
  {
    path: 'reservations',
    title: 'Mes réservations',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/reservations/reservations').then((m) => m.Reservations),
  },
  {
    path: 'profile',
    title: 'Mon profil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile').then((m) => m.Profile),
  },

  // Administration
  {
    path: 'admin',
    title: 'Administration',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
  },

  {
    path: '**',
    title: 'Page introuvable',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
  },
];
