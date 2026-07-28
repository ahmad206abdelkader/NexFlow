const flowPaths = [
  "M-80 178 C 120 62, 236 68, 388 190 S 710 318, 900 170 S 1210 54, 1520 190",
  "M-110 390 C 90 502, 254 512, 430 374 S 750 234, 932 386 S 1230 520, 1540 352",
  "M-100 678 C 142 526, 300 548, 486 682 S 790 826, 994 668 S 1304 526, 1540 700",
];

const nodes = [
  { cx: 130, cy: 120, delay: "-1s", size: 5 },
  { cx: 294, cy: 124, delay: "-4s", size: 7 },
  { cx: 490, cy: 246, delay: "-2s", size: 5 },
  { cx: 742, cy: 254, delay: "-6s", size: 7 },
  { cx: 934, cy: 386, delay: "-3s", size: 5 },
  { cx: 1190, cy: 214, delay: "-7s", size: 6 },
  { cx: 1364, cy: 128, delay: "-5s", size: 5 },
  { cx: 190, cy: 446, delay: "-6s", size: 6 },
  { cx: 420, cy: 382, delay: "-2s", size: 5 },
  { cx: 1112, cy: 500, delay: "-4s", size: 7 },
  { cx: 1318, cy: 638, delay: "-1s", size: 5 },
  { cx: 320, cy: 572, delay: "-7s", size: 5 },
  { cx: 556, cy: 724, delay: "-3s", size: 7 },
  { cx: 866, cy: 772, delay: "-5s", size: 5 },
];

export function AuthFlowBackground() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="auth-ambient auth-ambient-one" />
      <div className="auth-ambient auth-ambient-two" />
      <svg
        className="absolute inset-0 size-full text-[oklch(0.68_0.17_42)] dark:text-[oklch(0.72_0.16_48)]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <title>Decorative workflow connections</title>
        <defs>
          <linearGradient id="auth-flow-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.22" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="0.5" stopColor="currentColor" stopOpacity="0.1" />
            <stop offset="0.78" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="auth-node-gradient">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.72" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.16" />
          </radialGradient>
        </defs>

        <g className="auth-flow-lines">
          {flowPaths.map((path, index) => (
            <path
              // The paths are a fixed decorative set and never reorder.
              key={path}
              className="auth-flow-line"
              d={path}
              stroke="url(#auth-flow-gradient)"
              strokeWidth={index === 1 ? 1.5 : 1}
              strokeLinecap="round"
              pathLength="1"
              style={{ animationDelay: `${index * -3.5}s` }}
            />
          ))}
          <path
            className="auth-flow-line auth-flow-line-faint"
            d="M80 900 C 230 672, 454 546, 720 450 S 1190 254, 1440 0"
            stroke="url(#auth-flow-gradient)"
            strokeWidth="1"
            pathLength="1"
          />
          <path
            className="auth-flow-line auth-flow-line-faint"
            d="M0 74 C 270 252, 410 382, 720 450 S 1160 676, 1440 850"
            stroke="url(#auth-flow-gradient)"
            strokeWidth="1"
            pathLength="1"
            style={{ animationDelay: "-5s" }}
          />
        </g>

        <g>
          {nodes.map((node) => (
            <g
              key={`${node.cx}-${node.cy}`}
              className="auth-flow-node"
              style={{ animationDelay: node.delay }}
            >
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.size * 3}
                fill="url(#auth-node-gradient)"
                opacity="0.14"
              />
              <circle
                cx={node.cx}
                cy={node.cy}
                r={node.size}
                fill="currentColor"
                opacity="0.45"
              />
              <circle
                cx={node.cx}
                cy={node.cy}
                r={Math.max(1.5, node.size / 2.5)}
                fill="currentColor"
              />
            </g>
          ))}
        </g>

        <g>
          <circle
            data-auth-particle
            className="auth-flow-particle"
            cx="230"
            cy="260"
            r="2.5"
            fill="currentColor"
          />
          <circle
            data-auth-particle
            className="auth-flow-particle"
            cx="760"
            cy="610"
            r="2"
            fill="currentColor"
            style={{ animationDelay: "-4s" }}
          />
          <circle
            data-auth-particle
            className="auth-flow-particle"
            cx="1220"
            cy="330"
            r="3"
            fill="currentColor"
            style={{ animationDelay: "-8s" }}
          />
        </g>
      </svg>

      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,transparent_24%,var(--background)_86%)] opacity-55" />
    </div>
  );
}
