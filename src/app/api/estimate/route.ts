import { NextResponse } from "next/server";
import { runEstimate } from "@/lib/engine";
import { validateWorkloadInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const validation = validateWorkloadInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 },
    );
  }

  const result = runEstimate(validation.value);
  return NextResponse.json({
    input: validation.value,
    ...result,
  });
}
