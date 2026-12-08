// Clear Signal wave banner — a coloured sound-wave drawn in code (crimson to gold to green),
// matching the one on the About page. Dec 7: replaces the thin single-line banner image.
export function WaveBanner() {
  return (
    <div
      aria-hidden="true"
      style={{
        width: "100%",
        maxWidth: 704,
        margin: "0 auto",
        height: 110,
        position: "relative",
        overflow: "hidden",
        borderRadius: 8,
        background: "#ffffff",
        border: "1px solid hsl(42, 60%, 78%)",
        borderTop: "2px solid hsl(42, 95%, 45%)",
        borderBottom: "2px solid hsl(42, 95%, 45%)",
        boxShadow: "0 8px 28px rgba(184,134,11,0.16)",
      }}
    >
      <svg
        viewBox="0 0 704 110"
        preserveAspectRatio="none"
        style={{ width: "100%", height: "100%", display: "block" }}
      >
        <defs>
          <linearGradient id="cs-wave-banner" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(355,75%,42%)" stopOpacity="0.6" />
            <stop offset="40%" stopColor="hsl(352,70%,33%)" stopOpacity="0.98" />
            <stop offset="70%" stopColor="hsl(42,92%,45%)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="hsl(161,84%,28%)" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {Array.from({ length: 70 }, (_, i) => {
          const x = i * 10 + 5;
          const seed = Math.sin(i * 0.41) * Math.cos(i * 0.17) * Math.sin(i * 0.73);
          const h = 8 + Math.abs(seed) * 84;
          return (
            <rect
              key={i}
              x={x}
              y={(110 - h) / 2}
              width={4}
              height={h}
              rx={2}
              fill="url(#cs-wave-banner)"
              opacity={0.6 + Math.abs(Math.sin(i * 0.6)) * 0.4}
            />
          );
        })}
        <line x1="0" y1="55" x2="704" y2="55" stroke="hsl(42,90%,45%)" strokeWidth="0.5" strokeOpacity="0.6" />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to right, #ffffff 0%, transparent 10%, transparent 90%, #ffffff 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
