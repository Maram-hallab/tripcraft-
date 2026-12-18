/**
 * Route inconnue → 404 en JSON (au lieu de la page HTML par défaut d'Express).
 */
function notFound(req, res) {
    res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
}

/**
 * Gestionnaire d'erreurs global.
 * Express 5 transmet automatiquement ici les erreurs des fonctions async.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);

    const status = err.status || 500;
    res.status(status).json({
        message: status === 500 ? 'Erreur interne du serveur.' : err.message
    });
}

/**
 * Petite fonction pour créer une erreur avec un code HTTP.
 */
function httpError(status, message) {
    const err = new Error(message);
    err.status = status;
    return err;
}

module.exports = { notFound, errorHandler, httpError };
