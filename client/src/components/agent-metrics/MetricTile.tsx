/* MetricTile — one headline number with a label, an optional visual and a note. */
import React from "react";
import { s } from "./styles";

export function MetricTile({
  label,
  aside,
  note,
  children,
}: {
  label: string;
  aside?: React.ReactNode;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={label} style={s.tile}>
      <div style={s.tileHead}>
        <span style={s.tileLabel}>{label}</span>
        {aside}
      </div>
      <div className="tnum" style={s.tileValue}>
        {children}
      </div>
      {note && <div style={s.tileNote}>{note}</div>}
    </section>
  );
}
