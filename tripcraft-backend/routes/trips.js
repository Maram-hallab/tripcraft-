const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const trips = require('../controllers/tripsController');

// Toutes les routes des voyages demandent d'être connecté
router.use(requireAuth);

router.get('/', trips.getMyTrips);
router.get('/:id', trips.getTrip);
router.post('/', trips.createTrip);
router.put('/:id', trips.updateTrip);
router.delete('/:id', trips.deleteTrip);

module.exports = router;
