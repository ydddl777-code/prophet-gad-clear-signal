// Clear Signal wave banner. Dec 8: back to the calm rose-coloured line in its
// gold frame (the multi-colour image read as a blotch at page width). Used on
// the landing page and on the About page so both match.
export function WaveBanner({ maxWidth = 704 }: { maxWidth?: number }) {
  return (
    <img
      src="/images/wave-banner.png"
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
