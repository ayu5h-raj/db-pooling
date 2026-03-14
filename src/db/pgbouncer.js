const { Client } = require("pg");

const config = {
  host: process.env.PGBOUNCER_HOST || "localhost",
  port: parseInt(process.env.PGBOUNCER_PORT || "6432"),
  user: "demo",
  password: "demo",
  database: "demo_db",
};

/**
 * Connects via PgBouncer (port 6432) instead of directly to Postgres.
 * Each call creates a new connection to PgBouncer, but PgBouncer
 * multiplexes these onto a small pool of real Postgres connections.
 */
async function query(sql) {
  const client = new Client(config);
  try {
    await client.connect();
    const result = await client.query(sql);
    return result.rows;
  } finally {
    await client.end();
  }
}

module.exports = { query };
