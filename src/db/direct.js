const { Client } = require("pg");

const config = {
  host: process.env.PG_HOST || "localhost",
  port: parseInt(process.env.PG_PORT || "5432"),
  user: "demo",
  password: "demo",
  database: "demo_db",
};

/**
 * Creates a brand-new TCP connection for every single query.
 * No pooling at all — this is what breaks under load.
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
