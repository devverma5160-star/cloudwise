import crypto from "crypto";
import { Pool } from "pg";

/**
 * Raised when DATABASE_URL is not configured in the environment.
 * Routes map this to HTTP 503 with a clear setup hint without crashing the app.
 */
export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not configured. Add your PostgreSQL connection string to .env.local (or Vercel Environment Variables) to save and load scenarios."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

function shouldUseSsl(connectionString) {
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    return host !== "localhost" && host !== "127.0.0.1" && host !== "::1";
  } catch {
    return true;
  }
}

/**
 * Lazily initializes and caches a single pg Pool on globalThis
 * to survive dev hot-reloads without leaking connections.
 */
export function getPool() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  const connectionString = process.env.DATABASE_URL.trim();

  if (globalThis.__cloudwisePgPool) {
    return globalThis.__cloudwisePgPool;
  }

  const pool = new Pool({
    connectionString,
    ssl: shouldUseSsl(connectionString)
      ? { rejectUnauthorized: false }
      : undefined,
    max: 5, // Friendly default for serverless + Neon pooled connections
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  globalThis.__cloudwisePgPool = pool;
  return pool;
}

/**
 * Ensures the scenarios table exists. Cached on globalThis so repeated calls
 * share one idempotent initialization promise.
 */
export async function initDb() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }

  if (!globalThis.__cloudwiseInitPromise) {
    const pool = getPool();
    globalThis.__cloudwiseInitPromise = pool
      .query(`
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          workload_json JSONB NOT NULL,
          result_json JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `)
      .catch((err) => {
        // Reset cached promise so a transient error can recover on retry
        globalThis.__cloudwiseInitPromise = null;
        throw err;
      });
  }

  return globalThis.__cloudwiseInitPromise;
}

function generateScenarioId() {
  return crypto.randomUUID().slice(0, 8);
}

function mapSummaryRow(row) {
  const result = row.result_json || {};
  const workload = row.workload_json || {};
  const rec = result.recommendation || {};
  const cheapest = result.cheapestOption || {};
  const mixed = result.mixedPlan || {};
  const elasticity = result.elasticity || {};
  const breakEven = result.breakEven || {};

  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    created_at: row.created_at,
    shareUrl: `/scenario/${row.id}`,
    summary: {
      users: workload.users ?? 0,
      storageGb: workload.storageGb ?? 0,
      dataOutGb: workload.dataOutGb ?? 0,
      osControl: Boolean(workload.osControl),
      dataOnCampus: Boolean(workload.dataOnCampus),
      peakRps: rec.metrics?.peakRps ?? Math.max(0, ...(workload.trafficCurve || [0])),
      serviceModel: rec.serviceModel || "—",
      deploymentModel: rec.deploymentModel || "—",
      cheapestLabel: cheapest.shortLabel || "—",
      cheapestTotal: cheapest.total ?? 0,
      mixedLabel: mixed.shortLabel
        ? `${mixed.shortLabel} (${mixed.reservedCount} Res + OD)`
        : "—",
      mixedTotal: mixed.monthlyTotal ?? 0,
      overProvisioningWastePct: elasticity.overProvisioningWastePct ?? 0,
      breachCount: elasticity.breachCount ?? 0,
      breakEvenMonth: breakEven.breakEvenMonth ?? null,
    },
  };
}

export async function listScenarios() {
  await initDb();
  const pool = getPool();
  const { rows } = await pool.query(`
    SELECT id, name, description, workload_json, result_json, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT 100;
  `);
  return rows.map(mapSummaryRow);
}

export async function saveScenario({ name, description, workload, result }) {
  await initDb();
  const pool = getPool();

  // Retry once on the astronomically unlikely 8-hex collision
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = generateScenarioId();
    try {
      const { rows } = await pool.query(
        `
          INSERT INTO scenarios (id, name, description, workload_json, result_json)
          VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)
          RETURNING id, name, description, workload_json, result_json, created_at;
        `,
        [
          id,
          name,
          description || null,
          JSON.stringify(workload),
          JSON.stringify(result),
        ]
      );
      const row = rows[0];
      return {
        ...mapSummaryRow(row),
        workload_json: row.workload_json,
        result_json: row.result_json,
      };
    } catch (err) {
      if (err?.code === "23505" && attempt < 2) continue;
      throw err;
    }
  }
  throw new Error("Could not generate a unique scenario ID.");
}

export async function getScenarioById(id) {
  await initDb();
  const pool = getPool();
  const { rows } = await pool.query(
    `
      SELECT id, name, description, workload_json, result_json, created_at
      FROM scenarios
      WHERE id = $1
      LIMIT 1;
    `,
    [id]
  );
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    ...mapSummaryRow(row),
    workload_json: row.workload_json,
    result_json: row.result_json,
  };
}

export async function deleteScenarioById(id) {
  await initDb();
  const pool = getPool();
  const { rowCount } = await pool.query(
    `DELETE FROM scenarios WHERE id = $1;`,
    [id]
  );
  return rowCount > 0;
}
