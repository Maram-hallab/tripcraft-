const jwt = require('jsonwebtoken');

/**
 * Vérifie le token JWT envoyé dans l'en-tête "Authorization: Bearer <token>".
 * Si le token est valide, les infos de l'utilisateur sont placées dans req.user.
 */
function requireAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ message: 'Vous devez être connecté.' });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        return res.status(401).json({ message: 'Session expirée, veuillez vous reconnecter.' });
    }
}

/**
 * À utiliser après requireAuth : réserve la route aux administrateurs.
 */
function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Accès réservé aux administrateurs.' });
    }
    next();
}

module.exports = { requireAuth, requireAdmin };
