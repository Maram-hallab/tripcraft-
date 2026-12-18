const db = require('../config/database');
const { resources } = require('./catalogController');
const { httpError } = require('../middleware/errorHandler');

/*
 * Voyages composés dans le planificateur.
 * Un voyage appartient à un utilisateur et regroupe : un vol (optionnel),
 * un hôtel (optionnel) et des activités placées sur un jour du séjour.
 *
 * Calcul du prix (le même que dans le frontend, TripService) :
 *   vol        = prix du vol × voyageurs
 *   hôtel      = prix par nuit × nuits × chambres (1 chambre pour 2 voyageurs)
 *   activités  = somme des prix × voyageurs
 * Le total est recalculé ici, côté serveur : on ne fait jamais confiance
 * à un prix envoyé par le navigateur.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function countNights(startDate, endDate) {
    const nights = Math.round((new Date(endDate) - new Date(startDate)) / MS_PER_DAY);
    return Math.max(nights, 0);
}

function computeTotal({ travelers, nights, flight, hotel, activities }) {
    const rooms = Math.ceil(travelers / 2);
    const flightCost = flight ? flight.price * travelers : 0;
    const hotelCost = hotel ? hotel.pricePerNight * nights * rooms : 0;
    const activitiesCost = activities.reduce((sum, a) => sum + a.price, 0) * travelers;
    return flightCost + hotelCost + activitiesCost;
}

async function findCatalogItem(name, id) {
    if (!id) return null;
    const config = resources[name];
    const [rows] = await db.query(`SELECT ${config.select} FROM ${config.table} WHERE id = ?`, [id]);
    return rows.length ? config.map(rows[0]) : null;
}

/** Charge un voyage complet (avec vol, hôtel et activités). */
async function loadTrip(row) {
    const config = resources.activities;
    const [activityRows] = await db.query(
        `SELECT ${config.select.replace(/\bid\b/, 'a.id')}, ta.day_number AS day
         FROM trip_activities ta
         JOIN activities a ON a.id = ta.activity_id
         WHERE ta.trip_id = ?
         ORDER BY ta.day_number, a.name`,
        [row.id]
    );

    return {
        id: row.id,
        name: row.name,
        destination: row.destination,
        startDate: row.startDate,
        endDate: row.endDate,
        travelers: row.travelers,
        budget: row.budget,
        nights: countNights(row.startDate, row.endDate),
        totalPrice: row.totalPrice,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        flight: await findCatalogItem('flights', row.flightId),
        hotel: await findCatalogItem('hotels', row.hotelId),
        activities: activityRows.map((a) => ({ ...config.map(a), day: a.day }))
    };
}

const TRIP_SELECT = `id, user_id AS userId, name, destination,
    DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate,
    DATE_FORMAT(end_date, '%Y-%m-%d') AS endDate,
    travelers, budget, flight_id AS flightId, hotel_id AS hotelId,
    total_price AS totalPrice, created_at AS createdAt, updated_at AS updatedAt`;

async function findOwnedTrip(tripId, userId) {
    const [rows] = await db.query(`SELECT ${TRIP_SELECT} FROM trips WHERE id = ?`, [tripId]);
    if (!rows.length) throw httpError(404, 'Voyage introuvable.');
    if (rows[0].userId !== userId) throw httpError(403, "Ce voyage ne vous appartient pas.");
    return rows[0];
}

/** Vérifie les données envoyées et calcule le prix total. */
async function validateTrip(body) {
    const { name, destination, startDate, endDate } = body;
    const travelers = Number(body.travelers) || 1;
    const budget = Number(body.budget) || 0;

    if (!name?.trim() || !destination?.trim() || !startDate || !endDate) {
        throw httpError(400, 'Nom, destination et dates du voyage sont obligatoires.');
    }
    if (endDate < startDate) {
        throw httpError(400, 'La date de fin doit être après la date de début.');
    }
    if (travelers < 1 || travelers > 9) {
        throw httpError(400, 'Le nombre de voyageurs doit être entre 1 et 9.');
    }

    const nights = countNights(startDate, endDate);
    const flight = await findCatalogItem('flights', body.flightId);
    const hotel = await findCatalogItem('hotels', body.hotelId);

    const requested = Array.isArray(body.activities) ? body.activities : [];
    const activities = [];
    for (const item of requested) {
        const activity = await findCatalogItem('activities', item.id);
        if (activity) {
            const day = Math.min(Math.max(Number(item.day) || 1, 1), nights + 1);
            activities.push({ ...activity, day });
        }
    }

    return {
        name: name.trim(),
        destination: destination.trim(),
        startDate,
        endDate,
        travelers,
        budget,
        flight,
        hotel,
        activities,
        totalPrice: computeTotal({ travelers, nights, flight, hotel, activities })
    };
}

/** Enregistre les activités d'un voyage (on remplace toute la liste). */
async function saveActivities(conn, tripId, activities) {
    await conn.query('DELETE FROM trip_activities WHERE trip_id = ?', [tripId]);
    for (const activity of activities) {
        await conn.query(
            'INSERT INTO trip_activities (trip_id, activity_id, day_number) VALUES (?, ?, ?)',
            [tripId, activity.id, activity.day]
        );
    }
}

// GET /api/trips → voyages de l'utilisateur connecté
exports.getMyTrips = async (req, res) => {
    const [rows] = await db.query(
        `SELECT ${TRIP_SELECT} FROM trips WHERE user_id = ? ORDER BY start_date ASC`,
        [req.user.id]
    );
    res.json(await Promise.all(rows.map(loadTrip)));
};

// GET /api/trips/:id
exports.getTrip = async (req, res) => {
    const row = await findOwnedTrip(req.params.id, req.user.id);
    res.json(await loadTrip(row));
};

// POST /api/trips → création
exports.createTrip = async (req, res) => {
    const trip = await validateTrip(req.body);
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();
        const [result] = await conn.query(
            `INSERT INTO trips (user_id, name, destination, start_date, end_date, travelers,
                                budget, flight_id, hotel_id, total_price)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.user.id, trip.name, trip.destination, trip.startDate, trip.endDate, trip.travelers,
             trip.budget, trip.flight?.id ?? null, trip.hotel?.id ?? null, trip.totalPrice]
        );
        await saveActivities(conn, result.insertId, trip.activities);
        await conn.commit();

        const row = await findOwnedTrip(result.insertId, req.user.id);
        res.status(201).json(await loadTrip(row));
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

// PUT /api/trips/:id → mise à jour
exports.updateTrip = async (req, res) => {
    await findOwnedTrip(req.params.id, req.user.id);
    const trip = await validateTrip(req.body);
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();
        await conn.query(
            `UPDATE trips SET name = ?, destination = ?, start_date = ?, end_date = ?, travelers = ?,
                    budget = ?, flight_id = ?, hotel_id = ?, total_price = ?
             WHERE id = ?`,
            [trip.name, trip.destination, trip.startDate, trip.endDate, trip.travelers, trip.budget,
             trip.flight?.id ?? null, trip.hotel?.id ?? null, trip.totalPrice, req.params.id]
        );
        await saveActivities(conn, req.params.id, trip.activities);
        await conn.commit();

        const row = await findOwnedTrip(req.params.id, req.user.id);
        res.json(await loadTrip(row));
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

// DELETE /api/trips/:id
exports.deleteTrip = async (req, res) => {
    await findOwnedTrip(req.params.id, req.user.id);
    await db.query('DELETE FROM trips WHERE id = ?', [req.params.id]);
    res.status(204).end();
};

exports.computeTotal = computeTotal;
