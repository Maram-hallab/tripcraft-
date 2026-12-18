const db = require('../config/database');
const { httpError } = require('../middleware/errorHandler');

/*
 * Le catalogue (vols, hôtels, activités, packs) fonctionne toujours de la même
 * façon : lister avec des filtres, lire un élément, créer, modifier, supprimer.
 * Au lieu d'écrire 4 contrôleurs presque identiques, on décrit chaque ressource
 * dans un objet de configuration, et une "fabrique" génère les fonctions.
 */

const toList = (value) => (value ? String(value).split(/[,|]/).map((v) => v.trim()).filter(Boolean) : []);

const resources = {
    flights: {
        table: 'flights',
        label: 'Vol',
        select: `id, airline,
            from_city AS fromCity, from_code AS fromCode,
            to_city AS toCity, to_code AS toCode,
            TIME_FORMAT(departure_time, '%H:%i') AS departureTime,
            TIME_FORMAT(arrival_time, '%H:%i') AS arrivalTime,
            duration, stops, price`,
        // champ JSON envoyé par le frontend → colonne SQL
        fields: {
            airline: 'airline', fromCity: 'from_city', fromCode: 'from_code',
            toCity: 'to_city', toCode: 'to_code', departureTime: 'departure_time',
            arrivalTime: 'arrival_time', duration: 'duration', stops: 'stops', price: 'price'
        },
        required: ['airline', 'fromCity', 'toCity', 'price'],
        filters(query, where, params) {
            if (query.from) { where.push('from_city LIKE ?'); params.push(`%${query.from}%`); }
            if (query.to) { where.push('to_city LIKE ?'); params.push(`%${query.to}%`); }
            if (query.maxPrice) { where.push('price <= ?'); params.push(Number(query.maxPrice)); }
            if (query.direct === 'true') { where.push('stops = 0'); }
        },
        map: (row) => row
    },

    hotels: {
        table: 'hotels',
        label: 'Hôtel',
        select: `id, name, city, country, stars, price_per_night AS pricePerNight, rating,
            description, amenities, badge, image_url AS imageUrl`,
        fields: {
            name: 'name', city: 'city', country: 'country', stars: 'stars',
            pricePerNight: 'price_per_night', rating: 'rating', description: 'description',
            amenities: 'amenities', badge: 'badge', imageUrl: 'image_url'
        },
        required: ['name', 'city', 'pricePerNight'],
        filters(query, where, params) {
            if (query.city) { where.push('city LIKE ?'); params.push(`%${query.city}%`); }
            if (query.maxPrice) { where.push('price_per_night <= ?'); params.push(Number(query.maxPrice)); }
            if (query.minStars) { where.push('stars >= ?'); params.push(Number(query.minStars)); }
        },
        map: (row) => ({ ...row, rating: Number(row.rating), amenities: toList(row.amenities) })
    },

    activities: {
        table: 'activities',
        label: 'Activité',
        select: `id, name, city, country, category, duration, price, rating,
            description, image_url AS imageUrl`,
        fields: {
            name: 'name', city: 'city', country: 'country', category: 'category',
            duration: 'duration', price: 'price', rating: 'rating',
            description: 'description', imageUrl: 'image_url'
        },
        required: ['name', 'city', 'category', 'price'],
        filters(query, where, params) {
            if (query.city) { where.push('city LIKE ?'); params.push(`%${query.city}%`); }
            if (query.category) { where.push('category = ?'); params.push(query.category); }
        },
        map: (row) => ({ ...row, rating: Number(row.rating) })
    },

    packs: {
        table: 'packs',
        label: 'Pack',
        select: `id, name, destination, duration_days AS durationDays, nights, price, category,
            rating, description, includes, image_url AS imageUrl, badge, is_featured AS featured`,
        fields: {
            name: 'name', destination: 'destination', durationDays: 'duration_days',
            nights: 'nights', price: 'price', category: 'category', rating: 'rating',
            description: 'description', includes: 'includes', imageUrl: 'image_url',
            badge: 'badge', featured: 'is_featured'
        },
        required: ['name', 'destination', 'durationDays', 'price', 'category'],
        filters(query, where, params) {
            if (query.category) { where.push('category = ?'); params.push(query.category); }
            if (query.featured === 'true') { where.push('is_featured = 1'); }
            if (query.maxPrice) { where.push('price <= ?'); params.push(Number(query.maxPrice)); }
        },
        map: (row) => ({
            ...row,
            rating: Number(row.rating),
            featured: Boolean(row.featured),
            includes: row.includes ? row.includes.split('|') : []
        })
    }
};

