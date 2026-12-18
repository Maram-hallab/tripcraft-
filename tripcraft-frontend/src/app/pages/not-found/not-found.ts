import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Page 404 : adresse inconnue. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="section not-found fade-in">
      <p class="code" aria-hidden="true">4<span>✈</span>4</p>
      <h1>Oups, cette page s'est envolée</h1>
      <p>L'adresse demandée n'existe pas ou a été déplacée.</p>
      <div class="actions">
        <a routerLink="/" class="btn btn-primary">Retour à l'accueil</a>
        <a routerLink="/packs" class="btn btn-outline">Voir les packs</a>
      </div>
    </section>
  `,
  styles: `
    .not-found {
      min-height: 60vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    .code {
      margin: 0;
      color: var(--color-navy);
      font-size: clamp(80px, 15vw, 140px);
      font-weight: 800;
      line-height: 1;
    }

    .code span {
      display: inline-block;
      color: var(--color-orange);
      animation: fly 3s ease-in-out infinite;
    }

    h1 {
      margin: 16px 0 8px;
    }

    p {
      color: var(--color-muted);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-top: 12px;
    }

    @keyframes fly {
      50% {
        transform: translateY(-12px) rotate(-8deg);
      }
    }
  `,
})
export class NotFound {}
