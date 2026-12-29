/* AcceptRateTile — a MetricTile whose value is an accept rate with its denominator. */
import React from "react";
import { AcceptRate } from "./AcceptRate";
import { MetricTile } from "./MetricTile";
import { s } from "./styles";

export function AcceptRateTile({
  label,
  aside,
  note,
  ...rate
}: Omit<React.ComponentProps<typeof MetricTile>, "children"> & React.ComponentProps<typeof AcceptRate>) {
  return (
    <MetricTile label={label} aside={aside} note={note}>
      <span style={s.acceptValue}>
        <AcceptRate {...rate} />
      </span>
    </MetricTile>
  );
}
