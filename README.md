# DB Connection Pooling Demo

A hands-on demo showing **why database connection pooling matters**. Run a load test, watch direct connections crash at ~20 concurrent users, then switch to pooling and watch it handle hundreds.

## Three Strategies

| Mode | How it works | Under load |
|------|-------------|------------|
| `direct` | New TCP connection per request | Crashes at ~20 concurrent |
| `knex-pool` | Application-level pool (Knex, max 10 conns) | Queues excess requests, stays stable |
| `pgbouncer` | External pooler (PgBouncer, transaction mode) | Multiplexes 1000 clients onto 20 conns |

## Architecture

```
Client → Express Server → [direct.js | knex-pool.js | pgbouncer.js] → PostgreSQL
                                                          ↓
                                                     PgBouncer (port 6432)
                                                          ↓
                                                     PostgreSQL (port 5432, max_connections=20)
```

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js](https://nodejs.org/) (v18+)

## Quick Start

```bash
# 1. Start PostgreSQL and PgBouncer
docker compose up -d

# 2. Install dependencies
npm install

# 3. Run in direct mode (will fail under load)
MODE=direct node src/server.js

# 4. In another terminal, run load test
node src/load-test.js --concurrency 100
```

## Step-by-Step Walkthrough

### 1. Direct Mode — Watch It Break

Direct mode creates a **new TCP connection** for every single request. PostgreSQL is configured with `max_connections=20`, so this fails fast.

```bash
MODE=direct node src/server.js
# In another terminal:
node src/load-test.js --concurrency 100
```

You'll see errors like `sorry, too many clients already` — PostgreSQL refuses connections beyond its limit.

### 2. Knex Pool Mode — Application-Level Pooling

Knex maintains a pool of 10 reusable connections. When all 10 are busy, new requests **queue** instead of opening new connections.

```bash
# Stop the previous server (Ctrl+C), then:
MODE=knex-pool node src/server.js
# In another terminal:
node src/load-test.js --concurrency 500
```

All requests succeed. Latency increases under heavy load (due to queuing), but nothing crashes.

### 3. PgBouncer Mode — External Pooling

PgBouncer sits between your app and PostgreSQL. Your app opens connections to PgBouncer (port 6432), and PgBouncer multiplexes them onto a small pool of real PostgreSQL connections.

```bash
# Stop the previous server (Ctrl+C), then:
MODE=pgbouncer node src/server.js
# In another terminal:
node src/load-test.js --concurrency 500
```

All requests succeed. PgBouncer handles the connection multiplexing externally — your app code looks the same as direct mode.

### Check Metrics

At any point, check server-side metrics:

```bash
curl http://localhost:3000/stats | jq
```

## Key Concepts

### Why Connection Pooling?

Database connections are expensive:
- Each connection = a new TCP handshake + PostgreSQL backend process
- PostgreSQL's `max_connections` is typically 100-200 in production
- Without pooling, N concurrent users = N connections = server crashes

### Application-Level Pooling (Knex)

- Pool lives inside your application process
- Reuses connections across requests
- Excess requests queue until a connection is free
- Tradeoff: pool is per-process — multiple app instances each have their own pool

### External Pooling (PgBouncer)

- Separate process that sits between app and database
- All app instances share the same pool
- Transaction mode: assigns a real connection only during a transaction, then returns it
- Handles thousands of client connections with a handful of real database connections

### Why `max_connections=20` in This Demo?

Intentionally low to make the failure **obvious**. In production, PostgreSQL defaults to 100, but the principle is the same — without pooling, you'll hit the limit under load.

## Configuration

| Env Variable | Default | Description |
|---|---|---|
| `MODE` | `direct` | Connection strategy: `direct`, `knex-pool`, `pgbouncer` |
| `PORT` | `3000` | Express server port |
| `PG_HOST` | `localhost` | PostgreSQL host |
| `PG_PORT` | `5432` | PostgreSQL port |
| `PGBOUNCER_HOST` | `localhost` | PgBouncer host |
| `PGBOUNCER_PORT` | `6432` | PgBouncer port |

## Project Structure

```
db-pooling/
├── docker-compose.yml          # PostgreSQL + PgBouncer
├── pgbouncer/
│   ├── pgbouncer.ini           # PgBouncer config (transaction pooling)
│   └── userlist.txt            # PgBouncer auth
├── init.sql                    # Seeds 100 sample users
├── src/
│   ├── server.js               # Express app, MODE env selects strategy
│   ├── db/
│   │   ├── direct.js           # New pg.Client per request (no pool)
│   │   ├── knex-pool.js        # Knex with connection pool (min:2, max:10)
│   │   └── pgbouncer.js        # pg.Client via PgBouncer (port 6432)
│   ├── metrics.js              # Connection count + response time tracking
│   └── load-test.js            # Fires N concurrent HTTP requests
├── package.json
└── README.md
```
