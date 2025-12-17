const { Pool } = require("pg");
require("dotenv").config();

let pool;

if (process.env.NODE_ENV === "production") {
  // 🚀 PRODUCTION (Railway, Fly, etc.)
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
} else {
  // 💻 LOCAL (Chromebook / IPv6-broken env)
  pool = new Pool({
    host: "54.177.82.78",
    port: 5432,
    user: "postgres",
    password: process.env.DB_PASSWORD,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
  });
}

module.exports = { pool };

