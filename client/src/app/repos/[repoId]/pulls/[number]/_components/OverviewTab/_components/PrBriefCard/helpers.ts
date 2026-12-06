import type { ReviewRecord } from "@devdigest/shared";
import { ApiError } from "@/lib/api";
import { MISSING_KEY, NOT_CONFIGURED_CODE, TRIMMED_KEY } from "./constants";

/** `path`, `path:N` or `path:N-M` (N ≤ M, both positive); anything else stays a whole path. */
const REF_RE = /^(.+):(\d{1,9})(?:-(\d{1,9}))?$/;

/** The file and start line of a risk's file reference; no line for a bare path. */
export function parseRiskRef(ref: string): { file: string; line: number | null } {
  const m = REF_RE.exec(ref);
  if (!m) return { file: ref, line: null };
  const start = Number(m[2]);
  const end = m[3] === undefined ? start : Number(m[3]);
  if (start < 1 || end < start) return { file: ref, line: null };
  return { file: m[1]!, line: start };
}

export type BriefNote = { key: string; values: Record<string, string> };

/** One note per missing, then per trimmed input: a message key and its values. */
export function missingNotes(missing: string[], trimmed: string[]): BriefNote[] {
  const notes = missing.map((value): BriefNote => {
    const known = MISSING_KEY[value];
    if (known) return { key: known, values: {} };
    const at = value.indexOf(":");
    const input = at < 0 ? value : value.slice(0, at);
    const reason = at < 0 ? "" : value.slice(at + 1);
    return { key: "missing.generic", values: { input, reason } };
  });
  for (const value of trimmed) {
    const known = TRIMMED_KEY[value];
    notes.push(known ? { key: known, values: {} } : { key: "trimmed.generic", values: { input: value } });
  }
  return notes;
}

/** A missing API key is its own case; every other failure is a plain failure. */
export function briefErrorKind(error: unknown): "not_configured" | "failed" {
  return error instanceof ApiError && error.code === NOT_CONFIGURED_CODE ? "not_configured" : "failed";
}

/** Message key and values of a button that opens a file, at a line when there is one. */
export function openLabel(file: string, line: number | null): { key: string; values: Record<string, string | number> } {
  return line === null ? { key: "card.openFile", values: { file } } : { key: "card.openAt", values: { file, line } };
}

/** The newest review (by `created_at`) that carries a verdict, or null. */
export function newestVerdictReview(reviews: ReviewRecord[] | undefined): ReviewRecord | null {
  let best: ReviewRecord | null = null;
  for (const r of Array.isArray(reviews) ? reviews : []) {
    if (!r.verdict) continue;
    if (!best || Date.parse(r.created_at) > Date.parse(best.created_at)) best = r;
  }
  return best;
}
