import { useEffect } from "react";
import type { CSSProperties } from "react";
import { ArrowLeft, Home } from "lucide-react";
import { useLocation } from "wouter";
import { useAppState } from "@/lib/appState";

const BUTTON: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  justifyContent: "center",
  borderRadius: 999,
  fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
  fontWeight: 700,
  whiteSpace: "nowrap",
  cursor: "pointer",
};

/**
 * The same bar on every inside page: a big green Back button in the center,
 * easy to find for older visitors, and Home at the right. It stays in view
 * while the page scrolls. Home always shows the front page.
 */
export function PageNav({ onBack }: { onBack: () => void }) {
  const [location, navigate] = useLocation();
  const setPhase = useAppState((s) => s.setPhase);

  // Every page opens at its top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const goHome = () => {
    setPhase("greeting");
    if (location !== "/") navigate("/");
  };

  return (
    <nav
      aria-label="Page"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 80,
        width: "100%",
        height: 80,
        display: "grid",
        gridTemplateColumns: "1fr auto 1fr",
        alignItems: "center",
        padding: "0 10px",
        background: "#f4f7f1",
        borderBottom: "1px solid #cfdcc9",
        boxSizing: "border-box",
      }}
    >
      <button
        type="button"
        onClick={onBack}
        style={{
          ...BUTTON,
          gridColumn: 2,
          gap: 12,
          height: 60,
          padding: "0 36px 0 28px",
          fontSize: 26,
          background: "#4f7a5e",
          color: "#ffffff",
          border: "none",
          boxShadow: "0 4px 14px rgba(47,74,58,0.30)",
        }}
        data-testid="nav-back"
      >
        <ArrowLeft style={{ width: 36, height: 36 }} strokeWidth={3} aria-hidden="true" />
        Back
      </button>
      <button
        type="button"
        onClick={goHome}
        style={{
          ...BUTTON,
          justifySelf: "end",
          height: 48,
          padding: "0 clamp(12px, 2.5vw, 20px)",
          fontSize: 18,
          background: "#ffffff",
          color: "#2f4a3a",
          border: "2px solid #4f7a5e",
        }}
        data-testid="nav-home"
      >
        <Home className="hidden sm:block" style={{ width: 20, height: 20 }} aria-hidden="true" />
        Home
      </button>
    </nav>
  );
}
