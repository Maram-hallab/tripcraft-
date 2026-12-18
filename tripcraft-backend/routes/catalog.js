const express = require('express');
const { createCatalogController } = require('../controllers/catalogController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

/**
 * Crée le routeur d'une ressource du catalogue.
 * Lecture : publique. Création / modification / suppression : administrateurs.
 */
function catalogRouter(resourceName) {
    const router = express.Router();
    const controller = createCatalogController(resourceName);

    router.get('/', controller.list);
    router.get('/:id', controller.getById);

    router.post('/', requireAuth, requireAdmin, controller.create);
    router.put('/:id', requireAuth, requireAdmin, controller.update);
    router.delete('/:id', requireAuth, requireAdmin, controller.remove);

    return router;
}

module.exports = catalogRouter;
