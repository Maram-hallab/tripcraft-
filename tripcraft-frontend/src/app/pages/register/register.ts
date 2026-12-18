import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, timeout } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  firstName = '';
  lastName = '';
  email = '';
  phone = '';
  password = '';
  confirmPassword = '';
  acceptTerms = false;

  protected readonly showPassword = signal(false);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');

  onRegister(): void {
    this.errorMessage.set('');

    const error = this.validate();
    if (error) {
      this.errorMessage.set(error);
      return;
    }

    this.loading.set(true);

    this.auth
      .register({
        full_name: `${this.firstName.trim()} ${this.lastName.trim()}`,
        email: this.email.trim(),
        password: this.password,
        phone: this.phone.trim() || undefined,
      })
      .pipe(
        timeout({ first: 15000 }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.toast.success('Compte créé ! Vous pouvez maintenant vous connecter.');
          this.router.navigate(['/login']);
        },
        error: (err) => {
          this.errorMessage.set(
            err?.name === 'TimeoutError'
              ? 'Le serveur met trop de temps à répondre. Réessayez dans un instant.'
              : errorMessage(err, "Une erreur est survenue pendant l'inscription."),
          );
        },
      });
  }

  /** Vérifications avant l'envoi (le backend vérifie aussi). */
  private validate(): string {
    if (!this.firstName.trim() || !this.lastName.trim() || !this.email || !this.password) {
      return 'Veuillez remplir tous les champs obligatoires.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email)) {
      return 'Veuillez saisir une adresse email valide.';
    }
    if (this.password.length < 8) {
      return 'Le mot de passe doit contenir au moins 8 caractères.';
    }
    if (this.password !== this.confirmPassword) {
      return 'Les deux mots de passe ne correspondent pas.';
    }
    if (!this.acceptTerms) {
      return "Veuillez accepter les conditions d'utilisation.";
    }
    return '';
  }
}
