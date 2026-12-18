
const express = require('express');
const router = express.Router();

const {
    getUsers,
    getMe,
    registerUser,
    loginUser
} = require('../controllers/usersController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Liste de tous les utilisateurs (administrateurs uniquement)
router.get('/', requireAuth, requireAdmin, getUsers);

// Profil de l'utilisateur connecté
router.get('/me', requireAuth, getMe);

// Inscription
router.post('/register', registerUser);

// Connexion
router.post('/login', loginUser);

module.exports = router;
