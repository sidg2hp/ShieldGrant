import { memo } from "react";
const range = (n) => Array.from({ length: n }, (_, i) => i);
function Seal({ x, zec }) {
  return (
    <g transform={"translate(" + x + " 96)"} fill="none" stroke="currentColor">
      <circle r="77" fill="var(--sheet)" strokeWidth=".8" />
      {range(60).map((k) => (
        <ellipse
          key={k}
          rx="36"
          ry="14"
          cx="38"
          transform={"rotate(" + k * 6 + ")"}
          strokeWidth=".75"
        />
      ))}
      <circle r="52" fill="var(--sheet)" strokeWidth="1.5" />
      <circle r="48" strokeDasharray="1 2" />
      <circle r="43" fill="currentColor" />
      {zec ? (
        <path
          d="M-18 -17H17L-17 17H18M0 -27V-20M0 20V27"
          stroke="var(--sheet)"
          strokeWidth="7"
        />
      ) : (
        <g stroke="var(--sheet)">
          <path d="M-20 -19H20M0 -18V21" strokeWidth="8" />
          <ellipse rx="29" ry="6" strokeWidth="2.5" />
        </g>
      )}
    </g>
  );
}
export default memo(function Route() {
  return (
    <svg
      className="etch"
      viewBox="0 0 640 222"
      role="img"
      aria-label="ZEC from Noir Wallet through NEAR Intents to USDT on BNB Smart Chain"
    >
      {range(2).map((j) => (
        <g
          key={j}
          fill="none"
          stroke={j ? "#aa551f" : "currentColor"}
          strokeWidth=".83"
          opacity=".86"
        >
          {range(33).map((i) => {
            const k = i / 32,
              sign = j ? -1 : 1;
            return (
              <path
                key={i}
                d={
                  "M90 96 C 190 " +
                  (96 + sign * (190 - 210 * k)) +
                  " 250 " +
                  (96 - sign * (160 - 70 * k)) +
                  " 320 " +
                  (96 + sign * (k * 42 - 20)) +
                  " S460 " +
                  (96 + sign * (156 - 320 * k)) +
                  " 550 96"
                }
              />
            );
          })}
        </g>
      ))}
      <Seal x={88} zec />
      <Seal x={552} />
      <g
        fill="currentColor"
        textAnchor="middle"
        fontFamily="monospace"
        fontSize="14"
      >
        <text x="88" y="208">
          ZEC · Noir
        </text>
        <text x="320" y="208">
          NEAR Intents
        </text>
        <text x="552" y="208">
          USDT · BSC
        </text>
      </g>
    </svg>
  );
});
