import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { API_URL } from '../config/api.config';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/**
 * Ajoute automatiquement le token JWT à chaque appel vers notre API,
 * et déconnecte l'utilisateur si le serveur répond 401 (session expirée).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const token = auth.getToken();
  const isApiCall = req.url.startsWith(API_URL);

  const request =
    token && isApiCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginCall = req.url.endsWith('/users/login');
      if (error.status === 401 && isApiCall && !isLoginCall && auth.isLoggedIn()) {
        auth.logout();
        toast.info('Votre session a expiré, veuillez vous reconnecter.');
        router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};

/** Transforme une erreur HTTP en message lisible pour l'utilisateur. */
export function errorMessage(error: unknown, fallback = 'Une erreur est survenue.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Impossible de joindre le serveur. Vérifiez que le backend est lancé.';
    }
    return error.error?.message ?? fallback;
  }
  return fallback;
}
