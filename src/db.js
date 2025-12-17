const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: "54.177.82.78",              // FORCE IPv4 (Supabase)
  port: 5432,
  user: "postgres",
  password: process.env.DB_PASSWORD, // we’ll set this
  database: "postgres",
  ssl: { rejectUnauthorized: false }
});

module.exports = { pool };

