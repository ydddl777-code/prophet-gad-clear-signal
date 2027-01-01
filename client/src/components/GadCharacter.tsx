import { motion } from "framer-motion";

// v2 friendly-Gad doctrine (Jul 30): the finger-raised "prophet kid" image is OUT.
// Jan 1 2027: the standard headshot, same as the landing page (the desk
// picture stays in the images folder).
const gadImg = "/images/gad-avatar.jpg";

export function GadCharacter() {
  return (
    <motion.div
      className="flex flex-col items-center gap-2"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, ease: "easeOut" }}
    >
      <div style={{ filter: "drop-shadow(0 4px 14px rgba(79,122,94,0.22))" }}>
        <img
          src={gadImg}
          alt="AI Avatar Prophet Gad"
          className="w-28 sm:w-32 md:w-36 select-none"
          style={{
            maxHeight: "24vh",
            borderRadius: "50%",
            aspectRatio: "1 / 1",
            objectFit: "cover",
            objectPosition: "center 20%",
            border: "3px solid #9bb8a3",
            background: "#ffffff",
            boxShadow: "0 6px 20px rgba(79,122,94,0.25)",
          }}
          draggable={false}
          data-testid="img-gad-character"
        />
      </div>

    </motion.div>
  );
}
