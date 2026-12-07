import type { Band } from "@/lib/appState";

// How each of the three result bands is shown. The words are plain and the
// colours are calm on purpose: a band reports what was measured in the sound.
// It is not a judgement of the artist or the message.
export type BandInfo = {
  title: string;
  sentence: string;
  color: string; // text and accents
  tint: string; // soft panel background
  border: string;
  rgb: [number, number, number]; // same colour for the printable report
};

export const BAND_INFO: Record<Band, BandInfo> = {
  CLEAR: {
    title: "Clear",
    sentence: "Nothing in the measurements stands out.",
    color: "hsl(161, 70%, 24%)",
    tint: "hsl(152, 45%, 96%)",
    border: "hsl(158, 45%, 62%)",
    rgb: [18, 104, 75],
  },
  "WORTH ATTENTION": {
    title: "Worth attention",
    sentence: "One or two measurements stand out. They are listed below.",
    color: "hsl(32, 80%, 30%)",
    tint: "hsl(42, 85%, 95%)",
    border: "hsl(40, 70%, 62%)",
    rgb: [138, 84, 15],
  },
  "SEVERAL FLAGS": {
    title: "Several flags",
    sentence: "Several measurements stand out. They are listed below.",
    color: "hsl(355, 42%, 38%)",
    tint: "hsl(355, 45%, 96.5%)",
    border: "hsl(355, 35%, 74%)",
    rgb: [138, 56, 63],
  },
};

export const RESULT_FOOTNOTE =
  "These are measurements of the sound itself. They are not a judgement of the artist or the message.";
