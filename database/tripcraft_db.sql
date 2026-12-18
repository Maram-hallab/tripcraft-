-- =============================================================
--  TRIPCRAFT — Base de données MySQL (Objectif 4)
--  Ce script crée toutes les tables et insère des données de
--  démonstration (catalogue fictif de vols, hôtels, activités
--  et packs). Il peut être relancé sans risque : les tables du
--  catalogue sont vidées puis re-remplies, la table `users`
--  existante est conservée.
-- =============================================================

CREATE DATABASE IF NOT EXISTS tripcraft_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tripcraft_db;

-- -------------------------------------------------------------
-- Utilisateurs (déjà créée à l'objectif 3, on garde les comptes)
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- On supprime d'abord les tables qui dépendent du catalogue
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS trip_activities;
DROP TABLE IF EXISTS trips;
DROP TABLE IF EXISTS packs;
DROP TABLE IF EXISTS activities;
DROP TABLE IF EXISTS hotels;
DROP TABLE IF EXISTS flights;
DROP TABLE IF EXISTS messages;
SET FOREIGN_KEY_CHECKS = 1;

-- -------------------------------------------------------------
-- Catalogue
-- -------------------------------------------------------------
CREATE TABLE flights (
  id INT AUTO_INCREMENT PRIMARY KEY,
  airline VARCHAR(80) NOT NULL,
  from_city VARCHAR(80) NOT NULL,
  from_code CHAR(3) NOT NULL,
  to_city VARCHAR(80) NOT NULL,
  to_code CHAR(3) NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  duration VARCHAR(20) NOT NULL,
  stops TINYINT NOT NULL DEFAULT 0,
  price INT NOT NULL COMMENT 'Prix aller-retour par passager, en DT'
);

CREATE TABLE hotels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  city VARCHAR(80) NOT NULL,
  country VARCHAR(80) NOT NULL,
  stars TINYINT NOT NULL,
  price_per_night INT NOT NULL COMMENT 'Prix par chambre et par nuit, en DT',
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.5,
  description TEXT,
  amenities VARCHAR(255) COMMENT 'Liste séparée par des virgules',
  badge VARCHAR(40) NULL,
  image_url VARCHAR(255)
);

CREATE TABLE activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  city VARCHAR(80) NOT NULL,
  country VARCHAR(80) NOT NULL,
  category VARCHAR(40) NOT NULL,
  duration VARCHAR(30) NOT NULL,
  price INT NOT NULL COMMENT 'Prix par personne, en DT',
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.5,
  description TEXT,
  image_url VARCHAR(255)
);

CREATE TABLE packs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  destination VARCHAR(120) NOT NULL,
  duration_days TINYINT NOT NULL,
  nights TINYINT NOT NULL,
  price INT NOT NULL COMMENT 'Prix par personne, en DT',
  category VARCHAR(40) NOT NULL,
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.5,
  description TEXT,
  includes TEXT COMMENT 'Éléments inclus, séparés par |',
  image_url VARCHAR(255),
  badge VARCHAR(40) NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0
);

-- -------------------------------------------------------------
-- Voyages composés par les utilisateurs (planificateur)
-- -------------------------------------------------------------
CREATE TABLE trips (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  destination VARCHAR(120) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  travelers TINYINT NOT NULL DEFAULT 1,
  budget INT NOT NULL DEFAULT 0,
  flight_id INT NULL,
  hotel_id INT NULL,
  total_price INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (flight_id) REFERENCES flights(id) ON DELETE SET NULL,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE SET NULL
);

CREATE TABLE trip_activities (
  trip_id INT NOT NULL,
  activity_id INT NOT NULL,
  day_number TINYINT NOT NULL DEFAULT 1,
  PRIMARY KEY (trip_id, activity_id),
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
);

-- -------------------------------------------------------------
-- Réservations (d'un voyage composé OU d'un pack)
-- -------------------------------------------------------------
CREATE TABLE reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  trip_id INT NULL,
  pack_id INT NULL,
  travelers TINYINT NOT NULL DEFAULT 1,
  total_price INT NOT NULL,
  status ENUM('en_attente', 'confirmee', 'annulee') NOT NULL DEFAULT 'en_attente',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL,
  FOREIGN KEY (pack_id) REFERENCES packs(id) ON DELETE SET NULL
);

-- -------------------------------------------------------------
-- Messages du formulaire de contact
-- -------------------------------------------------------------
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================
--  Données de démonstration
-- =============================================================

