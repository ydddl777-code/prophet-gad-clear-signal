import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  AudioWaveform,
  BookOpen,
  TriangleAlert,
  Repeat,
  Globe,
  Drum,
} from "lucide-react";
import { PageNav } from "@/components/PageNav";

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

const DEEP    = "#2f4a3a";
const MAIN    = "#4f7a5e";
const DIM     = "#3a5c47";
const BODY    = "#24382c";
const CARD_BG = "#ffffff";
const BORDER  = "#dfe8da";

const CATEGORIES = [
  {
    icon: AudioWaveform,
    title: "BPM & Frequency Profile",
    desc: "Tempo analysis against known brainwave entrainment thresholds. Safe zone: 60–100 BPM. Genre-appropriate patterns (reggae, roots, dub, bachata) are recognized and not penalized.",
  },
  {
    icon: BookOpen,
    title: "Lyrical Doctrine",
    desc: "Lyric clarity, source language, and red-flag terminology detection. Clear declaration, coherent meaning, and KJV-rooted language score high.",
  },
  {
    icon: TriangleAlert,
    title: "Trance Inducement Risk",
    desc: "Repetition patterns, monotony index, and entrainment duration. Distinguishes genre-appropriate repetition from monotonous trance induction.",
  },
  {
    icon: Repeat,
    title: "Loop & Repetition Analysis",
    desc: "Mantra-like structures that bypass conscious engagement. Measures whether repetition serves rhythm or creates dissociative saturation.",
  },
  {
    icon: Globe,
    title: "Cultural Degradation Markers",
    desc: "Historical patterns associated with civilizational decline through music. Applied equally across all cultural traditions and genres.",
  },
  {
    icon: Drum,
    title: "Rhythmic Archetype Classification",
    desc: "Genre-aware analysis that distinguishes cultural rhythm from manipulative repetition. Roots, dub, nyabinghi, and prophetic percussion are evaluated in context.",
  },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7 }}
      style={{ width: "100%", maxWidth: 680, marginLeft: "auto", marginRight: "auto" }}
    >
      <h2
        style={{
          fontFamily: ARIAL,
          fontWeight: 700,
          fontSize: 17,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: MAIN,
          margin: "0 0 14px",
          paddingBottom: 8,
          borderBottom: `1px solid ${BORDER}`,
          textAlign: "center",
        }}
      >
        {title}
      </h2>
      {children}
    </motion.section>
  );
}

// Jan 2 2027, bare bones: the two long essays and the wave picture came off
// this page. They are in this file's history, before this change.
export default function About() {
  const [, navigate] = useLocation();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f4f7f1",
        fontFamily: ARIAL,
        color: BODY,
        overflowX: "clip",
      }}
    >
      {/* Top bar */}
      <div style={{ height: 2, background: `linear-gradient(to right, transparent, ${MAIN}, transparent)` }} />

      <PageNav onBack={() => navigate("/")} />

      {/* Hero */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          padding: "24px 20px 36px",
          textAlign: "center",
        }}
      >
        <h1
          style={{
            fontFamily: ARIAL,
            fontWeight: 800,
            fontSize: "clamp(24px, 5vw, 38px)",
            background: "linear-gradient(135deg, #4f7a5e, #2f4a3a)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            color: DEEP,
                        letterSpacing: "0.04em",
            margin: 0,
            lineHeight: 1.2,
          }}
          data-testid="text-about-title"
        >
          About the Analysis
        </h1>
      </motion.header>

      {/* Content */}
      <main
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 44,
          padding: "0 20px 60px",
        }}
      >
        {/* Section 3 — cards */}
        <Section title="What We Measure">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(280px, 100%), 1fr))",
              gap: 14,
              width: "100%",
            }}
          >
            {CATEGORIES.map((cat) => (
              <motion.div
                key={cat.title}
                initial={{ opacity: 0, scale: 0.97 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                style={{
                  background: CARD_BG,
                  border: `1px solid ${BORDER}`,
                  borderTop: "3px solid #4f7a5e",
                  borderRadius: 8,
                  padding: "16px 18px",
                  boxShadow: "0 8px 28px rgba(79,122,94,0.14)",
                }}
                data-testid={`card-category-${cat.title.replace(/\s+/g, "-").toLowerCase()}`}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <cat.icon style={{ width: 18, height: 18, color: DEEP, flexShrink: 0 }} strokeWidth={1.75} />
                  <h3
                    style={{
                      fontFamily: ARIAL,
                      fontWeight: 700,
                      fontSize: 18,
                      color: DEEP,
                      margin: 0,
                      letterSpacing: "0.06em",
                    }}
                  >
                    {cat.title}
                  </h3>
                </div>
                <p style={{ fontSize: 17, lineHeight: 1.6, color: DIM, margin: 0 }}>{cat.desc}</p>
              </motion.div>
            ))}
          </div>
        </Section>

        {/* Section 4 — disclosure */}
        <Section title="Important Notice">
          <div
            style={{
              background: "#ffffff",
              border: `1px solid ${BORDER}`,
              borderLeft: "3px solid #4f7a5e",
              borderRadius: 8,
              padding: "20px 22px",
              boxShadow: "0 8px 28px rgba(79,122,94,0.12)",
            }}
          >
            <p style={{ fontSize: 17, lineHeight: 1.65, color: DIM, margin: 0 }}>
              Clear Signal is a personal discernment tool developed by Prophet Gad. Analysis results
              reflect one simple measure — harmony with heaven, music with nothing in it that offends
              or manipulates — and are provided for personal educational reference only. Clear Signal does
              not claim legal, scientific, or theological authority over any commercial music product.
              All music remains the intellectual property of its respective owners. To measure a song,
              Clear Signal sends the audio file to its own measuring server. The file is measured and
              then deleted straight away. No audio, results, personal data, or listening history is
              kept, and nothing is shared with anyone else.
            </p>
            <p
              style={{
                fontSize: 14,
                fontStyle: "italic",
                color: DEEP,
                fontWeight: 700,
                margin: "16px 0 0",
                textAlign: "center",
                letterSpacing: "0.04em",
              }}
            >
              "Prove all things; hold fast that which is good." — 1 Thessalonians 5:21
            </p>
          </div>
        </Section>
      </main>
    </div>
  );
}
