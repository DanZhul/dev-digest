import type { CSSProperties } from "react";

/** Styles for the Agent Performance page. */
export const s = {
  body: { display: "flex", flexDirection: "column", gap: 24 } satisfies CSSProperties,
  row: { display: "flex", gap: 16, flexWrap: "wrap" } satisfies CSSProperties,
  change: (lower: boolean) =>
    ({ fontSize: 13, fontWeight: 600, letterSpacing: 0, color: lower ? "var(--ok)" : "var(--warn)" }) satisfies CSSProperties,
  accept: { fontSize: 24, letterSpacing: 0 } satisfies CSSProperties,
  active: { fontSize: 18, letterSpacing: 0, color: "var(--text-primary)" } satisfies CSSProperties,
  none: { fontSize: 14, fontWeight: 500, letterSpacing: 0, color: "var(--text-secondary)" } satisfies CSSProperties,
};
