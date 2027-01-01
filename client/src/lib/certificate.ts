import { jsPDF } from "jspdf";
import type { ClearSignalResult } from "@/lib/appState";
import { BAND_INFO, RESULT_FOOTNOTE } from "@/lib/bands";

type RGB = [number, number, number];

const GREEN: RGB = [79, 122, 94];
const INK: RGB = [36, 56, 44];
const SOFT: RGB = [58, 92, 71];
const BAR: RGB = [79, 122, 94];
const TRACK: RGB = [223, 232, 218];

// The built-in PDF fonts only cover basic Latin, so swap the few typographic
// characters that can appear in the text for plain ones.
function plain(text: string): string {
  return String(text ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

// Printable report of one result. It prints exactly what the results screen
// shows: the band, the signal score, the measurements, and any flags,
// cautions and notes.
//
// The report is laid out on US Letter paper and is meant to fit on ONE page.
// build() lays it out at a given tightness; generateCertificate() tries the
// normal spacing first and tightens step by step only if a second page would
// otherwise be needed.
function build(userName: string, result: ClearSignalResult, k: number, fs: number): jsPDF {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const left = 22;
  const right = pageWidth - 22;
  const width = right - left;
  const bottom = pageHeight - 21;
  const g = (mm: number) => mm * k; // vertical gap
  const size = (pt: number) => doc.setFontSize(pt * fs);
  let y = 0;

  // Centres text that uses letter-spacing. (jsPDF's own centring ignores the
  // extra spacing, which pushes the line off to one side.)
  const centredSpaced = (text: string, yPos: number, charSpace: number) => {
    const w = doc.getTextWidth(text) + charSpace * (text.length - 1);
    doc.text(text, (pageWidth - w) / 2, yPos, { charSpace });
  };

  const frame = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, "F");
    doc.setDrawColor(GREEN[0], GREEN[1], GREEN[2]);
    doc.setLineWidth(0.6);
    doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
    doc.text(doc.splitTextToSize(RESULT_FOOTNOTE, width), pageWidth / 2, pageHeight - 15, {
      align: "center",
    });
  };

  // Starts a new page when the next block would not fit.
  const room = (needed: number) => {
    if (y + needed > bottom) {
      doc.addPage();
      frame();
      y = 24;
    }
  };

  const heading = (text: string) => {
    room(g(14));
    doc.setFont("helvetica", "bold");
    size(11);
    doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
    doc.text(text.toUpperCase(), left, y, { charSpace: 0.5 });
    y += Math.max(5.4, g(6));
  };

  frame();

  // ── Header ──────────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(GREEN[0], GREEN[1], GREEN[2]);
  centredSpaced("CLEAR SIGNAL", 22, 1);

  doc.setFontSize(22);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text("Analysis Report", pageWidth / 2, 32, { align: "center" });

  doc.setDrawColor(GREEN[0], GREEN[1], GREEN[2]);
  doc.setLineWidth(0.3);
  doc.line(left, 36.5, right, 36.5);

  // ── Listener / song / date ──────────────────────────────────────────────
  const displayName = plain((userName || "").trim()) || "Listener";
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  y = 44;
  doc.setFont("helvetica", "normal");
  size(12);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  const infoStep = Math.max(5.4, g(6));
  doc.text(`Prepared for: ${displayName}`, left, y);
  y += infoStep;
  const songLines: string[] = doc.splitTextToSize(`Song: ${plain(result.songName) || "Not named"}`, width);
  doc.text(songLines.slice(0, 2), left, y);
  y += infoStep * Math.min(2, songLines.length);
  doc.text(`Date measured: ${today}`, left, y);
  y += g(7);

  // ── Band + signal score ─────────────────────────────────────────────────
  const band = BAND_INFO[result.band];
  const score = Math.max(0, Math.min(100, Math.round(result.signalScore)));

  doc.setFillColor(band.rgb[0], band.rgb[1], band.rgb[2]);
  doc.rect(left, y, 1.6, 18, "F");
  doc.setFont("helvetica", "bold");
  size(22);
  doc.setTextColor(band.rgb[0], band.rgb[1], band.rgb[2]);
  doc.text(band.title.toUpperCase(), left + 6, y + 7.5);
  doc.setFont("helvetica", "normal");
  size(12);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text(band.sentence, left + 6, y + 15);
  y += 18 + g(7);

  doc.setFont("helvetica", "bold");
  size(13);
  doc.text(`Signal score: ${score} out of 100`, left, y);
  doc.setFont("helvetica", "normal");
  size(11);
  doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
  doc.text("A higher score means a clearer signal.", right, y, { align: "right" });
  y += 3.5;
  doc.setFillColor(TRACK[0], TRACK[1], TRACK[2]);
  doc.rect(left, y, width, 3, "F");
  if (score > 0) {
    doc.setFillColor(band.rgb[0], band.rgb[1], band.rgb[2]);
    doc.rect(left, y, (width * score) / 100, 3, "F");
  }
  y += 3 + g(8);

  // ── Measurements ────────────────────────────────────────────────────────
  heading("What was measured");
  const detailStep = 4.6 * fs;
  result.measures.forEach((measure) => {
    const scored = measure.score >= 0;
    const value = Math.max(0, Math.min(100, Math.round(measure.score)));
    doc.setFont("helvetica", "normal");
    size(10.5);
    const detailLines: string[] = doc.splitTextToSize(plain(measure.detail), width);
    room(8 + (scored ? 5 : 0) + detailLines.length * detailStep);

    doc.setFont("helvetica", "bold");
    size(12);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(plain(measure.label), left, y);
    if (scored) {
      doc.text(`${value} out of 100`, right, y, { align: "right" });
    } else {
      doc.setFont("helvetica", "italic");
      size(11);
      doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
      doc.text("Information only", right, y, { align: "right" });
    }
    y += 2.6;

    if (scored) {
      doc.setFillColor(TRACK[0], TRACK[1], TRACK[2]);
      doc.rect(left, y, width, 2, "F");
      if (value > 0) {
        doc.setFillColor(BAR[0], BAR[1], BAR[2]);
        doc.rect(left, y, (width * value) / 100, 2, "F");
      }
      y += 4.6;
    }

    y += 2;
    doc.setFont("helvetica", "normal");
    size(10.5);
    doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
    doc.text(detailLines, left, y);
    y += detailLines.length * detailStep + g(3);
  });

  // ── Flags, cautions, notes (each only when it has something in it) ──────
  const itemStep = 4.9 * fs;
  const list = (title: string, items: string[]) => {
    if (!items || items.length === 0) return;
    y += g(2);
    heading(title);
    items.forEach((item) => {
      doc.setFont("helvetica", "normal");
      size(11);
      const lines: string[] = doc.splitTextToSize(plain(item), width - 6);
      room(lines.length * itemStep);
      doc.setTextColor(INK[0], INK[1], INK[2]);
      doc.text("-", left + 1, y);
      doc.text(lines, left + 6, y);
      y += lines.length * itemStep + g(1.2);
    });
  };

  list("Flags", result.flags);
  list("Cautions", result.cautions);
  list("Notes", result.notes);

  return doc;
}

export function generateCertificate(userName: string, result: ClearSignalResult) {
  // Normal spacing first; tighten only as far as needed to stay on one page.
  const steps: Array<[number, number]> = [
    [1, 1],
    [0.93, 1],
    [0.86, 1],
    [0.8, 0.97],
    [0.74, 0.95],
    [0.68, 0.92],
    [0.6, 0.88],
  ];
  let doc = build(userName, result, steps[0][0], steps[0][1]);
  for (let i = 1; i < steps.length && doc.getNumberOfPages() > 1; i++) {
    doc = build(userName, result, steps[i][0], steps[i][1]);
  }

  const displayName = plain((userName || "").trim()) || "Listener";
  const safeName =
    displayName.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "Listener";
  doc.save(`Clear-Signal-Analysis-Report-${safeName}.pdf`);
}
