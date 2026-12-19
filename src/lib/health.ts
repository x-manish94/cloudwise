import { COMMIT_SHA_LENGTH, PROBLEM_NUMBER } from "@/config/params";

export interface HealthPayload {
  roll_no: string | null;
  problem: number;
  commit: string;
}

export function buildHealthPayload(): HealthPayload {
  const commit = process.env.VERCEL_GIT_COMMIT_SHA
    ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, COMMIT_SHA_LENGTH)
    : "local";

  return {
    roll_no: process.env.ROLL_NO ?? null,
    problem: PROBLEM_NUMBER,
    commit,
  };
}
