import React, { useId } from "react";

const ink = "#25241e",
  paper = "#faf6e9",
  flame = "#f95c2b";
const ticks = Array.from({ length: 70 }, (_, i) => i);
function Pine({ x, y, size }) {
  return (
    <g
      transform={"translate(" + x + " " + y + ") scale(" + size + ")"}
      fill={ink}
    >
      <path d="M0 0 -2 -24 -15 -20 -8 -34 -14 -31 -6 -46 -10 -44 -4 -58 -7 -56 0 -79 6 -57 4 -59 11 -44 7 -46 15 -31 9 -34 17 -19 3 -24 2 0Z" />
      <path
        stroke={paper}
        strokeWidth="1"
        d="M0 -61L-4 -49M0 -52L-5 -40M-1 -43L-8 -29"
      />
    </g>
  );
}
export default function Post({
  funded = 0,
  preview = 0,
  variant = "campaign",
}) {
  const id = useId();
  if (variant !== "campaign")
    return <Mail variant={variant} checked={funded === 100} />;
  const t = Math.min(1, (funded + preview) / 100);
  const x = 67 + 534 * t,
    y = 80 - 36 * Math.sin(Math.PI * t);
  return (
    <svg className="etch" viewBox="0 0 700 240" aria-hidden="true" fill="none">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="5" height="5">
          <path d="M0 5L5 0M-1 1L1 -1M4 6L6 4" stroke={ink} strokeWidth="1" />
        </pattern>
      </defs>
      <circle cx="510" cy="112" r="72" fill={flame} />
      <g stroke={ink} strokeWidth="1.35">
        <path
          d="M0 157l80-38 37 14 99-36 48 19 26-5 72 32 96-29 50 13 49-33 90 44 53-17v72H0Z"
          fill={paper}
        />
        <path
          d="M0 157l80-38-40 38 76-24 100-36-35 36 30-9-22 30 101-43 72 32 96-29-40 38 90-25 49-33-17 33 22-5-12 22 150-23v72H0Z"
          fill={"url(#" + id + ")"}
        />
        <path
          d="M0 141q77 34 157 15t190 17q101-48 234-25l119-9v62H0Z"
          fill={paper}
        />
        <path
          d="M0 147Q160 189 264 165T461 181L700 150V203H0Z"
          fill={"url(#" + id + ")"}
        />
        <path
          d="M0 157Q153 159 238 192Q375 152 450 171L700 148V204H0Z"
          fill={ink}
        />
        <path
          d="M234 204Q276 188 406 183T536 165Q567 162 638 159Q513 166 550 169Q614 179 450 188T345 204"
          fill={paper}
        />
        <path stroke={paper} d="M3 70h73m419 24h80m-69 5h51M458 109h58" />
        <path d="M3 88h100m-80 6h50m253 7h78m-66-6h36M118 48h68m-35-5h56M590 32h80m-65 6h29" />
        <path d="M555 162v-39l26-22 24 22v39Z" fill={paper} />
        <path fill={ink} d="m580 101 38-1 22 23v39h-35v-39Z" />
        <path
          d="M565 112V97h8v9M550 126l31-27 28 25"
          strokeWidth="3"
          fill={ink}
        />
        <path d="M571 161v-20h12v20" fill={flame} />
        <path d="M577 123h7v9h-7z" fill={ink} />
        <path d="M615 131h5v10h-5zM627 131h5v10h-5z" fill={paper} />
      </g>
      {[...Array(23)].map((_, i) => (
        <Pine
          key={i}
          x={9 + i * 7}
          y={182 + i / 3}
          size={0.32 + (0.75 * (1 + Math.sin(i * 19.25))) / 2}
        />
      ))}
      {[...Array(8)].map((_, i) => (
        <Pine
          key={i}
          x={645 + i * 7}
          y={175}
          size={0.5 + (0.55 * (1 + Math.cos(i * 13.9))) / 2}
        />
      ))}
      <Pine x={42} y={188} size={1.63} />
      <Pine x={101} y={191} size={1.23} />
      <Pine x={544} y={166} size={0.66} />
      <path
        d={
          "M0 35 C" +
          x * 0.3 +
          " 4 " +
          x * 0.53 +
          " " +
          (y + 62) +
          " " +
          x +
          " " +
          y
        }
        stroke={ink}
        strokeWidth="1.7"
        strokeDasharray="6 6"
      />
      <g
        className="plane"
        style={{ transform: "translate(" + x + "px," + y + "px)" }}
        stroke={ink}
        strokeLinejoin="round"
        strokeWidth="2"
      >
        <path d="M-47 -4 58 -29 -3 33 -12 10Z" fill={flame} />
        <path d="M-47 -4 58 -29 -12 10Z" fill={paper} />
        <path d="M-12 10 58 -29 -2 15 -3 33Z" fill={ink} />
        <path d="m-2 15 18 4-19 14Z" fill={paper} />
      </g>
      {ticks.map((i) => (
        <rect
          key={i}
          x={i * 10}
          y="220"
          width="7"
          height={i % 7 === 0 ? 17 : 12}
          className={
            (i + 0.5) / 70 <= funded / 100
              ? "credited"
              : (i + 0.5) / 70 <= t
                ? "planned"
                : "unfilled"
          }
        />
      ))}
    </svg>
  );
}

function Mail({ variant, checked }) {
  const desk = variant === "desk";
  return (
    <svg
      className="etch"
      aria-hidden="true"
      viewBox="0 0 490 200"
      fill="none"
      stroke={ink}
      strokeWidth="2.5"
      strokeLinejoin="round"
    >
      {desk ? (
        <g>
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (40 + i * 105) +
                " " +
                (55 - i * 14) +
                ") rotate(" +
                (i * 12 - 13) +
                " 92 65)"
              }
            >
              <rect width="198" height="126" fill={i === 1 ? flame : paper} />
              <path
                d="M0 126 99 47 198 126M0 0 99 79 198 0"
                fill={i === 1 ? flame : paper}
              />
              <circle cx="99" cy="72" r="22" fill={i === 1 ? ink : flame} />
              <path d="m87 71 9 9 15-17" stroke={paper} strokeWidth="4" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <g transform="translate(95 38) rotate(-8 114 68)">
            <rect width="237" height="138" fill={paper} />
            <path d="M0 0 237 0 237 8 0 8ZM0 130H237V138H0Z" fill={flame} />
            <path d="M23 59h121M23 78h88M23 97h98" />
            <rect
              x="173"
              y="23"
              width="45"
              height="54"
              strokeDasharray="3 2"
              fill={flame}
            />
            <path d="m178 48 33-15-12 34-5-14Z" fill={paper} />
          </g>
          <g
            transform="translate(346 101) rotate(11)"
            stroke={checked ? "#215b4b" : "#ae3511"}
          >
            <circle r="76" strokeWidth="4" />
            <circle r="68" strokeDasharray="3 5" />
            <path d="M-60 -25H60M-60 25H60" />
            <text
              y="9"
              textAnchor="middle"
              fontFamily="monospace"
              fontSize={checked ? 23 : 30}
              fill={checked ? "#215b4b" : "#ae3511"}
              strokeWidth="1"
            >
              {checked ? "VERIFIED" : "PILOT"}
            </text>
            <path d="M-13 -48h26M-13 48h26M-9 41h18M-9 -41h18" />
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                d="M-254 10q22 -13 44 0t44 0t44 0t44 0"
                transform={"translate(0 " + (i * 11 - 21) + ")"}
              />
            ))}
          </g>
        </g>
      )}
    </svg>
  );
}
