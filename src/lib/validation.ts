import { HOURS_PER_DAY, INPUT_LIMITS } from "@/config/params";

export interface WorkloadInput {
  users: number;
  /** Exactly 24 non-negative hourly req/s values (hour 0..23). */
  rps: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataMustStayOnCampus: boolean;
  sharedWithColleges: boolean;
  readyMadeSoftwareEnough: boolean;
}

export interface FieldErrors {
  users?: string;
  rps?: string;
  storageGb?: string;
  dataOutGb?: string;
  needsOsControl?: string;
  dataMustStayOnCampus?: string;
  sharedWithColleges?: string;
  readyMadeSoftwareEnough?: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; fieldErrors: FieldErrors };

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/**
 * Parse a comma-, space-, or newline-separated string into numeric RPS values.
 */
export function parseRpsText(raw: string): { values: number[]; error?: string } {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (tokens.length !== HOURS_PER_DAY) {
    return {
      values: [],
      error: `Expected exactly ${HOURS_PER_DAY} hourly values, got ${tokens.length}.`,
    };
  }

  const values: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const parsed = Number(tokens[i]);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return {
        values: [],
        error: `Hour ${i} value "${tokens[i]}" must be a non-negative number.`,
      };
    }
    if (parsed > INPUT_LIMITS.maxRps) {
      return {
        values: [],
        error: `Hour ${i} value (${parsed}) exceeds maximum (${INPUT_LIMITS.maxRps} req/s).`,
      };
    }
    values.push(parsed);
  }

  return { values };
}

/**
 * Validate an untrusted JSON payload into a typed WorkloadInput.
 * Used identically on the client and in POST /api/estimate / POST /api/scenarios.
 */
export function validateWorkloadInput(raw: unknown): ValidationResult<WorkloadInput> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      ok: false,
      error: "Request body must be a JSON object.",
      fieldErrors: {},
    };
  }

  const obj = raw as Record<string, unknown>;
  const fieldErrors: FieldErrors = {};

  if (!isFiniteNonNegative(obj.users) || !Number.isInteger(obj.users) || obj.users < 1) {
    fieldErrors.users = "Users must be a whole number of at least 1.";
  } else if (obj.users > INPUT_LIMITS.maxUsers) {
    fieldErrors.users = `Users must be at most ${INPUT_LIMITS.maxUsers.toLocaleString("en-IN")}.`;
  }

  if (!Array.isArray(obj.rps) || obj.rps.length !== HOURS_PER_DAY) {
    fieldErrors.rps = `Traffic curve must contain exactly ${HOURS_PER_DAY} hourly req/s values.`;
  } else {
    const badIndex = obj.rps.findIndex(
      (v) => !isFiniteNonNegative(v) || v > INPUT_LIMITS.maxRps,
    );
    if (badIndex !== -1) {
      fieldErrors.rps = `Hour ${badIndex} must be a number between 0 and ${INPUT_LIMITS.maxRps}.`;
    }
  }

  if (!isFiniteNonNegative(obj.storageGb)) {
    fieldErrors.storageGb = "Storage (GB) must be a non-negative number.";
  } else if (obj.storageGb > INPUT_LIMITS.maxStorageGb) {
    fieldErrors.storageGb = `Storage must be at most ${INPUT_LIMITS.maxStorageGb.toLocaleString("en-IN")} GB.`;
  }

  if (!isFiniteNonNegative(obj.dataOutGb)) {
    fieldErrors.dataOutGb = "Outbound data transfer (GB) must be a non-negative number.";
  } else if (obj.dataOutGb > INPUT_LIMITS.maxDataOutGb) {
    fieldErrors.dataOutGb = `Data transfer out must be at most ${INPUT_LIMITS.maxDataOutGb.toLocaleString("en-IN")} GB.`;
  }

  if (typeof obj.needsOsControl !== "boolean") {
    fieldErrors.needsOsControl = "needsOsControl must be a boolean.";
  }
  if (typeof obj.dataMustStayOnCampus !== "boolean") {
    fieldErrors.dataMustStayOnCampus = "dataMustStayOnCampus must be a boolean.";
  }

  const sharedWithColleges = obj.sharedWithColleges ?? false;
  if (typeof sharedWithColleges !== "boolean") {
    fieldErrors.sharedWithColleges = "sharedWithColleges must be a boolean.";
  }

  const readyMadeSoftwareEnough = obj.readyMadeSoftwareEnough ?? false;
  if (typeof readyMadeSoftwareEnough !== "boolean") {
    fieldErrors.readyMadeSoftwareEnough = "readyMadeSoftwareEnough must be a boolean.";
  }

  const firstError = Object.values(fieldErrors)[0];
  if (firstError) {
    return { ok: false, error: firstError, fieldErrors };
  }

  return {
    ok: true,
    value: {
      users: obj.users as number,
      rps: (obj.rps as number[]).map((v) => Number(v)),
      storageGb: obj.storageGb as number,
      dataOutGb: obj.dataOutGb as number,
      needsOsControl: obj.needsOsControl as boolean,
      dataMustStayOnCampus: obj.dataMustStayOnCampus as boolean,
      sharedWithColleges: sharedWithColleges as boolean,
      readyMadeSoftwareEnough: readyMadeSoftwareEnough as boolean,
    },
  };
}
