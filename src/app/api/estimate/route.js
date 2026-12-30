import { NextResponse } from "next/server";
import { analyzeWorkload, ValidationError } from "@/lib/calculator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/estimate
 * Validates workload JSON and runs the pure CloudWise cost, elasticity,
 * recommendation, mixed-plan, and break-even analysis engines.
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

  try {
    const analysis = analyzeWorkload(body);
    return NextResponse.json(analysis, { status: 200 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json(
        { error: err.message, details: err.details },
        { status: 400 }
      );
    }
    console.error("[POST /api/estimate] Unexpected error:", err);
    return NextResponse.json(
      { error: "Failed to analyze workload.", details: [] },
      { status: 500 }
    );
  }
}
