import type { CSSProperties } from "react";

/** Opacity of the previous brief while a refresh runs. */
const DIMMED_OPACITY = 0.5;

export const s = {
  body: { display: "flex", flexDirection: "column", gap: 14 } satisfies CSSProperties,
  actions: { display: "inline-flex", alignItems: "center", gap: 10 } satisfies CSSProperties,
  muted: { fontSize: 12.5, color: "var(--text-muted)" } satisfies CSSProperties,
  notice: {
    fontSize: 12.5,
    color: "var(--text-secondary)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "8px 10px",
  } satisfies CSSProperties,
  alert: {
    fontSize: 13,
    color: "var(--text-primary)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    padding: "8px 10px",
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  } satisfies CSSProperties,
  summary: { margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--text-primary)" } satisfies CSSProperties,
  heading: {
    margin: 0,
    fontSize: 12,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: "var(--text-muted)",
  } satisfies CSSProperties,
  list: { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 } satisfies CSSProperties,
  rowButton: {
    width: "100%",
    textAlign: "left",
    display: "flex",
    flexDirection: "column",
    gap: 2,
    padding: "8px 10px",
    border: "1px solid var(--border)",
    borderRadius: 6,
    background: "var(--bg-elevated)",
    color: "var(--text-primary)",
    cursor: "pointer",
  } satisfies CSSProperties,
  riskItem: { display: "flex", flexDirection: "column", gap: 6 } satisfies CSSProperties,
  riskHead: { display: "flex", alignItems: "center", gap: 8 } satisfies CSSProperties,
  expandButton: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    padding: "4px 0",
    border: "none",
    background: "transparent",
    color: "var(--text-primary)",
    cursor: "pointer",
    textAlign: "left",
  } satisfies CSSProperties,
  explanation: { margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--text-secondary)" } satisfies CSSProperties,
  srOnly: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    whiteSpace: "nowrap",
  } satisfies CSSProperties,
  rowTitle: { fontSize: 13.5, fontWeight: 500 } satisfies CSSProperties,
  rowRef: { fontSize: 12, color: "var(--text-muted)" } satisfies CSSProperties,
  rowReason: { fontSize: 13, color: "var(--text-secondary)" } satisfies CSSProperties,
  notes: { margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 2 } satisfies CSSProperties,
  link: { color: "var(--accent)" } satisfies CSSProperties,
} as const;

/** The brief's content, dimmed while a refresh is in flight. */
export function contentFor(dimmed: boolean): CSSProperties {
  return dimmed ? { ...s.body, opacity: DIMMED_OPACITY } : s.body;
}

/** The severity-coloured icon chip of a risk. */
export function riskIconFor(color: string, background: string): CSSProperties {
  return { display: "inline-flex", padding: 4, borderRadius: 6, color, background, flexShrink: 0 };
}
