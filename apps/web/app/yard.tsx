export default function Yard() {
  return (
    <svg
      viewBox="0 0 360 170"
      role="img"
      aria-label="Illustration of a freshly striped lawn in front of a bungalow"
      className="rounded-2xl w-full"
    >
      <rect width="360" height="170" fill="#a2dbed" />
      <circle cx="285" cy="36" r="23" fill="#ffe69a" />
      <path fill="#effbff" d="M25 38q0-10 14-10a17 17 0 0 1 33 3q13-3 15 7Z" />
      {[0, 25, 58, 91, 260, 295, 340, 360].map((x, i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={85 - (i % 3) * 11}
            r="37"
            fill={i % 2 ? "#377961" : "#58954f"}
          />
          <path d={`M${x} 68v53`} stroke="#523d2a" strokeWidth="5" />
        </g>
      ))}
      <path fill="#ffedcc" d="M69 68h201v50H69z" />
      <path fill="#344659" d="M50 73l38-38h152l43 38z" />
      <path
        fill="#edac74"
        stroke="#fff5da"
        strokeWidth="5"
        d="M140 116V69l44-42 44 42v47"
      />
      <path
        stroke="#23394c"
        strokeWidth="8"
        fill="none"
        d="M128 75l56-52 56 52"
      />
      <path fill="#9c4423" d="M172 78h24v39h-24z" />
      {[86, 110, 237].map((x) => (
        <rect
          key={x}
          x={x}
          y="81"
          width="18"
          height="24"
          fill="#416175"
          stroke="white"
          strokeWidth="3"
        />
      ))}
      <path fill="#86b842" d="M0 116h360v54H0z" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} fill="#5a9e44" d={`M${i * 60} 116h28l-97 54h-46z`} />
      ))}
      <path fill="#efdab5" d="M170 115h27l68 55h-57z" />
      {[40, 61, 86, 109, 134, 224, 244, 278, 300, 330].map((x) => (
        <circle
          key={x}
          cx={x}
          cy="111"
          r={10 + (x % 11)}
          fill={x % 3 ? "#206044" : "#408045"}
        />
      ))}
    </svg>
  );
}