INSERT INTO flights (airline, from_city, from_code, to_city, to_code, departure_time, arrival_time, duration, stops, price) VALUES
('Tunisair',         'Tunis', 'TUN', 'Paris',    'CDG', '08:30', '11:00', '2h 30min', 0, 620),
('Nouvelair',        'Tunis', 'TUN', 'Paris',    'CDG', '10:15', '13:00', '2h 45min', 0, 580),
('Turkish Airlines', 'Tunis', 'TUN', 'Paris',    'CDG', '14:20', '19:30', '5h 10min', 1, 450),
('Tunisair',         'Tunis', 'TUN', 'Istanbul', 'IST', '07:45', '12:15', '2h 30min', 0, 600),
('Turkish Airlines', 'Tunis', 'TUN', 'Istanbul', 'IST', '13:10', '17:45', '2h 35min', 0, 690),
('Pegasus',          'Tunis', 'TUN', 'Istanbul', 'SAW', '22:05', '04:50', '4h 45min', 1, 480),
('Tunisair Express', 'Tunis', 'TUN', 'Djerba',   'DJE', '07:00', '08:05', '1h 05min', 0, 210),
('Nouvelair',        'Tunis', 'TUN', 'Djerba',   'DJE', '18:30', '19:35', '1h 05min', 0, 190),
('Tunisair Express', 'Tunis', 'TUN', 'Tozeur',   'TOE', '09:40', '10:50', '1h 10min', 0, 230),
('Tunisair',         'Tunis', 'TUN', 'Rome',     'FCO', '11:20', '12:45', '1h 25min', 0, 540),
('ITA Airways',      'Tunis', 'TUN', 'Rome',     'FCO', '16:00', '17:30', '1h 30min', 0, 610),
('Royal Air Maroc',  'Tunis', 'TUN', 'Marrakech','RAK', '06:50', '11:40', '4h 50min', 1, 720);

