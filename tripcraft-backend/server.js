const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/database');
const usersRoutes = require('./routes/users');
const catalogRouter = require('./routes/catalog');
const tripsRoutes = require('./routes/trips');
const reservationsRoutes = require('./routes/reservations');
const adminRoutes = require('./routes/admin');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Seul le frontend Angular a le droit d'appeler l'API
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:4200,http://localhost:4201')
    .split(',')
    .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => {
    res.send('Bienvenue sur TRIPCRAFT API !');
});

app.get('/api/db-test', async (req, res) => {
    const [rows] = await db.query('SELECT DATABASE() AS database_name');
    res.json({
        message: 'Connexion MySQL réussie !',
        database: rows[0].database_name
    });
});

// Utilisateurs (inscription, connexion, profil)
app.use('/api/users', usersRoutes);

// Catalogue : lecture publique, modification par les admins
app.use('/api/flights', catalogRouter('flights'));
app.use('/api/hotels', catalogRouter('hotels'));
app.use('/api/activities', catalogRouter('activities'));
app.use('/api/packs', catalogRouter('packs'));

// Voyages composés et réservations (utilisateur connecté)
app.use('/api/trips', tripsRoutes);
app.use('/api/reservations', reservationsRoutes);

// Contact + tableau de bord admin
app.use('/api', adminRoutes);

// Routes inconnues et erreurs
app.use(notFound);
app.use(errorHandler);

// Démarrage du serveur
const PORT = process.env.PORT || 3000;

app.listen(PORT, (error) => {
    if (error) {
        console.error(`Impossible de démarrer le serveur : ${error.message}`);
        process.exit(1);
    }
    console.log(`Serveur lancé sur http://localhost:${PORT}`);
});
