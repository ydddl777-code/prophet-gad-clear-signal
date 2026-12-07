import { jsPDF } from "jspdf";
import type { ClearSignalResult } from "@/lib/appState";
import { BAND_INFO, RESULT_FOOTNOTE } from "@/lib/bands";

type RGB = [number, number, number];

const GOLD: RGB = [184, 155, 40];
const INK: RGB = [45, 50, 62];
const SOFT: RGB = [95, 100, 112];
const BAR: RGB = [50, 110, 133];
const TRACK: RGB = [226, 229, 234];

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
export function generateCertificate(userName: string, result: ClearSignalResult) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const left = 24;
  const right = pageWidth - 24;
  const width = right - left;
  const bottom = pageHeight - 30;
  let y = 0;

  const frame = () => {
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, "F");
    doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.setLineWidth(0.6);
    doc.rect(12, 12, pageWidth - 24, pageHeight - 24);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
    doc.text(doc.splitTextToSize(RESULT_FOOTNOTE, width), pageWidth / 2, pageHeight - 22, {
      align: "center",
    });
  };

  // Starts a new page when the next block would not fit.
  const room = (needed: number) => {
    if (y + needed > bottom) {
      doc.addPage();
      frame();
      y = 28;
    }
  };

  const heading = (text: string) => {
    room(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
    doc.text(text.toUpperCase(), left, y, { charSpace: 0.5 });
    y += 7;
  };

  frame();

  // ── Header ──────────────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.text("CLEAR SIGNAL", pageWidth / 2, 27, { align: "center", charSpace: 1 });

  doc.setFontSize(22);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text("Analysis Report", pageWidth / 2, 38, { align: "center" });

  doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]);
  doc.setLineWidth(0.3);
  doc.line(left, 43, right, 43);

  // ── Listener / song / date ──────────────────────────────────────────────
  const displayName = plain((userName || "").trim()) || "Listener";
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  y = 52;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text(`Prepared for: ${displayName}`, left, y);
  y += 6.5;
  const songLines: string[] = doc.splitTextToSize(`Song: ${plain(result.songName) || "Not named"}`, width);
  doc.text(songLines.slice(0, 2), left, y);
  y += 6.5 * Math.min(2, songLines.length);
  doc.text(`Date measured: ${today}`, left, y);
  y += 9;

  // ── Band + signal score ─────────────────────────────────────────────────
  const band = BAND_INFO[result.band];
  const score = Math.max(0, Math.min(100, Math.round(result.signalScore)));

  doc.setFillColor(band.rgb[0], band.rgb[1], band.rgb[2]);
  doc.rect(left, y, 1.6, 20, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(band.rgb[0], band.rgb[1], band.rgb[2]);
  doc.text(band.title.toUpperCase(), left + 6, y + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text(band.sentence, left + 6, y + 16);
  y += 29;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(`Signal score: ${score} out of 100`, left, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
  doc.text("A higher score means a clearer signal.", right, y, { align: "right" });
  y += 3.5;
  doc.setFillColor(TRACK[0], TRACK[1], TRACK[2]);
  doc.rect(left, y, width, 3, "F");
  if (score > 0) {
    doc.setFillColor(band.rgb[0], band.rgb[1], band.rgb[2]);
    doc.rect(left, y, (width * score) / 100, 3, "F");
  }
  y += 13;

  // ── Measurements ────────────────────────────────────────────────────────
  heading("What was measured");
  result.measures.forEach((measure) => {
    const scored = measure.score >= 0;
    const value = Math.max(0, Math.min(100, Math.round(measure.score)));
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    const detailLines: string[] = doc.splitTextToSize(plain(measure.detail), width);
    room(9 + (scored ? 5 : 0) + detailLines.length * 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(plain(measure.label), left, y);
    if (scored) {
      doc.text(`${value} out of 100`, right, y, { align: "right" });
    } else {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(11);
      doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
      doc.text("Information only", right, y, { align: "right" });
    }
    y += 3;

    if (scored) {
      doc.setFillColor(TRACK[0], TRACK[1], TRACK[2]);
      doc.rect(left, y, width, 2, "F");
      if (value > 0) {
        doc.setFillColor(BAR[0], BAR[1], BAR[2]);
        doc.rect(left, y, (width * value) / 100, 2, "F");
      }
      y += 5;
    }

    y += 2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(SOFT[0], SOFT[1], SOFT[2]);
    doc.text(detailLines, left, y);
    y += detailLines.length * 5 + 4;
  });

  // ── Flags, cautions, notes (each only when it has something in it) ──────
  const list = (title: string, items: string[]) => {
    if (!items || items.length === 0) return;
    y += 2;
    heading(title);
    items.forEach((item) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      const lines: string[] = doc.splitTextToSize(plain(item), width - 6);
      room(lines.length * 5.2 + 2);
      doc.setTextColor(INK[0], INK[1], INK[2]);
      doc.text("-", left + 1, y);
      doc.text(lines, left + 6, y);
      y += lines.length * 5.2 + 1.5;
    });
  };

  list("Flags", result.flags);
  list("Cautions", result.cautions);
  list("Notes", result.notes);

  const safeName =
    displayName.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "Listener";
  doc.save(`Clear-Signal-Analysis-Report-${safeName}.pdf`);
}
