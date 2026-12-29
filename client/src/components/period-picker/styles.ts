import type { CSSProperties } from "react";

/** Styles for the period picker. */
export const s = {
  wrap: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" } satisfies CSSProperties,
  range: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" } satisfies CSSProperties,
  error: { fontSize: 13, color: "var(--crit)", flexBasis: "100%", textAlign: "right" } satisfies CSSProperties,
};
