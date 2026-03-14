const express = require("express");
const { metrics, recordRequest, getStats, reset } = require("./metrics");

const MODE = process.env.MODE || "direct";
const PORT = process.env.PORT || 3000;

let db;
switch (MODE) {
  case "knex-pool":
    db = require("./db/knex-pool");
    break;
  case "pgbouncer":
    db = require("./db/pgbouncer");
    break;
  case "direct":
  default:
    db = require("./db/direct");
}

const app = express();

app.get("/query", async (req, res) => {
  metrics.activeRequests++;
  const start = Date.now();
  let success = false;

  try {
    const rows = await db.query("SELECT * FROM users LIMIT 10");
    success = true;
    res.json({ mode: MODE, rows });
  } catch (err) {
    res.status(500).json({ mode: MODE, error: err.message });
  } finally {
    const duration = Date.now() - start;
    metrics.activeRequests--;
    recordRequest(duration, success);
    console.log(
      `[${MODE}] ${success ? "OK" : "FAIL"} ${duration}ms | active: ${metrics.activeRequests} total: ${metrics.totalRequests}`
    );
  }
});

app.get("/stats", (req, res) => {
  res.json({ mode: MODE, ...getStats() });
});

app.post("/stats/reset", (req, res) => {
  reset();
  res.json({ message: "Metrics reset" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in [${MODE}] mode`);
  console.log(`  GET /query  — run a database query`);
  console.log(`  GET /stats  — view metrics`);
});
