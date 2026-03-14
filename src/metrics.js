const metrics = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  activeRequests: 0,
  responseTimes: [],
};

function recordRequest(durationMs, success) {
  metrics.totalRequests++;
  if (success) {
    metrics.successfulRequests++;
  } else {
    metrics.failedRequests++;
  }
  metrics.responseTimes.push(durationMs);

  // Keep only last 10000 entries to avoid memory bloat
  if (metrics.responseTimes.length > 10000) {
    metrics.responseTimes = metrics.responseTimes.slice(-10000);
  }
}

function getStats() {
  const times = [...metrics.responseTimes].sort((a, b) => a - b);
  const len = times.length;

  return {
    totalRequests: metrics.totalRequests,
    successfulRequests: metrics.successfulRequests,
    failedRequests: metrics.failedRequests,
    activeRequests: metrics.activeRequests,
    latency: len > 0
      ? {
          avg: Math.round(times.reduce((a, b) => a + b, 0) / len),
          p95: times[Math.floor(len * 0.95)] || 0,
          p99: times[Math.floor(len * 0.99)] || 0,
          min: times[0],
          max: times[len - 1],
        }
      : null,
  };
}

function reset() {
  metrics.totalRequests = 0;
  metrics.successfulRequests = 0;
  metrics.failedRequests = 0;
  metrics.activeRequests = 0;
  metrics.responseTimes = [];
}

module.exports = { metrics, recordRequest, getStats, reset };
