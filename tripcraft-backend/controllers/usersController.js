
const db = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Afficher tous les utilisateurs
exports.getUsers = async (req, res) => {
    try {
        const [users] = await db.query(
            'SELECT id, full_name, email, phone, role, created_at FROM users'
        );

        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Profil de l'utilisateur connecté (id lu dans le token JWT)
exports.getMe = async (req, res) => {
    const [users] = await db.query(
        'SELECT id, full_name, email, phone, role, created_at FROM users WHERE id = ?',
        [req.user.id]
    );

    if (users.length === 0) {
        return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    res.json(users[0]);
};

// Inscription d'un utilisateur
exports.registerUser = async (req, res) => {
    try {
        const { full_name, email, password, phone } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: 'Nom, email et mot de passe obligatoires'
            });
        }

        const [existingUser] = await db.query(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: 'Cet email existe déjà'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            `INSERT INTO users (full_name, email, password, phone)
             VALUES (?, ?, ?, ?)`,
            [full_name, email, hashedPassword, phone || null]
        );

        res.status(201).json({
            message: 'Inscription réussie !',
            userId: result.insertId
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Connexion d'un utilisateur
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Vérifier les champs
        if (!email || !password) {
            return res.status(400).json({
                message: 'Email et mot de passe obligatoires.'
            });
        }

        // Rechercher l'utilisateur dans MySQL
        const [users] = await db.query(
            'SELECT id, full_name, email, password, role FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Email ou mot de passe incorrect.'
            });
        }

        const user = users[0];

        // Comparer le mot de passe avec le hash enregistré
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Email ou mot de passe incorrect.'
            });
        }

        // Générer un token JWT
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        // Réponse après connexion réussie
        res.status(200).json({
            message: 'Connexion réussie !',
            token: token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        res.status(500).json({
            message: 'Erreur serveur lors de la connexion.'
        });
    }
};

