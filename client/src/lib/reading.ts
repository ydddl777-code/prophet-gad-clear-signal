import type { ClearSignalResult } from "@/lib/appState";
import { BAND_INFO } from "@/lib/bands";

// Prophet Gad's reading of a result, in plain words. It is built only from
// the measurements on the screen: it says which part scored highest, which
// scored lowest, and what each of those means. It is shown on the results
// screen and spoken aloud, so the two always match.

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function meaning(label: string, score: number): string {
  const l = label.toLowerCase();
  if (l.startsWith("repetition")) {
    if (score >= 80) return "the sound keeps changing from start to finish";
    if (score >= 50) return "parts of the song repeat with little change";
    return "long stretches repeat with almost no change";
  }
  if (l.startsWith("dynamic")) {
    if (score >= 70) return "the loudness rises and falls naturally";
    if (score >= 40) return "the loudness stays fairly even";
    return "the loudness is nearly flat from start to finish";
  }
  if (l.startsWith("low-end")) {
    if (score >= 70) return "the deep bass is in balance";
    if (score >= 40) return "there is a noticeable amount of deep bass";
    return "deep bass makes up a large share of the sound";
  }
  return "";
}

function spoken(label: string): string {
  const l = label.replace(/\s*\(.*\)\s*/, "").toLowerCase();
  return l.startsWith("low-end") ? "the low end" : l;
}

export function gadReading(result: ClearSignalResult, userName: string): string[] {
  const band = BAND_INFO[result.band];
  const score = clamp(result.signalScore);
  const name = (userName || "").trim();
  const lines: string[] = [];

  lines.push(
    `${name ? name + ", the" : "The"} result is ${band.title}, with a signal score of ${score} out of 100.`,
  );

  const scored = result.measures
    .filter((m) => m.score >= 0)
    .map((m) => ({ label: m.label, score: clamp(m.score) }))
    .sort((a, b) => b.score - a.score);

  if (scored.length >= 2) {
    const top = scored[0];
    const low = scored[scored.length - 1];
    const topWhy = meaning(top.label, top.score);
    const lowWhy = meaning(low.label, low.score);
    lines.push(
      `The strongest part is ${spoken(top.label)}, at ${top.score}${topWhy ? ": " + topWhy : ""}.`,
    );
    if (low.score < top.score) {
      lines.push(
        `The lowest part is ${spoken(low.label)}, at ${low.score}${lowWhy ? ": " + lowWhy : ""}.`,
      );
    }
  }

  const flags = result.flags.length;
  const cautions = result.cautions.length;
  if (flags > 0) {
    lines.push(
      flags === 1
        ? "One measurement stands out. It is listed under Flags."
        : `${flags} measurements stand out. They are listed under Flags.`,
    );
  } else if (cautions > 0) {
    lines.push(
      cautions === 1
        ? "Nothing is flagged. One point is worth noting, listed under Cautions."
        : `Nothing is flagged. ${cautions} points are worth noting, listed under Cautions.`,
    );
  } else {
    lines.push("Nothing in the measurements stands out.");
  }

  lines.push("These are measurements of the sound. What you do with them is your choice.");
  return lines;
}
