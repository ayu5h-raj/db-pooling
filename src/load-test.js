const args = process.argv.slice(2);

function getArg(name, defaultValue) {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : defaultValue;
}

const CONCURRENCY = parseInt(getArg("concurrency", "500"));
const URL = getArg("url", "http://localhost:3000/query");
const STATS_URL = URL.replace(/\/[^/]*$/, "/stats");

async function run() {
  console.log(`\nLoad test: ${CONCURRENCY} concurrent requests to ${URL}\n`);

  const start = Date.now();

  const promises = Array.from({ length: CONCURRENCY }, (_, i) => {
    const reqStart = Date.now();
    return fetch(URL)
      .then(async (res) => {
        const duration = Date.now() - reqStart;
        const body = await res.json();
        return { success: res.ok, duration, error: body.error || null };
      })
      .catch((err) => {
        const duration = Date.now() - reqStart;
        return { success: false, duration, error: err.message };
      });
  });

  const results = await Promise.allSettled(promises);
  const totalTime = Date.now() - start;

  const outcomes = results.map((r) => r.value);
  const successes = outcomes.filter((o) => o.success);
  const failures = outcomes.filter((o) => !o.success);

  // Latency stats
  const durations = outcomes.map((o) => o.duration).sort((a, b) => a - b);
  const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
  const p95 = durations[Math.floor(durations.length * 0.95)];
  const p99 = durations[Math.floor(durations.length * 0.99)];

  console.log("─".repeat(50));
  console.log(`  Total requests:  ${outcomes.length}`);
  console.log(`  Successful:      ${successes.length}`);
  console.log(`  Failed:          ${failures.length}`);
  console.log("─".repeat(50));
  console.log(`  Total time:      ${totalTime}ms`);
  console.log(`  Avg latency:     ${avg}ms`);
  console.log(`  P95 latency:     ${p95}ms`);
  console.log(`  P99 latency:     ${p99}ms`);
  console.log("─".repeat(50));

  // Error breakdown
  if (failures.length > 0) {
    const errorCounts = {};
    failures.forEach((f) => {
      const key = f.error || "unknown";
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    });
    console.log("\n  Error breakdown:");
    Object.entries(errorCounts)
      .sort((a, b) => b[1] - a[1])
      .forEach(([err, count]) => {
        console.log(`    ${count}x  ${err}`);
      });
  }

  // Fetch server-side stats
  try {
    const statsRes = await fetch(STATS_URL);
    const stats = await statsRes.json();
    console.log("\n  Server-side metrics:");
    console.log(`    Mode:          ${stats.mode}`);
    console.log(`    Total:         ${stats.totalRequests}`);
    console.log(`    Success:       ${stats.successfulRequests}`);
    console.log(`    Failed:        ${stats.failedRequests}`);
    if (stats.latency) {
      console.log(`    Avg latency:   ${stats.latency.avg}ms`);
      console.log(`    P95 latency:   ${stats.latency.p95}ms`);
    }
  } catch {
    console.log("\n  (Could not fetch server-side stats)");
  }

  console.log("");
}

run();
