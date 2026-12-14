import type { CosEvent } from "./types";

function escapeText(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/[,;]/g, "\\$&");
}

// iCalendar lines are limited in octets, not characters.
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "";
  let length = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (length + bytes > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += char;
    length += bytes;
  }
  return result;
}

export function calendarFile(event: CosEvent, now = new Date()) {
  // All-day DTEND is exclusive. Use UTC for calendar math regardless of host timezone.
  const end = new Date(event.endDate + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CosLounge//Events//KO",
    "BEGIN:VEVENT",
    "UID:" + encodeURIComponent(event.id) + "@coslounge",
    "DTSTAMP:" + now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"),
    "DTSTART;VALUE=DATE:" + event.startDate.replaceAll("-", ""),
    "DTEND;VALUE=DATE:" + end.toISOString().slice(0, 10).replaceAll("-", ""),
    "SUMMARY:" + escapeText(event.title),
    "LOCATION:" + escapeText(event.venue),
    "DESCRIPTION:" + escapeText(event.officialUrl),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].map(fold).join("\r\n");
}

export function downloadEvent(event: CosEvent) {
  const url = URL.createObjectURL(new Blob([calendarFile(event)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = event.startDate + "-" + event.shortName + ".ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
