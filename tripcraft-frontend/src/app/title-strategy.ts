import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Titre de l'onglet du navigateur : "Vols | Tripcraft".
 * Chaque route définit son titre dans app.routes.ts.
 */
@Injectable({ providedIn: 'root' })
export class TripcraftTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const pageTitle = this.buildTitle(snapshot);
    this.title.setTitle(pageTitle ? `${pageTitle} | Tripcraft` : 'Tripcraft — Composez votre voyage');
  }
}
