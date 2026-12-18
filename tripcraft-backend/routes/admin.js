const express = require('express');
const router = express.Router();
const { requireAuth, requireAdmin } = require('../middleware/auth');
const admin = require('../controllers/adminController');

// Formulaire de contact : public
router.post('/messages', admin.createMessage);

// Le reste est réservé aux administrateurs
router.get('/messages', requireAuth, requireAdmin, admin.getMessages);
router.get('/admin/stats', requireAuth, requireAdmin, admin.getStats);

module.exports = router;
