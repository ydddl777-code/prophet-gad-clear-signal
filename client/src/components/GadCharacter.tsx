import { motion } from "framer-motion";

// v2 friendly-Gad doctrine (Jul 30): the finger-raised "prophet kid" image is OUT.
// Dec 7: one professional portrait of Prophet Gad on every screen.
const gadImg = "/images/gad-headshot.jpg";

export function GadCharacter() {
  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, ease: "easeOut" }}
    >
      <div style={{ filter: "drop-shadow(0 4px 14px rgba(184,134,11,0.22))" }}>
        <img
          src={gadImg}
          alt="Prophet Gad"
          className="w-28 sm:w-32 md:w-36 select-none"
          style={{
            maxHeight: "24vh",
            borderRadius: "50%",
            aspectRatio: "1 / 1",
            objectFit: "cover",
            objectPosition: "center 20%",
            border: "3px solid hsl(42, 90%, 45%)",
            background: "#ffffff",
            boxShadow: "0 6px 20px rgba(184,134,11,0.25)",
          }}
          draggable={false}
          data-testid="img-gad-character"
        />
      </div>

    </motion.div>
  );
}
