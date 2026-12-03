import type { DayHours } from "@/lib/booking/working-hours";
import { zonedDateTime } from "@/lib/time";

export type Busy = { employeeId: string; start: Date; end: Date };
export type Slot = { time: string; start: Date; employeeIds: string[] };

// "YYYY-MM-DD" → ISO hafta günü (1=Pazartesi … 7=Pazar).
export function isoWeekday(day: string): number {
  const d = new Date(`${day}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function toHHMM(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

// Bir gün için boş saatler: çalışma saatleri içinde, slotMinutes aralıkla,
// işlemlerin toplam süresi kapanıştan önce bitecek şekilde; her saat için o
// aralıkta hiçbir randevusu olmayan çalışanlar listelenir. Hiç çalışanı boş
// olmayan saatler dönmez.
export function computeSlots({
  day,
  timeZone,
  hours,
  slotMinutes,
  durationMin,
  employeeIds,
  busy,
  notBefore,
}: {
  day: string;
  timeZone: string;
  hours: DayHours;
  slotMinutes: number;
  durationMin: number;
  employeeIds: string[];
  busy: Busy[];
  // Bu andan önce başlayan saatler verilmez (şimdi + en az önceden bildirim).
  notBefore: Date;
}): Slot[] {
  if (!hours || employeeIds.length === 0 || durationMin <= 0) return [];

  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  const slots: Slot[] = [];

  for (let t = open; t + durationMin <= close; t += slotMinutes) {
    const time = toHHMM(t);
    const start = zonedDateTime(day, time, timeZone);
    if (start < notBefore) continue;
    const end = new Date(start.getTime() + durationMin * 60000);

    const free = employeeIds.filter(
      (id) => !busy.some((b) => b.employeeId === id && b.start < end && b.end > start),
    );
    if (free.length) slots.push({ time, start, employeeIds: free });
  }

  return slots;
}
