import { NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  deleteScenarioById,
  getScenarioById,
  isDatabaseConfigured,
} from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isValidId(id) {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{4,64}$/.test(id);
}

/**
 * GET /api/scenarios/[id] — Retrieve a single saved scenario from PostgreSQL.
 */
export async function GET(_request, { params }) {
  const { id } = await params;

  if (!isValidId(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured. Set DATABASE_URL to retrieve saved scenarios.",
        code: "DB_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("[GET /api/scenarios/[id]] Database error:", err?.message || err);
    return NextResponse.json(
      { error: "Unable to load scenario from PostgreSQL.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/scenarios/[id] — Remove a saved scenario from PostgreSQL.
 */
export async function DELETE(_request, { params }) {
  const { id } = await params;

  if (!isValidId(id)) {
    return NextResponse.json(
      { error: "Invalid scenario ID format." },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured. Set DATABASE_URL to delete saved scenarios.",
        code: "DB_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Scenario not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("[DELETE /api/scenarios/[id]] Database error:", err?.message || err);
    return NextResponse.json(
      { error: "Unable to delete scenario from PostgreSQL.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}
