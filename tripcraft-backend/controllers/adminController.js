const db = require('../config/database');
const { httpError } = require('../middleware/errorHandler');

// GET /api/admin/stats → chiffres du tableau de bord
exports.getStats = async (req, res) => {
    const [[counts]] = await db.query(`
        SELECT
            (SELECT COUNT(*) FROM users) AS users,
            (SELECT COUNT(*) FROM trips) AS trips,
            (SELECT COUNT(*) FROM reservations) AS reservations,
            (SELECT COUNT(*) FROM reservations WHERE status = 'en_attente') AS pendingReservations,
            (SELECT COALESCE(SUM(total_price), 0) FROM reservations WHERE status = 'confirmee') AS revenue,
            (SELECT COUNT(*) FROM packs) AS packs,
            (SELECT COUNT(*) FROM messages) AS messages
    `);

    // tous les COUNT/SUM reviennent comme des nombres
    const stats = Object.fromEntries(Object.entries(counts).map(([key, value]) => [key, Number(value)]));
    res.json(stats);
};

// POST /api/messages → formulaire de contact (public)
exports.createMessage = async (req, res) => {
    const { name, email, subject, message } = req.body;

    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
        throw httpError(400, 'Tous les champs sont obligatoires.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw httpError(400, 'Adresse email invalide.');
    }

    await db.query(
        'INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)',
        [name.trim(), email.trim(), subject.trim(), message.trim()]
    );
    res.status(201).json({ message: 'Message envoyé, merci ! Nous vous répondrons rapidement.' });
};

// GET /api/messages → liste des messages (admin)
exports.getMessages = async (req, res) => {
    const [rows] = await db.query(
        'SELECT id, name, email, subject, message, created_at AS createdAt FROM messages ORDER BY created_at DESC'
    );
    res.json(rows);
};
