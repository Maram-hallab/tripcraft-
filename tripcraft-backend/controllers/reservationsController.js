const db = require('../config/database');
const { httpError } = require('../middleware/errorHandler');

/*
 * Réservations : un utilisateur réserve soit un voyage qu'il a composé
 * (tripId), soit un pack tout prêt (packId). Le paiement est simulé :
 * la réservation est créée avec le statut "en_attente", puis un
 * administrateur la confirme (ou l'utilisateur l'annule).
 */

const STATUSES = ['en_attente', 'confirmee', 'annulee'];

const RESERVATION_SELECT = `
    r.id, r.status, r.travelers, r.total_price AS totalPrice, r.created_at AS createdAt,
    r.trip_id AS tripId, t.name AS tripName,
    DATE_FORMAT(t.start_date, '%Y-%m-%d') AS startDate,
    r.pack_id AS packId, p.name AS packName,
    COALESCE(t.destination, p.destination) AS destination,
    u.full_name AS userName, u.email AS userEmail
    FROM reservations r
    JOIN users u ON u.id = r.user_id
    LEFT JOIN trips t ON t.id = r.trip_id
    LEFT JOIN packs p ON p.id = r.pack_id`;

async function findReservation(id) {
    const [rows] = await db.query(`SELECT ${RESERVATION_SELECT} WHERE r.id = ?`, [id]);
    return rows[0] || null;
}

// GET /api/reservations → mes réservations
exports.getMyReservations = async (req, res) => {
    const [rows] = await db.query(
        `SELECT ${RESERVATION_SELECT} WHERE r.user_id = ? ORDER BY r.created_at DESC`,
        [req.user.id]
    );
    res.json(rows);
};

// GET /api/reservations/all → toutes les réservations (admin)
exports.getAllReservations = async (req, res) => {
    const [rows] = await db.query(`SELECT ${RESERVATION_SELECT} ORDER BY r.created_at DESC`);
    res.json(rows);
};

// POST /api/reservations  body : { tripId } ou { packId, travelers }
exports.createReservation = async (req, res) => {
    const { tripId, packId } = req.body;
    let travelers = Number(req.body.travelers) || 1;
    let totalPrice;

    if (tripId) {
        const [trips] = await db.query(
            'SELECT user_id AS userId, travelers, total_price AS totalPrice FROM trips WHERE id = ?',
            [tripId]
        );
        if (!trips.length) throw httpError(404, 'Voyage introuvable.');
        if (trips[0].userId !== req.user.id) throw httpError(403, 'Ce voyage ne vous appartient pas.');
        if (trips[0].totalPrice <= 0) throw httpError(400, 'Ajoutez au moins un élément à votre voyage avant de réserver.');

        const [existing] = await db.query(
            "SELECT id FROM reservations WHERE trip_id = ? AND status <> 'annulee'",
            [tripId]
        );
        if (existing.length) throw httpError(409, 'Ce voyage est déjà réservé.');

        travelers = trips[0].travelers;
        totalPrice = trips[0].totalPrice;
    } else if (packId) {
        if (travelers < 1 || travelers > 9) throw httpError(400, 'Le nombre de voyageurs doit être entre 1 et 9.');
        const [packs] = await db.query('SELECT price FROM packs WHERE id = ?', [packId]);
        if (!packs.length) throw httpError(404, 'Pack introuvable.');
        totalPrice = packs[0].price * travelers;
    } else {
        throw httpError(400, 'Indiquez le voyage ou le pack à réserver.');
    }

    const [result] = await db.query(
        `INSERT INTO reservations (user_id, trip_id, pack_id, travelers, total_price)
         VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, tripId || null, tripId ? null : packId, travelers, totalPrice]
    );

    res.status(201).json(await findReservation(result.insertId));
};

// PATCH /api/reservations/:id/status  body : { status }
// - un utilisateur peut seulement annuler SA réservation
// - un administrateur peut mettre n'importe quel statut
exports.updateStatus = async (req, res) => {
    const { status } = req.body;
    if (!STATUSES.includes(status)) throw httpError(400, 'Statut invalide.');

    const [rows] = await db.query('SELECT user_id AS userId FROM reservations WHERE id = ?', [req.params.id]);
    if (!rows.length) throw httpError(404, 'Réservation introuvable.');

    const isAdmin = req.user.role === 'admin';
    if (!isAdmin) {
        if (rows[0].userId !== req.user.id) throw httpError(403, 'Cette réservation ne vous appartient pas.');
        if (status !== 'annulee') throw httpError(403, 'Vous pouvez uniquement annuler une réservation.');
    }

    await db.query('UPDATE reservations SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json(await findReservation(req.params.id));
};
