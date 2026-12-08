// Clear Signal wave banner — Adlai's colour sound-wave image (Dec 7), used on the
// landing page and on the About page so both match.
export function WaveBanner({ maxWidth = 704 }: { maxWidth?: number }) {
  return (
    <img
      src="/images/wave-banner.jpg"
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        display: "block",
        width: "100%",
        maxWidth,
        height: "auto",
        margin: "0 auto",
        borderRadius: 8,
        border: "2px solid hsl(42, 95%, 45%)",
        boxShadow: "0 8px 28px rgba(184,134,11,0.18)",
        background: "#000008",
      }}
    />
  );
}
