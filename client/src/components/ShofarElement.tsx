import { useAppState } from "@/lib/appState";
import { motion } from "framer-motion";

// Decorative mark. It looks the same for every result — it does not rise,
// fall or change colour with the outcome. It only pulses while a song is
// being measured.
export function ShofarElement() {
  const { phase } = useAppState();

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ opacity: 0.85 }}
      data-testid="shofar-element"
    >
      <svg
        viewBox="0 0 80 40"
        className="w-16 h-8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M8 28C8 28 12 24 20 22C28 20 36 18 44 14C52 10 58 6 64 4C68 2 72 2 74 4C76 6 74 10 70 14C66 18 60 22 52 26C44 30 36 32 28 32C20 32 14 32 10 30C8 29 8 28 8 28Z"
          fill="hsl(30, 40%, 55%)"
          stroke="hsl(30, 30%, 45%)"
          strokeWidth="1.5"
        />
        <path
          d="M74 4C76 6 78 4 78 6C78 8 76 10 74 10"
          stroke="hsl(43, 74%, 49%)"
          strokeWidth="2"
          fill="none"
          opacity={0.6}
        />
        <path
          d="M8 28C8 28 6 26 4 28C2 30 4 34 8 34C12 34 12 30 10 28L8 28Z"
          fill="hsl(30, 35%, 50%)"
          stroke="hsl(30, 25%, 40%)"
          strokeWidth="1"
        />
      </svg>

      {phase === "listening" && (
        <motion.div
          className="absolute -right-1 -top-1"
          animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <div className="w-3 h-3 rounded-full bg-amber-500/40" />
        </motion.div>
      )}
    </div>
  );
}
