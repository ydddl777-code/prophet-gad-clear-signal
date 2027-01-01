import type { CSSProperties } from "react";
import { ArrowLeft, Home } from "lucide-react";
import { useLocation } from "wouter";
import { useAppState } from "@/lib/appState";

const BUTTON: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  height: 48,
  padding: "0 20px",
  borderRadius: 999,
  fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
  fontSize: 18,
  fontWeight: 700,
  whiteSpace: "nowrap",
  cursor: "pointer",
};

/**
 * The same bar on every inside page: Back at the top left, Home at the top
 * right. It stays in view while the page scrolls. Back does what the page
 * says; Home always shows the front page.
 */
export function PageNav({ onBack }: { onBack: () => void }) {
  const [location, navigate] = useLocation();
  const setPhase = useAppState((s) => s.setPhase);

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
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 14px",
        background: "#f4f7f1",
        borderBottom: "1px solid #cfdcc9",
        boxSizing: "border-box",
      }}
    >
      <button
        type="button"
        onClick={onBack}
        style={{ ...BUTTON, background: "#4f7a5e", color: "#ffffff", border: "none" }}
        data-testid="nav-back"
      >
        <ArrowLeft style={{ width: 24, height: 24 }} aria-hidden="true" />
        Back
      </button>
      <button
        type="button"
        onClick={goHome}
        style={{ ...BUTTON, background: "#ffffff", color: "#2f4a3a", border: "2px solid #4f7a5e" }}
        data-testid="nav-home"
      >
        <Home style={{ width: 20, height: 20 }} aria-hidden="true" />
        Home
      </button>
    </nav>
  );
}