INSERT INTO hotels (name, city, country, stars, price_per_night, rating, description, amenities, badge, image_url) VALUES
('Radisson Blu Palace Resort', 'Djerba',   'Tunisie', 5, 280, 4.8, 'Un séjour exceptionnel au bord de la mer, avec piscine, spa et restaurants.', 'Piscine,Wi-Fi,Restaurant,Spa', 'POPULAIRE', 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=70'),
('Dar Djerba Narjess',         'Djerba',   'Tunisie', 3,  95, 4.2, 'Un hôtel familial à deux pas de la plage, idéal pour les petits budgets.', 'Piscine,Wi-Fi,Parking', 'BON PRIX', 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=70'),
('Seven Hills Hotel',          'Istanbul', 'Turquie', 4, 350, 4.7, 'Un hôtel élégant avec une vue magnifique sur Sainte-Sophie et la Mosquée bleue.', 'Wi-Fi,Restaurant,Parking', 'RECOMMANDÉ', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=70'),
('Sultanahmet Boutique',       'Istanbul', 'Turquie', 3, 150, 4.4, 'Une adresse charmante au cœur de la vieille ville, tout se fait à pied.', 'Wi-Fi,Restaurant', NULL, 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&q=70'),
('La Badira',                  'Hammamet', 'Tunisie', 5, 420, 4.9, 'Un hôtel raffiné pour profiter du soleil, du confort et de la détente.', 'Piscine,Wi-Fi,Vue mer,Spa', 'LUXE', 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&q=70'),
('Anantara Tozeur',            'Tozeur',   'Tunisie', 5, 390, 4.8, 'Un resort au milieu du désert, entre dunes et palmeraie.', 'Piscine,Wi-Fi,Restaurant,Spa', NULL, 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&q=70'),
('Hôtel Le Marais',            'Paris',    'France',  3, 260, 4.3, 'Un hôtel simple et bien situé pour découvrir Paris à pied.', 'Wi-Fi,Restaurant', NULL, 'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=800&q=70'),
('Roma Centro Suites',         'Rome',     'Italie',  4, 310, 4.6, 'Des suites modernes à quelques minutes du Colisée.', 'Wi-Fi,Parking', 'NOUVEAU', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=70');

INSERT INTO activities (name, city, country, category, duration, price, rating, description, image_url) VALUES
('Excursion en quad dans le désert', 'Tozeur',      'Tunisie', 'Aventure',            '3 heures', 120, 4.9, 'Explorez les paysages du désert tunisien lors d''une aventure inoubliable.', 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=70'),
('Visite de Sidi Bou Saïd',          'Tunis',       'Tunisie', 'Culture',             '2 heures',  45, 4.8, 'Découvrez les ruelles bleues et blanches de ce magnifique village.', 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=800&q=70'),
('Croisière en bateau pirate',       'Djerba',      'Tunisie', 'Activités nautiques', '4 heures', 150, 4.9, 'Une journée en mer jusqu''à l''île aux flamants roses.', 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&q=70'),
('Randonnée en forêt',               'Aïn Draham',  'Tunisie', 'Nature',              '5 heures',  80, 4.7, 'Partez à la découverte des forêts et des paysages montagneux du nord-ouest.', 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&q=70'),
('Balade à dos de chameau',          'Douz',        'Tunisie', 'Aventure',            '2 heures',  90, 4.8, 'Vivez une expérience traditionnelle au cœur du Sahara.', 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=800&q=70'),
('Amphithéâtre d''El Jem',           'El Jem',      'Tunisie', 'Culture',             '2 heures',  35, 4.6, 'Visitez l''un des amphithéâtres romains les mieux conservés au monde.', 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=800&q=70'),
('Croisière sur le Bosphore',        'Istanbul',    'Turquie', 'Activités nautiques', '2 heures', 180, 4.8, 'Naviguez entre l''Europe et l''Asie au coucher du soleil.', 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=800&q=70'),
('Visite guidée de Sainte-Sophie',   'Istanbul',    'Turquie', 'Culture',             '3 heures', 120, 4.9, 'Un guide francophone vous raconte l''histoire de la vieille ville.', 'https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?w=800&q=70'),
('Croisière sur la Seine',           'Paris',       'France',  'Activités nautiques', '1 heure',   75, 4.5, 'Les monuments de Paris vus depuis l''eau.', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=70'),
('Plongée à Tabarka',                'Tabarka',     'Tunisie', 'Activités nautiques', '3 heures', 160, 4.7, 'Découvrez les fonds marins et le corail rouge avec un moniteur.', 'https://images.unsplash.com/photo-1544551763-77ef2d0cfc6c?w=800&q=70');

INSERT INTO packs (name, destination, duration_days, nights, price, category, rating, description, includes, image_url, badge, is_featured) VALUES
('Week-end à Djerba',     'Djerba, Tunisie',     3, 2,  690, 'Plage',    4.9, 'Profitez des plages, du soleil et de la douceur de vivre de l''île de Djerba.', 'Vol aller-retour depuis Tunis|2 nuits en hôtel 4★ avec petit-déjeuner|Croisière vers l''île aux flamants|Transferts aéroport', 'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=900&q=70', '-20 %', 1),
('4 jours à Istanbul',    'Istanbul, Turquie',   4, 3, 1350, 'Culture',  4.8, 'Monuments, bazars et croisière sur le Bosphore : l''essentiel d''Istanbul.', 'Vol aller-retour depuis Tunis|3 nuits en hôtel 4★|Croisière sur le Bosphore|Visite guidée de Sainte-Sophie', 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=900&q=70', 'POPULAIRE', 1),
('Aventure au Sahara',    'Tozeur, Tunisie',     3, 2,  520, 'Aventure', 4.9, 'Entre dunes, oasis et nuits étoilées, une expérience inoubliable.', 'Vol Tunis-Tozeur|2 nuits dont 1 sous tente|Excursion en quad|Balade à dos de chameau', 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=900&q=70', 'À DÉCOUVRIR', 1),
('Séjour à Paris',        'Paris, France',       5, 4, 1800, 'Culture',  4.7, 'Explorez les quartiers emblématiques, les musées et les monuments de Paris.', 'Vol aller-retour depuis Tunis|4 nuits en hôtel 3★|Croisière sur la Seine|Pass musées 2 jours', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=900&q=70', NULL, 0),
('Vacances à Hammamet',   'Hammamet, Tunisie',   4, 3,  750, 'Plage',    4.8, 'Détente entre mer, plage et médina, dans un hôtel tout confort.', '3 nuits en hôtel 5★ en demi-pension|Accès spa|Visite de la médina', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&q=70', NULL, 0),
('Nature à Aïn Draham',   'Aïn Draham, Tunisie', 2, 1,  390, 'Nature',   4.6, 'Forêts, montagnes et air pur dans le nord-ouest tunisien.', '1 nuit en gîte de montagne|Randonnée guidée|Déjeuner du terroir', 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=900&q=70', NULL, 0);

-- =============================================================
--  Compte administrateur
--  Le mot de passe doit être haché avec bcrypt : créez d'abord un
--  compte normal depuis la page "Créer un compte" du site, puis
--  donnez-lui le rôle admin avec la requête ci-dessous.
-- =============================================================
-- UPDATE users SET role = 'admin' WHERE email = 'votre.email@exemple.com';
