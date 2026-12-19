import { NextResponse } from "next/server";
import { INPUT_LIMITS } from "@/config/params";
import { DatabaseConfigError, listScenarios, saveScenario } from "@/lib/db";
import { runEstimate } from "@/lib/engine";
import { validateWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios from database." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object with name and input." },
      { status: 400 },
    );
  }

  const record = body as Record<string, unknown>;
  const rawName = typeof record.name === "string" ? record.name.trim() : "";

  if (rawName.length === 0) {
    return NextResponse.json(
      { error: "Scenario name is required." },
      { status: 400 },
    );
  }
  if (rawName.length > INPUT_LIMITS.maxScenarioNameLength) {
    return NextResponse.json(
      {
        error: `Scenario name must be at most ${INPUT_LIMITS.maxScenarioNameLength} characters.`,
      },
      { status: 400 },
    );
  }

  const validation = validateWorkloadInput(record.input);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 },
    );
  }

  try {
    // Recompute result on the server so saved JSON always matches src/config/params.ts.
    const computedResult = runEstimate(validation.value);
    const saved = await saveScenario(rawName, validation.value, computedResult);
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 },
    );
  }
}
