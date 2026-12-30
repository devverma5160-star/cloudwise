import { NextResponse } from "next/server";
import { analyzeWorkload, ValidationError } from "@/lib/calculator";
import {
  DatabaseNotConfiguredError,
  isDatabaseConfigured,
  listScenarios,
  saveScenario,
} from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/scenarios — List saved scenarios from PostgreSQL (newest first).
 */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured. Set DATABASE_URL in .env.local or Vercel Environment Variables to view saved scenarios.",
        code: "DB_NOT_CONFIGURED",
        scenarios: [],
      },
      { status: 503 }
    );
  }

  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED", scenarios: [] },
        { status: 503 }
      );
    }
    console.error("[GET /api/scenarios] Database error:", err?.message || err);
    return NextResponse.json(
      {
        error: "Unable to load saved scenarios from PostgreSQL.",
        code: "DB_ERROR",
        scenarios: [],
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/scenarios — Validate workload, recalculate server-side, and persist to PostgreSQL.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON request body.",
        details: ["Ensure Content-Type is application/json with valid JSON."],
      },
      { status: 400 }
    );
  }

  // Always validate and recompute server-side; never trust client-calculated pricing
  let result;
  try {
    result = analyzeWorkload(body);
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json(
        { error: err.message, details: err.details },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to validate workload.", details: [] },
      { status: 500 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cannot save scenario because DATABASE_URL is not configured. Add your Neon or PostgreSQL URL to .env.local (or Vercel Environment Variables) and retry.",
        code: "DB_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const scenario = await saveScenario({
      name: result.workload.name,
      description: result.workload.description,
      workload: result.workload,
      result,
    });

    return NextResponse.json(
      {
        id: scenario.id,
        shareUrl: scenario.shareUrl,
        scenario,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("[POST /api/scenarios] Database error:", err?.message || err);
    return NextResponse.json(
      {
        error: "Unable to save scenario to PostgreSQL. Check your database connection and retry.",
        code: "DB_ERROR",
      },
      { status: 500 }
    );
  }
}
