// Clear Signal wave banner. Jan 1 2027: the same calm line and frame, in green.
// Used on the landing page and on the About page so both match. The earlier
// rose-and-gold version is still in the images folder.
export function WaveBanner({ maxWidth = 704 }: { maxWidth?: number }) {
  return (
    <img
      src="/images/wave-banner-green.png"
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        display: "block",
        width: "100%",
        maxWidth,
        height: "auto",
        margin: "0 auto",
      }}
    />
  );
}
