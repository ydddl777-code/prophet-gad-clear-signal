import { useEffect } from "react";
import { useAppState } from "@/lib/appState";
import { GreetingFlow } from "@/components/GreetingFlow";
import { NameFlow } from "@/components/NameFlow";
import { GadCharacter } from "@/components/GadCharacter";
import { UploadZone } from "@/components/UploadZone";
import { ListeningState } from "@/components/ListeningState";
import { VerdictDisplay } from "@/components/VerdictDisplay";
import { ScriptureDialog } from "@/components/ScriptureDialog";
import { ControlToggles } from "@/components/ControlToggles";
import { PageNav } from "@/components/PageNav";
import { motion, AnimatePresence } from "framer-motion";

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

export default function Home() {
  const { phase, setPhase } = useAppState();
  const showMainContent = phase === "main" || phase === "listening" || phase === "result";

  // One step back. Used by the Back button on the page and by the browser's own.
  const goBack = () => {
    const now = useAppState.getState().phase;
    if (now === "name") setPhase("greeting");
    else if (now === "main") setPhase("name");
    else if (now === "listening" || now === "result") setPhase("main");
  };

  // The steps share one address, so the browser's or phone's own Back button
  // would leave the site. Past the front page we keep one extra history entry,
  // and using it up means one step back instead.
  useEffect(() => {
    const armed = !!window.history.state?.clearSignalStep;
    if (phase !== "greeting" && !armed) window.history.pushState({ clearSignalStep: true }, "");
    if (phase === "greeting" && armed) window.history.back();
  }, [phase]);

  useEffect(() => {
    const onPop = () => {
      if (window.location.pathname !== "/" || window.history.state?.clearSignalStep) return;
      goBack();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  return (
    <div className="relative min-h-screen chamber-bg" style={{ fontFamily: ARIAL }}>
      <GreetingFlow />
      <NameFlow />

      <AnimatePresence>
        {showMainContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
            className="relative z-10 flex flex-col items-center min-h-screen"
          >
            <PageNav onBack={goBack} />

            <ControlToggles />

            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="text-center mt-6 mb-1 px-4"
            >
              <p
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#4f7a5e",
                  fontFamily: ARIAL,
                }}
                data-testid="text-subheader"
              >
                Music Discernment · For All Nations
              </p>
            </motion.div>

            <div className={`flex-1 flex flex-col items-center justify-center gap-4 w-full px-4 pb-6 ${phase === "result" ? "max-w-3xl" : "max-w-lg"}`}>
              <GadCharacter />

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.8 }}
                style={{
                  fontSize: 18,
                  fontStyle: "italic",
                  textAlign: "center",
                  color: "#3a5c47",
                  fontFamily: ARIAL,
                  margin: 0,
                }}
              >
                Clear Signal measures the sound itself: repetition, dynamics and low-end.
              </motion.p>

              <AnimatePresence mode="wait">
                {phase === "main" && (
                  <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
                    <UploadZone />
                  </motion.div>
                )}
                {phase === "listening" && (
                  <motion.div key="listening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
                    <ListeningState />
                  </motion.div>
                )}
                {phase === "result" && (
                  <motion.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
                    <VerdictDisplay />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <ScriptureDialog />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
