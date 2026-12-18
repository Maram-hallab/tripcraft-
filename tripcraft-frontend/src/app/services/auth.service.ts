import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { API_URL } from '../config/api.config';
import { LoginResponse, RegisterPayload, User } from '../models/user.model';

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

/**
 * Gère la session de l'utilisateur : connexion, inscription, déconnexion.
 * L'état est stocké dans des signals : tous les composants qui lisent
 * `user()` ou `isLoggedIn()` se mettent à jour automatiquement.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly currentUser = signal<User | null>(this.restoreUser());

  readonly user = this.currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this.currentUser() !== null);
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');
  readonly firstName = computed(() => this.currentUser()?.full_name.split(' ')[0] ?? '');

  login(email: string, password: string, rememberMe: boolean): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${API_URL}/users/login`, { email: email.trim(), password })
      .pipe(tap((response) => this.storeSession(response, rememberMe)));
  }

  register(payload: RegisterPayload): Observable<{ message: string; userId: number }> {
    return this.http.post<{ message: string; userId: number }>(`${API_URL}/users/register`, payload);
  }

  logout(): void {
    for (const storage of [localStorage, sessionStorage]) {
      storage.removeItem(TOKEN_KEY);
      storage.removeItem(USER_KEY);
    }
    this.currentUser.set(null);
  }

  /** Token JWT à envoyer dans les requêtes (null si absent ou expiré). */
  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
    if (!token || this.isExpired(token)) {
      return null;
    }
    return token;
  }

  private storeSession(response: LoginResponse, rememberMe: boolean): void {
    // "Se souvenir de moi" → localStorage (reste après fermeture du navigateur)
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TOKEN_KEY, response.token);
    storage.setItem(USER_KEY, JSON.stringify(response.user));
    this.currentUser.set(response.user);
  }

  /** Recharge l'utilisateur au démarrage de l'application (rafraîchissement de page). */
  private restoreUser(): User | null {
    try {
      const token = localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
      const user = localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);
      if (!token || !user || this.isExpired(token)) {
        return null;
      }
      return JSON.parse(user) as User;
    } catch {
      return null;
    }
  }

  /** Lit la date d'expiration contenue dans le token JWT. */
  private isExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }
}
