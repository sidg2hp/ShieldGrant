// Pixel landscape assembled from a fixed seed so server and client render identically.
export default function Landscape() {
  let seed = 434;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const ridge = (
    base: number,
    height: number,
    color: string,
    phase: number,
  ) => {
    let noise = 0;
    const points = range(321)
      .map((x) => {
        noise = noise * 0.96 + (rand() - 0.5) * 3;
        const y = Math.floor(
          base +
            height * Math.sin(x * 0.048 + phase) +
            4 * Math.sin(x * 0.12) +
            noise,
        );
        return "H" + x + "V" + y;
      })
      .join("");
    return <path fill={color} d={"M0 150V" + base + points + "V150Z"} />;
  };
  const pine = (x: number, y: number, h: number, key: number) => (
    <g
      key={key}
      transform={"translate(" + x + " " + y + ") scale(" + h / 24 + ")"}
      fill="#10122f"
    >
      <path d="M0 0v-5h-6v-2h2v-3h-1v-1h2v-3h-1v-1h2v-4h2v-5h1v5h1v4h2v1h-1v3h2v1h-1v3h2v2H1v5Z" />
    </g>
  );
  return (
    <svg
      className="art"
      role="img"
      aria-label="A white fox in a violet scarf looks across a moonlit mountain lake"
      viewBox="0 0 320 148"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id="night" x2="0" y2="1">
          <stop stopColor="#21185e" />
          <stop offset=".38" stopColor="#7850d7" />
          <stop offset=".66" stopColor="#f4a2bc" />
          <stop offset="1" stopColor="#28205f" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#ffcde0" stopOpacity=".9" />
          <stop offset="1" stopColor="#ff8ccf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="148" fill="url(#night)" />
      <circle cx="211" cy="51" r="68" fill="url(#glow)" />
      {range(156).map((i) => (
        <rect
          key={i}
          x={Math.floor(rand() * 320)}
          y={Math.floor(rand() * 72)}
          width="1"
          height="1"
          fill="white"
          opacity={rand()}
        />
      ))}
      {[
        [32, 26],
        [127, 39],
        [246, 19],
        [181, 14],
        [283, 51],
        [80, 17],
      ].map(([x, y]) => (
        <path
          key={x}
          d={"M" + x + " " + (y - 3) + "v7m-3-4h7"}
          stroke="#ffe9da"
        />
      ))}
      <circle cx="211" cy="51" r="23" fill="#fff4d7" />
      {range(40).map((i) => (
        <rect
          key={i}
          x={Math.floor(rand() * 320)}
          y={Math.floor(42 + rand() * 40)}
          width={Math.floor(rand() * 40 + 4)}
          height={(i % 3) + 1}
          fill="#ffb6ce"
          opacity={0.12 + rand() * 0.3}
        />
      ))}
      {ridge(78, 10, "#9062c4", 3)}
      {ridge(87, 9, "#563b9f", 1)}
      {ridge(96, 7, "#372b79", 2)}
      <path d="M64 98h256v50H64z" fill="#5948b1" />
      {range(220).map((i) => {
        const y = 98 + Math.floor(rand() * 48),
          x = Math.floor(rand() * 320);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={Math.floor(rand() * 18 + 2)}
            height="1"
            fill={Math.abs(x - 207) < (y - 80) * 0.56 ? "#ffbed4" : "#b28dfc"}
            opacity={rand() * 0.75}
          />
        );
      })}
      <path
        fill="#201b52"
        d="M0 79 86 94 150 104 93 107 128 115 0 122ZM320 87 265 101 241 105 277 106 220 117 320 116Z"
      />
      {range(52).map((i) => {
        const x = i % 2 ? rand() * 90 : 258 + rand() * 65;
        return pine(
          Math.floor(x),
          Math.floor(103 - Math.abs(x - 173) * 0.06),
          6 + Math.floor(rand() * 16),
          i,
        );
      })}
      <path
        fill="#10122f"
        d="M0 104h65v6h40v6h30v3h10v5h-7v7h18v6h21v6h62v-5h18v-9h15v-9h27v-11h23v40H0Z"
      />
      {[
        [2, 122, 96],
        [25, 122, 61],
        [41, 118, 40],
        [61, 116, 27],
        [310, 135, 81],
        [291, 137, 54],
        [273, 141, 33],
        [251, 145, 17],
      ].map(([x, y, h]) => pine(x, y, h, x + 600))}
      <path
        fill="#7557b8"
        d="M0 118h23v-3h18v-3h33v-2h37v3h19v3h12v3h-20v-2H80v2H35v2H0Z"
      />
      <g transform="translate(78 61)">
        <path
          fill="#b7a3eb"
          d="M14 27H8V16H5V1h3v3h4v4h5v4h10V8h3V4h3V0h3v17h4v5h6v5h-4v4H31v5h3v7h3v10H6V41h3V33h5Z"
        />
        <path
          fill="#fff9ef"
          d="M20 13h9v-3h3V7h2v12h5v4h6v3h-4v3H30v3h-8v-4h-3v-9h-3v-4h4ZM27 34h4v4h2v8h3v6h-9v-6h-3v-8h3Z"
        />
        <path
          fill="#514087"
          d="M8 7h2v2h3v4h-3v4H8ZM32 20h3v3h-3ZM43 22h4v3h-4Z"
        />
        <path
          fill="#e3d9ff"
          d="M20 53H-5v-3h-6v-4h-5v-4h-5v-6h-4v-4h10v4h8v3h8v4h11v4h8Z"
        />
        <path fill="#fff9ef" d="M-25 32h11v4h4v6h-6v-2h-5v-4h-4Z" />
        <path fill="#7143df" d="M10 28h20v6H15v3H6v3H-5v-3H0v-4h7v-2h3Z" />
        <path fill="#a576ff" d="M10 28h21v3H10ZM5 33v3h-9v-3Z" />
      </g>
      {range(60).map((i) => (
        <rect
          key={i}
          x={Math.floor(rand() * 140)}
          y={Math.floor(121 + rand() * 26)}
          width="2"
          height="1"
          fill="#6955a2"
          opacity={rand()}
        />
      ))}
    </svg>
  );
}
