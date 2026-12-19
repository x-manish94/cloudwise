/**
 * Stateless Neon Postgres data access layer.
 * Uses @neondatabase/serverless HTTP driver so every Vercel serverless call stays lightweight.
 */

import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { SCENARIO_ID_LENGTH } from "@/config/params";
import type { EstimateResult } from "@/lib/engine";
import type { WorkloadInput } from "@/lib/validation";

export interface SavedScenario {
  id: string;
  name: string;
  input: WorkloadInput;
  result: EstimateResult;
  created_at: string;
}

export class DatabaseConfigError extends Error {
  constructor(message = "DATABASE_URL is not configured. Add it to your environment variables.") {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new DatabaseConfigError();
  }
  return neon(url);
}

/** Generate a short URL-safe random ID (no hyphens/underscores for clean share URLs). */
export function generateScenarioId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = randomBytes(SCENARIO_ID_LENGTH);
  let id = "";
  for (let i = 0; i < SCENARIO_ID_LENGTH; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

/** Idempotent schema setup — safe to call before queries on a fresh database. */
export async function ensureScenariosTable(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id text PRIMARY KEY,
      name text NOT NULL,
      input jsonb NOT NULL,
      result jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
}

function mapRow(row: Record<string, unknown>): SavedScenario {
  const createdAt =
    row.created_at instanceof Date
      ? row.created_at.toISOString()
      : String(row.created_at ?? new Date().toISOString());

  return {
    id: String(row.id),
    name: String(row.name),
    input: row.input as WorkloadInput,
    result: row.result as EstimateResult,
    created_at: createdAt,
  };
}

export async function saveScenario(
  name: string,
  input: WorkloadInput,
  result: EstimateResult,
): Promise<SavedScenario> {
  await ensureScenariosTable();
  const sql = getSql();
  const id = generateScenarioId();

  const rows = await sql`
    INSERT INTO scenarios (id, name, input, result)
    VALUES (${id}, ${name}, ${JSON.stringify(input)}::jsonb, ${JSON.stringify(result)}::jsonb)
    RETURNING id, name, input, result, created_at
  `;

  return mapRow(rows[0] as Record<string, unknown>);
}

export async function listScenarios(): Promise<SavedScenario[]> {
  await ensureScenariosTable();
  const sql = getSql();

  const rows = await sql`
    SELECT id, name, input, result, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT 100
  `;

  return rows.map((row) => mapRow(row as Record<string, unknown>));
}

export async function getScenarioById(id: string): Promise<SavedScenario | null> {
  await ensureScenariosTable();
  const sql = getSql();

  const rows = await sql`
    SELECT id, name, input, result, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `;

  if (rows.length === 0) return null;
  return mapRow(rows[0] as Record<string, unknown>);
}
