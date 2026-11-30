// Single source of truth for restaurant details and booking rules (SRS FR-2, FR-7).

export const RESTAURANT = {
  name: "Café Fausse",
  addressLines: ["1234 Culinary Ave, Suite 100", "Washington, DC 20002"],
  phone: "(202) 555-4567",
  hours: [
    { days: "Monday to Saturday", time: "5:00 PM to 11:00 PM" },
    { days: "Sunday", time: "5:00 PM to 9:00 PM" },
  ],
};

// Opening and closing hour (24h) by JS weekday: 0 = Sunday.
const OPEN_HOURS = { 0: [17, 21], 1: [17, 23], 2: [17, 23], 3: [17, 23], 4: [17, 23], 5: [17, 23], 6: [17, 23] };

// ASSUMPTIONS (the SRS does not define these; adjust once decided):
export const SLOT_MINUTES = 30;               // spacing between bookable times
export const LAST_SEATING_BEFORE_CLOSE = 60;  // minutes before closing
export const MAX_GUESTS = 12;

/** Returns bookable "HH:MM" start times for a "YYYY-MM-DD" date. */
export function slotsForDate(dateStr) {
  if (!dateStr) return [];
  const day = new Date(`${dateStr}T00:00:00`).getDay();
  const [open, close] = OPEN_HOURS[day];
  const slots = [];
  for (let m = open * 60; m <= close * 60 - LAST_SEATING_BEFORE_CLOSE; m += SLOT_MINUTES) {
    slots.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return slots;
}

export function formatTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}
