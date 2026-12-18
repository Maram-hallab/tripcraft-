import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

import { PageHero } from '../../components/page-hero/page-hero';
import { AuthService } from '../../services/auth.service';
import { ReservationService } from '../../services/reservation.service';
import { ToastService } from '../../services/toast.service';
import { errorMessage } from '../../interceptors/auth.interceptor';

/** Page Contact : formulaire enregistré en base (table messages) + questions fréquentes. */
@Component({
  selector: 'app-contact',
  imports: [FormsModule, PageHero],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  private readonly auth = inject(AuthService);
  private readonly reservationService = inject(ReservationService);
  private readonly toast = inject(ToastService);

  // pré-rempli si l'utilisateur est connecté
  form = {
    name: this.auth.user()?.full_name ?? '',
    email: this.auth.user()?.email ?? '',
    subject: '',
    message: '',
  };

  protected readonly subjects = [
    'Question sur une réservation',
    'Demande de voyage sur mesure',
    'Problème de connexion / mot de passe',
    'Autre',
  ];

  protected readonly sending = signal(false);
  protected readonly sent = signal(false);

  protected readonly faq = [
    {
      question: 'Le paiement est-il réel ?',
      answer:
        "Non, Tripcraft est un projet étudiant : le paiement est simulé. Une réservation est créée « en attente », puis confirmée par un administrateur.",
    },
    {
      question: 'Puis-je modifier un voyage après l’avoir enregistré ?',
      answer:
        'Oui : dans « Mes voyages », cliquez sur « Modifier ». Le voyage s’ouvre dans le planificateur et vous pouvez enregistrer vos changements.',
    },
    {
      question: 'Comment est calculé le prix d’un voyage sur mesure ?',
      answer:
        "Vol × nombre de voyageurs + hôtel (prix par nuit × nuits × chambres, 1 chambre pour 2) + activités × nombre de voyageurs.",
    },
  ];

  send(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.toast.error('Veuillez corriger les champs en rouge.');
      return;
    }

    this.sending.set(true);
    this.reservationService.sendMessage(this.form).subscribe({
      next: (response) => {
        this.sending.set(false);
        this.sent.set(true);
        this.toast.success(response.message);
        this.form = { ...this.form, subject: '', message: '' };
        form.resetForm(this.form);
      },
      error: (err) => {
        this.sending.set(false);
        this.toast.error(errorMessage(err, "Le message n'a pas pu être envoyé."));
      },
    });
  }
}
