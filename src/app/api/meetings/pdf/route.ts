import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prisma";
import { DAYS_EN, formatTime12h, formatTimezoneLabel } from "@/lib/i18n";
import { normalizeZoomJoinUrl } from "@/lib/zoom";
import { publicListingWhere } from "@/lib/listings";

export async function GET() {
  const meetings = await prisma.meeting.findMany({
    where: publicListingWhere(),
    orderBy: [{ city: "asc" }, { dayOfWeek: "asc" }, { time24: "asc" }],
  });

  const contacts = await prisma.helplineContact.findMany({
    where: { ...publicListingWhere(), showPhonePublic: true },
    orderBy: { sortOrder: "asc" },
  });

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(18).text("Alcoholics Anonymous — Indonesia Meeting List", { align: "left" });
    doc
      .fontSize(10)
      .fillColor("#475569")
      .text(`Generated ${new Date().toISOString().slice(0, 10)} • https://aa-indonesia.org`)
      .moveDown(1);

    doc.fillColor("#0f172a");
    let currentCity = "";

    for (const m of meetings) {
      if (m.city !== currentCity) {
        currentCity = m.city;
        doc.moveDown(0.5);
        doc
          .fontSize(13)
          .fillColor("#1d4ed8")
          .text(currentCity.toUpperCase(), { underline: true })
          .moveDown(0.3);
      }

      const day = DAYS_EN[m.dayOfWeek] ?? "";
      const time = `${m.time24} (${formatTime12h(m.time24)}) ${formatTimezoneLabel(m.timezone)}`;
      doc
        .fontSize(11)
        .fillColor("#0f172a")
        .text(`${day} • ${time} — ${m.title} [${m.format} / ${m.accessType}]`);

      if (m.isPaused) {
        doc
          .fontSize(9)
          .fillColor("#b91c1c")
          .text(`   PAUSED: ${m.pauseReason || "Temporarily paused"}`);
      }
      if (m.venueName || m.address) {
        doc
          .fontSize(9)
          .fillColor("#334155")
          .text(`   Location: ${[m.venueName, m.address].filter(Boolean).join(", ")}`);
      }
      if (m.entryNotes) {
        doc.fontSize(9).fillColor("#475569").text(`   Note: ${m.entryNotes}`);
      }
      const normalizedZoom = normalizeZoomJoinUrl(m.zoomUrl, m.zoomMeetingId);
      if (normalizedZoom) {
        doc
          .fontSize(9)
          .fillColor("#1d4ed8")
          .text(
            `   Zoom: ${normalizedZoom}${m.zoomMeetingId ? ` (ID: ${m.zoomMeetingId})` : ""}${
              m.zoomPasscode ? ` (Pass: ${m.zoomPasscode})` : ""
            }`
          );
      }
      if (m.contactNote) {
        doc.fontSize(9).fillColor("#475569").text(`   Contact: ${m.contactNote}`);
      }
      doc.moveDown(0.35);
    }

    doc.moveDown(0.8);
    doc.fontSize(13).fillColor("#1d4ed8").text("HELPLINE CONTACTS", { underline: true }).moveDown(0.3);
    for (const c of contacts) {
      doc
        .fontSize(10)
        .fillColor("#0f172a")
        .text(
          `${c.region.toUpperCase()} — ${c.firstName}: ${c.phone || c.email || ""} (${c.languages})`
        );
    }

    doc.end();
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="aa-indonesia-meetings.pdf"',
    },
  });
}
