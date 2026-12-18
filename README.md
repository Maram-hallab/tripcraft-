# TRIPCRAFT — Site de planification et de réservation de voyages

Projet Web SUP'COM 2025/2026 — Groupe 3 : Souha Attigue, Maram Hallab
Encadrante : Dr. Maroua Nouioua

Tripcraft permet de **composer son voyage** (vol, hôtel, activités placées jour par jour, budget suivi en temps réel)
ou de **réserver un pack tout prêt**. Le paiement est simulé.

**Vidéo de démonstration** : (https://drive.google.com/drive/folders/1dIOed6mh9OXh57rKk-rPPHfzauzW4edo?usp=drive_link)

## Sommaire
1. Technologies
2. Structure du projet
3. Installation et lancement
4. API REST
5. Fonctionnalités réalisées (objectif 4)
6. Expérience utilisateur et accessibilité
7. Performances et qualité du code
8. Tests et qualité
9. Répartition des rôles

---

## 1. Technologies

| Couche | Technologie |
|---|---|
| Frontend | Angular 22 (composants standalone, signals, lazy loading) |
| Backend | Node.js + Express 5 (API REST) |
| Base de données | MySQL (XAMPP ou MySQL Server) |
| Authentification | JWT + bcrypt |

## 2. Structure du projet

```
project web/
├── database/tripcraft_db.sql     → création des tables + données de démonstration
├── tripcraft-backend/
│   ├── server.js                 → point d'entrée de l'API
│   ├── init-db.js                → crée la base à partir du fichier SQL
│   ├── config/database.js        → connexion MySQL
│   ├── middleware/               → auth (JWT, admin), gestion des erreurs
│   ├── controllers/              → logique métier (catalogue, voyages, réservations, admin)
│   └── routes/                   → déclaration des routes REST
└── tripcraft-frontend/src/
    ├── styles.css                → charte graphique (variables, boutons, formulaires…)
    └── app/
        ├── pages/                → une page = un dossier (accueil, vols, planificateur…)
        ├── components/           → composants réutilisables (navbar, cartes, squelettes…)
        ├── services/             → appels API et état partagé (Auth, Catalog, Trip…)
        ├── models/               → interfaces TypeScript des données
        ├── guards/               → protection des pages (connexion, admin)
        ├── interceptors/         → ajout automatique du token JWT
        ├── pipes/                → formatage des prix (DT) et des dates
        └── config/               → adresse de l'API
```

## 3. Installation et lancement

### Prérequis
Node.js, npm, MySQL (XAMPP ou MySQL Server). Les dossiers `node_modules` ne sont pas inclus : il faut lancer `npm install` dans les deux dossiers.

### 1) Démarrer MySQL
Avec XAMPP : cliquer sur **Start** à côté de MySQL (et d'Apache pour utiliser phpMyAdmin).

### 2) Backend
```bash
cd tripcraft-backend
copy .env.example .env      # (Linux/Mac : cp .env.example .env)
npm install
node init-db.js             # crée la base tripcraft_db, les tables et les données de démo
node server.js
```
Dans le fichier `.env` : renseigner `DB_PASSWORD` (vide avec XAMPP), `JWT_SECRET`, et vérifier que
`CORS_ORIGIN` contient l'adresse du frontend (ex. `http://localhost:4201`).
L'API est disponible sur http://localhost:3000.

> Alternative à `init-db.js` : exécuter le script `database/tripcraft_db.sql` avec MySQL Workbench ou phpMyAdmin (onglet Importer).

### 3) Frontend (dans un second terminal)
```bash
cd tripcraft-frontend
npm install
npx ng serve --port 4201
```
Site disponible sur http://localhost:4201

### 4) Compte administrateur
Il n'y a pas de compte admin prédéfini. Créer un compte depuis le site, puis exécuter dans la base :
```sql
UPDATE users SET role = 'admin' WHERE email = 'votre.email@exemple.com';
```
Se déconnecter puis se reconnecter (le rôle est enregistré dans le token de connexion).
Le tableau de bord est ensuite accessible sur `/admin`.

## 4. API REST

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/users/register` | public | Inscription |
| POST | `/api/users/login` | public | Connexion (renvoie un token JWT) |
| GET | `/api/users/me` | connecté | Profil de l'utilisateur |
| GET | `/api/users` | admin | Liste des utilisateurs |
| GET | `/api/flights` · `/hotels` · `/activities` · `/packs` | public | Catalogue (filtres en paramètres, ex. `?city=Djerba&sort=price_asc`) |
| GET | `/api/<ressource>/:id` | public | Détail d'un élément |
| POST / PUT / DELETE | `/api/<ressource>[/:id]` | admin | Créer / modifier / supprimer un élément du catalogue |
| GET / POST | `/api/trips` | connecté | Mes voyages / enregistrer un voyage |
| GET / PUT / DELETE | `/api/trips/:id` | connecté | Lire / modifier / supprimer un de mes voyages |
| GET / POST | `/api/reservations` | connecté | Mes réservations / réserver un voyage ou un pack |
| PATCH | `/api/reservations/:id/status` | connecté | Annuler (utilisateur) ou changer le statut (admin) |
| GET | `/api/reservations/all` | admin | Toutes les réservations |
| POST | `/api/messages` | public | Formulaire de contact |
| GET | `/api/messages` · `/api/admin/stats` | admin | Messages reçus, statistiques |

## 5. Fonctionnalités réalisées (objectif 4)

### Pages du sitemap

| Page | Route | Ce qu'elle fait |
|---|---|---|
| Accueil | `/` | Recherche (destination, dates, voyageurs, budget) qui démarre le voyage, packs du moment chargés depuis l'API |
| Vols | `/flights` | Recherche, filtres (compagnies, prix max, vols directs), tri, choix du vol |
| Hôtels | `/hotels` | Recherche par ville, filtres (étoiles, prix/nuit, équipements), tri, prix total du séjour |
| Activités | `/activities` | Filtre par catégorie, recherche texte, ajout au voyage |
| Packs | `/packs` | Catalogue des packs, filtre et tri |
| Détail d'un pack | `/packs/:id` | Description, éléments inclus, choix du nombre de voyageurs, réservation |
| Planificateur | `/planner` | Voyage sur mesure en 4 étapes + budget en temps réel, enregistrement, réservation |
| Mes voyages | `/my-trips` | Voyages enregistrés : modifier, réserver, supprimer |
| Mes réservations | `/reservations` | Suivi des statuts, filtre, annulation |
| Profil | `/profile` | Informations du compte et raccourcis |
| Contact | `/contact` | Formulaire validé (enregistré en base) + questions fréquentes |
| Administration | `/admin` | Statistiques, gestion des réservations, CRUD des packs, messages |
| Connexion / Inscription | `/login`, `/register` | Formulaires validés, messages d'erreur clairs, connexion automatique après l'inscription |
| Page 404 | toute autre adresse | Page « introuvable » avec liens de retour |

### Composants réutilisables (`src/app/components/`)

| Composant | Rôle |
|---|---|
| `Navbar` | Navigation responsive, menu utilisateur, compteur du voyage en cours |
| `Footer` | Pied de page |
| `PageHero` | Bandeau titre + image |
| `PackCard` | Carte d'un pack |
| `ActivityCard` | Carte d'une activité + bouton ajouter/retirer |
| `TripBar` | Résumé « Mon voyage » (total, reste du budget) |
| `LoadingSkeleton` | Squelettes animés pendant le chargement |
| `EmptyState` | Liste vide ou erreur, avec bouton « Réessayer » |
| `StatusBadge` | Pastille de statut d'une réservation |
| `ToastContainer` | Notifications (remplacent les `alert()`) |

Les boutons, formulaires, puces de filtre, cartes et alertes sont des classes CSS communes définies une seule fois dans `src/styles.css`.

### Routing
- Toutes les routes sont déclarées dans `app.routes.ts`, avec un **titre d'onglet** par page.
- **Guards** : `authGuard` (pages personnelles, redirige vers la connexion puis revient sur la page demandée) et `adminGuard`.
- Paramètre d'URL `:id` reçu directement dans un `input()` (`withComponentInputBinding`).
- Retour en haut de page à chaque navigation et liens vers les ancres.
- Les filtres de recherche (ville, destination) sont dans l'URL : une recherche peut être partagée.

### Gestion dynamique des données (backend réel)
- **Base de données** : tables `users`, `flights`, `hotels`, `activities`, `packs`, `trips`, `trip_activities`, `reservations`, `messages`, avec des données de démonstration.
- **API REST** : catalogue (lecture publique, écriture admin), voyages, réservations, contact, statistiques. Une « fabrique » génère les 5 opérations du catalogue pour les 4 ressources au lieu de répéter 4 contrôleurs identiques.
- **Affichage** : toutes les listes du site viennent de l'API (aucune donnée écrite en dur dans les pages).
- **Création** : inscription, voyage composé, réservation d'un voyage ou d'un pack, message de contact, pack (admin).
- **Mise à jour** : modification d'un voyage enregistré, annulation d'une réservation, changement de statut et modification d'un pack (admin).
- **Suppression** : voyage, pack (admin).
- **Sécurité** : token JWT ajouté automatiquement par un intercepteur, routes protégées côté serveur (`requireAuth`, `requireAdmin`), prix d'un voyage **recalculé par le serveur**, requêtes SQL paramétrées (pas d'injection SQL), CORS limité au frontend, liste des utilisateurs réservée aux admins, mots de passe chiffrés avec bcrypt.
- **État partagé** : `TripService` garde le voyage en cours dans des signals, sauvegardé dans le navigateur. On peut choisir un vol, un hôtel, puis tout retrouver dans le planificateur, même après un rechargement ou une connexion.

### Design et organisation du code
- Variables CSS uniques pour les couleurs, rayons et ombres (`:root` dans `styles.css`) : bleu marine `#0B2E4F`, turquoise `#0FB5AE`, orange `#FF7A1A`, jaune `#FFC83D`, crème `#FFF8EC`, police Poppins.
- Dossiers logiques : `pages/`, `components/`, `services/`, `models/`, `guards/`, `interceptors/`, `pipes/`, `config/`.
- Conventions Angular : un dossier par composant, composants standalone, `inject()`, `input()`, signals, nouveau control flow `@if` / `@for`.

## 6. Expérience utilisateur et accessibilité

- **Animations légères** : transition entre les pages (View Transitions API), apparition douce des cartes, survol des cartes et boutons, menus animés. Désactivées si l'utilisateur a activé « réduire les animations ».
- **États de chargement** : squelettes animés, spinner dans les boutons pendant un envoi, messages d'erreur avec bouton « Réessayer », message spécifique si le backend n'est pas lancé.
- **Navigation responsive** : menu burger sur tablette et mobile (fermeture avec Échap), grilles et cartes qui s'adaptent à l'écran (points de rupture à 600, 900 et 1100 px).
- **Accessibilité** :
  - langue de la page en français, lien « Aller au contenu principal », contour visible au clavier ;
  - chaque champ a son `<label>`, les erreurs sont reliées aux champs (`aria-describedby`, `aria-invalid`) ;
  - attributs ARIA : `aria-expanded`, `aria-pressed`, `aria-live`, `role="progressbar"` (budget), `role="tab"` (admin) ;
  - **contrastes corrigés** : le texte blanc sur l'orange `#FF7A1A` avait un contraste de 2,6:1 (minimum WCAG : 4,5:1). Les boutons d'action utilisent un orange plus foncé `#C4540A` (4,55:1) ; le turquoise des textes est assombri (`#0B7D78`, 5:1) ; le gris des textes secondaires passe à `#5E6B78` (5,4:1) ;
  - les `alert()` du navigateur sont remplacés par des notifications lues par les lecteurs d'écran.
- **Inspiration** : cartes, puces de filtre, onglets et notifications inspirés de Material Design et Tailwind UI.

## 7. Performances et qualité du code

- **Lazy loading / code splitting** : chaque page est chargée seulement quand on l'ouvre (`loadComponent`) ; le bundle initial pèse environ 77 kB.
- **Images** : chargement différé (`loading="lazy"`, `decoding="async"`), dimensions indiquées, images demandées à la bonne taille et compressées (`?w=800&q=70`).
- **Police** : connexion anticipée (`preconnect`) et `display=swap`.
- **CSS** : styles répétés regroupés dans `styles.css`.
- **Nettoyage** : suppression des données en dur, des `console.log`, des imports inutiles ; correction de bugs.
- **Commentaires** : chaque service, composant et contrôleur explique son rôle.
- **Prettier** : le projet a un `.prettierrc`.

## 8. Tests et qualité

```bash
cd tripcraft-frontend
npx ng test                  # tests unitaires (dont le calcul du budget, services/trip.service.spec.ts)
npx ng build                 # build de production (vérifie aussi les budgets de taille)
npx prettier --write "src/**/*.{ts,html,css}"   # formatage du code
```

## 9. Répartition des rôles

| Membre | Contributions |
|---|---|
| Souha Attigue | [À COMPLÉTER] |
| Maram Hallab | [À COMPLÉTER] |