/** Tri autorisé via ?sort=... (liste blanche pour éviter toute injection SQL). */
const SORTS = {
    price_asc: 'price ASC',
    price_desc: 'price DESC',
    rating: 'rating DESC'
};

/** Prépare les colonnes/valeurs à partir du corps de la requête. */
function readBody(config, body) {
    const columns = [];
    const values = [];

    for (const [key, column] of Object.entries(config.fields)) {
        if (body[key] === undefined) continue;
        let value = body[key];
        // les listes (équipements, éléments inclus) sont stockées en texte
        if (Array.isArray(value)) value = value.join(key === 'includes' ? '|' : ',');
        if (typeof value === 'boolean') value = value ? 1 : 0;
        columns.push(column);
        values.push(value === '' ? null : value);
    }
    return { columns, values };
}

function createCatalogController(name) {
    const config = resources[name];
    const sortColumn = (sort) => {
        const order = SORTS[sort] || 'id ASC';
        // les hôtels ont un prix "par nuit"
        return name === 'hotels' ? order.replace('price', 'price_per_night') : order;
    };

    const findById = async (id) => {
        const [rows] = await db.query(`SELECT ${config.select} FROM ${config.table} WHERE id = ?`, [id]);
        return rows.length ? config.map(rows[0]) : null;
    };

    return {
        // GET /api/<ressource>?filtres...&sort=price_asc
        async list(req, res) {
            const where = [];
            const params = [];
            config.filters(req.query, where, params);

            const sql = `SELECT ${config.select} FROM ${config.table}
                ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                ORDER BY ${sortColumn(req.query.sort)}`;

            const [rows] = await db.query(sql, params);
            res.json(rows.map(config.map));
        },

        // GET /api/<ressource>/:id
        async getById(req, res) {
            const item = await findById(req.params.id);
            if (!item) throw httpError(404, `${config.label} introuvable.`);
            res.json(item);
        },

        // POST /api/<ressource>  (admin)
        async create(req, res) {
            const missing = config.required.filter((key) => req.body[key] === undefined || req.body[key] === '');
            if (missing.length) {
                throw httpError(400, `Champs obligatoires manquants : ${missing.join(', ')}`);
            }

            const { columns, values } = readBody(config, req.body);
            const placeholders = columns.map(() => '?').join(', ');
            const [result] = await db.query(
                `INSERT INTO ${config.table} (${columns.join(', ')}) VALUES (${placeholders})`,
                values
            );
            res.status(201).json(await findById(result.insertId));
        },

        // PUT /api/<ressource>/:id  (admin)
        async update(req, res) {
            const { columns, values } = readBody(config, req.body);
            if (!columns.length) throw httpError(400, 'Aucune donnée à modifier.');

            const setClause = columns.map((column) => `${column} = ?`).join(', ');
            const [result] = await db.query(
                `UPDATE ${config.table} SET ${setClause} WHERE id = ?`,
                [...values, req.params.id]
            );
            if (result.affectedRows === 0) throw httpError(404, `${config.label} introuvable.`);
            res.json(await findById(req.params.id));
        },

        // DELETE /api/<ressource>/:id  (admin)
        async remove(req, res) {
            const [result] = await db.query(`DELETE FROM ${config.table} WHERE id = ?`, [req.params.id]);
            if (result.affectedRows === 0) throw httpError(404, `${config.label} introuvable.`);
            res.status(204).end();
        }
    };
}

module.exports = { createCatalogController, resources };
