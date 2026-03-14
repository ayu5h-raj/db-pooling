const knex = require("knex")({
  client: "pg",
  connection: {
    host: process.env.PG_HOST || "localhost",
    port: parseInt(process.env.PG_PORT || "5432"),
    user: "demo",
    password: "demo",
    database: "demo_db",
  },
  pool: {
    min: 2,
    max: 10,
  },
});

/**
 * Uses Knex's built-in connection pool.
 * Even with max 10 connections, it queues excess requests
 * instead of opening new TCP connections — handles high concurrency.
 */
async function query(sql) {
  const result = await knex.raw(sql);
  return result.rows;
}

module.exports = { query, knex };
