// A one-event calendar file for a booking. Times are "floating" (the restaurant's local time).

type IcsBooking = { bookingNumber: string; date: string; startTime: string; endTime: string; guests: number };

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

function stamp(date: string, hhmm: string, addDays = 0) {
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d + addDays));
  const ymd = day.toISOString().slice(0, 10).replace(/-/g, "");
  return `${ymd}T${hhmm.replace(":", "")}00`;
}

export function bookingIcs(b: IcsBooking, place: { name: string; address: string | null }): string {
  const overnight = b.endTime <= b.startTime;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Restura//Bookings//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.bookingNumber}@restura`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${stamp(b.date, b.startTime)}`,
    `DTEND:${stamp(b.date, b.endTime, overnight ? 1 : 0)}`,
    `SUMMARY:${esc(`Table for ${b.guests} at ${place.name}`)}`,
    ...(place.address ? [`LOCATION:${esc(place.address)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}
