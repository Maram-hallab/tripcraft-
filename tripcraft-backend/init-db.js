// Exécute database/tripcraft_db.sql sans MySQL Workbench
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'database', 'tripcraft_db.sql'), 'utf8');

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 3306,
    multipleStatements: true, // pour exécuter tout le fichier d'un coup
  });

  await conn.query(sql);

  const [rows] = await conn.query(
    'SELECT (SELECT COUNT(*) FROM tripcraft_db.flights) AS vols, (SELECT COUNT(*) FROM tripcraft_db.packs) AS packs'
  );
  console.log('Base prête :', rows[0]);
  await conn.end();
})().catch((e) => {
  console.error('Erreur :', e.code, e.message || e.errors?.map((x) => x.message).join(' | '));
  process.exit(1);
});