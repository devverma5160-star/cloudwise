import { NextResponse } from "next/server";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /health — Required hackathon verification endpoint.
 * Always responds 200 regardless of DATABASE_URL state so health checks stay reliable.
 */
export async function GET() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const commit = sha && sha.trim().length > 0 ? sha.trim().slice(0, 7) : "local";

  return NextResponse.json(
    {
      roll_no: CLOUDWISE_CONFIG.meta.rollNo,
      problem: CLOUDWISE_CONFIG.meta.problemNumber,
      commit,
    },
    { status: 200 }
  );
}
