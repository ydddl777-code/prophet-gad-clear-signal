import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAppState } from "@/lib/appState";
import { BackButtons } from "@/components/SiteFrame";

/**
 * Every inside page: a big green Back button at each side, and Home on top.
 * Home always shows the front page.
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

  return <BackButtons onBack={onBack} onHome={goHome} />;
}
