import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Pages réservées aux utilisateurs connectés (Mes voyages, Réservations, Profil). */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }

  inject(ToastService).info('Connectez-vous pour accéder à cette page.');
  // après la connexion, on renverra l'utilisateur sur la page demandée
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Pages réservées aux administrateurs. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAdmin()) {
    return true;
  }

  inject(ToastService).error('Accès réservé aux administrateurs.');
  return router.createUrlTree(['/']);
};
