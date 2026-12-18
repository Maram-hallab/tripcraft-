const express = require('express');
const router = express.Router();
const { requireAuth, requireAdmin } = require('../middleware/auth');
const reservations = require('../controllers/reservationsController');

router.use(requireAuth);

router.get('/', reservations.getMyReservations);
router.get('/all', requireAdmin, reservations.getAllReservations);
router.post('/', reservations.createReservation);
router.patch('/:id/status', reservations.updateStatus);

module.exports = router;
