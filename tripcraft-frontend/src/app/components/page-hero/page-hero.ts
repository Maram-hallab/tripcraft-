import { Component, computed, input } from '@angular/core';

/**
 * Bandeau en haut des pages (image de fond + titre).
 * Utilisé par toutes les pages pour garder le même style.
 *
 * Exemple :
 *   <app-page-hero tag="NOS OFFRES" heading="Votre prochain voyage" highlight="commence ici"
 *                  text="..." image="https://..." />
 * Des boutons peuvent être ajoutés entre les balises (ng-content).
 */
@Component({
  selector: 'app-page-hero',
  template: `
    <section class="hero" [class.large]="size() === 'large'" [style.background-image]="background()">
      <div class="hero-content fade-in">
        @if (tag()) {
          <span class="hero-tag">{{ tag() }}</span>
        }
        <h1>
          {{ heading() }}
          @if (highlight()) {
            <br />
            <span>{{ highlight() }}</span>
          }
        </h1>
        @if (text()) {
          <p>{{ text() }}</p>
        }
        <ng-content />
      </div>
    </section>
  `,
  styles: `
    .hero {
      min-height: 300px;
      display: flex;
      align-items: center;
      padding: 60px var(--page-padding);
      color: var(--color-white);
      background-color: var(--color-navy);
      background-position: center;
      background-size: cover;
    }

    .hero.large {
      min-height: 520px;
    }

    .hero-content {
      max-width: 620px;
    }

    .hero-tag {
      color: var(--color-yellow);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 2px;
    }

    h1 {
      margin: 14px 0;
      font-size: clamp(30px, 5vw, 48px);
      line-height: 1.15;
    }

    .large h1 {
      font-size: clamp(38px, 6vw, 64px);
    }

    h1 span {
      color: var(--color-yellow);
    }

    p {
      max-width: 520px;
      margin: 0 0 24px;
      font-size: 16px;
      line-height: 1.8;
    }

    @media (max-width: 600px) {
      .hero,
      .hero.large {
        min-height: 260px;
        padding-top: 44px;
        padding-bottom: 44px;
      }
    }
  `,
})
export class PageHero {
  readonly tag = input('');
  readonly heading = input.required<string>();
  readonly highlight = input('');
  readonly text = input('');
  readonly image = input('');
  readonly size = input<'medium' | 'large'>('medium');

  /** Dégradé sombre par-dessus l'image pour que le texte reste lisible (contraste). */
  protected readonly background = computed(
    () =>
      `linear-gradient(90deg, rgba(5, 35, 60, 0.9), rgba(5, 35, 60, 0.35)), url('${this.image()}')`,
  );
}
