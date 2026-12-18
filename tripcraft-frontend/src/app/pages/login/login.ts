import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  email = '';
  password = '';
  rememberMe = false;

  protected readonly showPassword = signal(false);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');

  /** Page demandée avant d'être redirigé vers la connexion. */
  private readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';

  onLogin(): void {
    this.errorMessage.set('');

    if (!this.email || !this.password) {
      this.errorMessage.set('Veuillez remplir tous les champs.');
      return;
    }

    this.loading.set(true);

    this.auth.login(this.email, this.password, this.rememberMe).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.toast.success(`Bienvenue ${response.user.full_name.split(' ')[0]} !`);
        this.router.navigateByUrl(this.returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(errorMessage(err, 'Email ou mot de passe incorrect.'));
      },
    });
  }

  togglePassword(): void {
    this.showPassword.update((show) => !show);
  }
}
