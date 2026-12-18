import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Pack } from '../../models/catalog.model';
import { DtPipe } from '../../pipes/format.pipes';

/** Carte d'un pack, utilisée sur l'accueil et sur la page Packs. */
@Component({
  selector: 'app-pack-card',
  imports: [RouterLink, DtPipe],
  template: `
    <article class="pack-card card card-hover">
      <div class="image">
        <img [src]="pack().imageUrl" [alt]="'Photo : ' + pack().destination"
             loading="lazy" decoding="async" width="600" height="400" />
        <span class="badge badge-light category">{{ pack().category }}</span>
        @if (pack().badge) {
          <span class="badge promo">{{ pack().badge }}</span>
        }
      </div>

      <div class="content">
        <p class="destination"><span aria-hidden="true">📍</span> {{ pack().destination }}</p>
        <h3>{{ pack().name }}</h3>
        <p class="description">{{ pack().description }}</p>

        <p class="meta">
          <span><span aria-hidden="true">◷</span> {{ pack().durationDays }} jours / {{ pack().nights }} nuits</span>
          <span><span aria-hidden="true">★</span> {{ pack().rating }}<span class="sr-only"> sur 5</span></span>
        </p>

        <div class="footer">
          <p class="price-tag">{{ pack().price | dt }} <small>/ personne</small></p>
          <a class="btn btn-dark btn-sm" [routerLink]="['/packs', pack().id]"
             [attr.aria-label]="'Voir le détail du pack ' + pack().name">
            Voir le pack
          </a>
        </div>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }

    .pack-card {
      height: 100%;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .image {
      position: relative;
      height: 210px;
      overflow: hidden;
    }

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s;
    }

    .pack-card:hover img {
      transform: scale(1.06);
    }

    .category {
      position: absolute;
      top: 14px;
      left: 14px;
    }

    .promo {
      position: absolute;
      top: 14px;
      right: 14px;
    }

    .content {
      flex: 1;
      display: flex;
      flex-direction: column;
      padding: 20px;
    }

    .destination {
      margin: 0;
      color: var(--color-teal-dark);
      font-size: 13px;
      font-weight: 600;
    }

    h3 {
      margin: 6px 0 8px;
      font-size: 19px;
    }

    .description {
      flex: 1;
      margin: 0 0 12px;
      color: var(--color-muted);
      font-size: 14px;
    }

    .meta {
      display: flex;
      justify-content: space-between;
      margin: 0 0 14px;
      font-size: 13px;
      font-weight: 500;
    }

    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-top: 14px;
      border-top: 1px solid var(--color-border);
    }

    .price-tag {
      margin: 0;
      font-size: 20px;
    }
  `,
})
export class PackCard {
  readonly pack = input.required<Pack>();
}
