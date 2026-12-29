import type { CSSProperties } from "react";

/** Styles for the agent table. */
export const s = {
  frame: {
    overflowX: "auto",
    border: "1px solid var(--border)",
    borderRadius: 9,
    background: "var(--bg-elevated)",
  } satisfies CSSProperties,
  table: { width: "100%", borderCollapse: "collapse", fontSize: 14 } satisfies CSSProperties,
  th: { textAlign: "left", padding: "var(--row-pad) 14px", background: "var(--bg-surface)", whiteSpace: "nowrap" } satisfies CSSProperties,
  sort: (active: boolean) =>
    ({
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
      padding: 0,
      border: "none",
      background: "transparent",
      cursor: "pointer",
      fontSize: 12,
      fontWeight: 600,
      letterSpacing: "0.05em",
      textTransform: "uppercase",
      color: active ? "var(--text-primary)" : "var(--text-muted)",
    }) satisfies CSSProperties,
  td: { padding: "var(--row-pad) 14px", borderTop: "1px solid var(--border)", whiteSpace: "nowrap" } satisfies CSSProperties,
  tdMuted: {
    padding: "var(--row-pad) 14px",
    borderTop: "1px solid var(--border)",
    whiteSpace: "nowrap",
    color: "var(--text-muted)",
  } satisfies CSSProperties,
  agent: { display: "flex", alignItems: "center", gap: 10, fontWeight: 600 } satisfies CSSProperties,
  expand: {
    display: "inline-flex",
    padding: 4,
    border: "none",
    background: "transparent",
    color: "var(--text-muted)",
    cursor: "pointer",
  } satisfies CSSProperties,
  muted: { color: "var(--text-muted)" } satisfies CSSProperties,
  link: { color: "var(--accent-text)" } satisfies CSSProperties,
  details: { padding: "4px var(--card-pad) var(--card-pad) 48px" } satisfies CSSProperties,
  note: { fontSize: 12, color: "var(--text-muted)", margin: "8px 0 0" } satisfies CSSProperties,
};
