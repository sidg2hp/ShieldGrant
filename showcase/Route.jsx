import React from "react";

// Normalized strands let every view share the same path geometry.
const strands = Array.from({ length: 70 }, (_, i) => {
  const y = 22 + i * 2.8,
    z = 205 - i * 2.52;
  const lift = 18 * Math.sin(i / 14);
  return (
    "M0 " +
    y +
    " C118 " +
    y +
    " 141 " +
    z +
    " 239 " +
    z +
    " S397 " +
    (y + lift) +
    " 486 " +
    (y + lift) +
    " S606 " +
    y +
    " 692 " +
    y
  );
});
const patterns = {
  campaign: strands,
  desk: strands.map((_, i) => {
    const y = 20 + i * 2.8;
    return (
      "M0 " + y + " C240 " + y + " 216 120 346 120 S508 " + y + " 692 " + y
    );
  }),
  proof: strands.map((_, i) => {
    const y = 20 + i * 2.8;
    return (
      "M0 " +
      y +
      " C180 " +
      y +
      " 168 " +
      (240 - y) +
      " 346 " +
      (240 - y) +
      " S514 " +
      y +
      " 692 " +
      y
    );
  }),
};
export default function Weave({
  funded = 0,
  preview = 0,
  variant = "campaign",
}) {
  return (
    <svg
      aria-hidden="true"
      className="etch"
      viewBox="0 0 692 240"
      preserveAspectRatio="none"
      fill="none"
    >
      {patterns[variant].map((d, i) => {
        const point = ((i + 0.5) * 100) / strands.length;
        return (
          <path
            key={i}
            d={d}
            className={
              point <= funded
                ? "credited"
                : point <= funded + preview
                  ? "planned"
                  : "unfilled"
            }
          />
        );
      })}
    </svg>
  );
}
