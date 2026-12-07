import { useAppState } from "@/lib/appState";
import { BAND_INFO } from "@/lib/bands";

// Small name plate. Its outline takes the calm colour of the result band once
// a song has been measured; before that it is neutral.
export function ClearSignalBanner() {
  const { result } = useAppState();
  const band = result ? BAND_INFO[result.band] : null;

  return (
    <div
      className="relative px-6 py-1.5 rounded-sm"
      style={{
        border: `1px solid ${band ? band.border : "hsl(40, 15%, 78%)"}`,
        background: "#ffffff",
      }}
      data-testid="banner-clear-signal"
    >
      <div className="relative flex items-center gap-3">
        <span
          className="font-serif text-xs tracking-[0.35em] uppercase font-bold"
          style={{ color: band ? band.color : "hsl(25, 12%, 30%)" }}
        >
          Clear Signal
        </span>
        <span style={{ color: "hsl(25, 10%, 40%)" }}>—</span>
        <span className="text-[10px] tracking-widest uppercase" style={{ color: "hsl(25, 10%, 34%)" }}>
          Repetition · Dynamics · Low-end
        </span>
      </div>
    </div>
  );
}
