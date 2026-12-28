// Downloads made in the browser: CSV files, calendar invites and the house rules PDF.

const download = (filename, content, type) => {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const csvCell = (v) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  // Guard against spreadsheet formula injection, then quote.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** columns: [{ key, label, value?: (row) => any }] */
export const downloadCSV = (filename, columns, rows) => {
  const head = columns.map((c) => csvCell(c.label)).join(",");
  const body = rows.map((r) => columns.map((c) => csvCell(c.value ? c.value(r) : r[c.key])).join(",")).join("\n");
  download(filename.endsWith(".csv") ? filename : `${filename}.csv`, `\uFEFF${head}\n${body}`, "text/csv;charset=utf-8");
};

const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s = "") => String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

const SLOT_HOURS = { morning: 10, afternoon: 14, evening: 17 };

/** Calendar file for a viewing. Times follow the slot (10am, 2pm or 5pm, one hour). */
export const downloadViewingICS = (viewing) => {
  const day = new Date(viewing.confirmedFor || viewing.preferredDate);
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), SLOT_HOURS[viewing.timeSlot] || 10);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const place = [viewing.property?.estate, viewing.property?.county].filter(Boolean).join(", ");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Oasis Property Management//Viewings//EN",
    "BEGIN:VEVENT",
    `UID:${viewing._id}@oasis`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(`Viewing: ${viewing.property?.title || "Oasis home"}`)}`,
    `LOCATION:${icsText(place)}`,
    `DESCRIPTION:${icsText(`${viewing.managerNote ? `${viewing.managerNote}\n` : ""}Never pay before you have viewed the home. Pay only to the Paybill shown in Oasis.`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  download(`oasis-viewing-${day.toISOString().slice(0, 10)}.ics`, ics, "text/calendar;charset=utf-8");
};

export const DEFAULT_HOUSE_RULES = [
  "Rent is due on the date in your lease. Pay only to the Paybill, Till or bank account shown in Oasis, and record each payment in the app.",
  "Your deposit is held until you move out. Deductions are only for damage beyond normal wear and tear, and are listed in Oasis for you to agree or dispute.",
  "Quiet hours are 10pm to 6am. Keep music and gatherings considerate at all times.",
  "No subletting, short-stay letting or change of use without the landlord's written permission.",
  "Report repairs in Oasis as soon as you notice them. Urgent issues (no water, no power, gas or security) should also be phoned in.",
  "Do not make structural changes, repaint or drill walls without permission.",
  "Keep corridors, stairs and parking clear. Use only your allocated parking bay.",
  "Dispose of rubbish in the bins provided and follow the estate's collection days.",
  "Visitors staying longer than 7 nights must be registered with the caretaker.",
  "Give at least one month's written notice before moving out. A move-out inspection is done with you before the deposit is settled.",
];

/** House rules PDF. jsPDF is loaded only when someone downloads. */
export const downloadHouseRulesPDF = async ({ property, tenantName, unitLabel }) => {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 56;
  let y = 64;

  doc.setFillColor(14, 124, 134);
  doc.rect(0, 0, W, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(16, 24, 40);
  doc.text("House rules", M, y);
  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(90, 98, 112);
  doc.text(`${property?.title || "Oasis home"}${unitLabel ? ` · Unit ${unitLabel}` : ""}`, M, y);
  y += 16;
  const place = [property?.estate, property?.county].filter(Boolean).join(", ");
  if (place) {
    doc.text(place, M, y);
    y += 16;
  }
  if (tenantName) {
    doc.text(`Prepared for ${tenantName}`, M, y);
    y += 16;
  }
  y += 10;
  doc.setDrawColor(226, 232, 240);
  doc.line(M, y, W - M, y);
  y += 24;

  const rules = property?.houseRules?.length ? property.houseRules : DEFAULT_HOUSE_RULES;
  doc.setFontSize(11);
  doc.setTextColor(16, 24, 40);
  rules.forEach((rule, i) => {
    const lines = doc.splitTextToSize(rule, W - M * 2 - 24);
    if (y + lines.length * 15 > 780) {
      doc.addPage();
      y = 64;
    }
    doc.setFont("helvetica", "bold");
    doc.text(`${i + 1}.`, M, y);
    doc.setFont("helvetica", "normal");
    doc.text(lines, M + 24, y);
    y += lines.length * 15 + 10;
  });

  y = Math.max(y + 20, 700);
  if (y > 780) {
    doc.addPage();
    y = 700;
  }
  doc.setFontSize(9);
  doc.setTextColor(120, 128, 140);
  doc.text(
    doc.splitTextToSize(
      "Safety: Oasis never asks for payment before a viewing. Pay only to the payment details shown in your Oasis account, and report any request to pay elsewhere.",
      W - M * 2
    ),
    M,
    y
  );
  doc.text(`Downloaded from Oasis Property Management on ${new Date().toLocaleDateString("en-KE")}`, M, 812);

  const slug = (property?.title || "home").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
  doc.save(`house-rules-${slug}.pdf`);
};
