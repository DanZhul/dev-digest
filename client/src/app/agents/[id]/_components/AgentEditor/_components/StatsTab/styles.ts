import type { CSSProperties } from "react";

/** Styles for the agent editor's Stats tab. */
export const s = {
  wrap: { maxWidth: 1000, display: "flex", flexDirection: "column", gap: 24 } satisfies CSSProperties,
  head: { display: "flex", alignItems: "flex-start", gap: 12, flexWrap: "wrap" } satisfies CSSProperties,
  h2: { fontSize: 18, fontWeight: 700, margin: 0 } satisfies CSSProperties,
  subtitle: { fontSize: 13, color: "var(--text-muted)", margin: "4px 0 0" } satisfies CSSProperties,
  picker: { marginLeft: "auto" } satisfies CSSProperties,
  row: { display: "flex", gap: 16, flexWrap: "wrap" } satisfies CSSProperties,
  accept: { fontSize: 24, letterSpacing: 0 } satisfies CSSProperties,
};
