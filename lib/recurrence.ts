import type { Incident } from "@/components/citypulse-context";

export const RECURRENCE_RADIUS_M = 40;

export function haversineMeters(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6_371_000;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const a  = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeRecurrenceLabel(incident: Incident, all: Incident[]): string {
  // Prefer the DB value — only compute when absent
  if (incident.recurrence_label) return String(incident.recurrence_label);

  const nearby = all.filter(
    (o) =>
      o.id !== incident.id &&
      haversineMeters(incident.latitude, incident.longitude, o.latitude, o.longitude) <=
        RECURRENCE_RADIUS_M,
  );

  const isResolved = /^(solved|resolved)$/i.test(String(incident.status ?? ""));
  const hasSolvedNearby = !isResolved && nearby.some((n) =>
    /^(solved|resolved)$/i.test(String(n.status ?? "")),
  );

  if (hasSolvedNearby) return "Possible Recurrence";

  const count = nearby.length + 1; // include self
  if (count >= 10) return "Chronic Hotspot";
  if (count >= 4)  return "Recurring";
  if (count >= 2)  return "Repeated";
  return "Isolated";
}

export function enrichWithRecurrence(incidents: Incident[]): Incident[] {
  return incidents.map((inc) => ({
    ...inc,
    recurrence_label: computeRecurrenceLabel(inc, incidents),
  }));
}

// Derive source when the DB column doesn't exist yet
export function deriveSource(inc: Incident): string {
  if (inc.source) return String(inc.source).toLowerCase();
  if (String(inc.complaint_type ?? "").toLowerCase() === "manual report") return "manual";
  if (inc.cv_verified === true) return "jetson";
  return "311";
}
