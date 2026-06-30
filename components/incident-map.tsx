"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { useCityPulse, type Incident } from "@/components/citypulse-context";
import { enrichWithRecurrence, deriveSource } from "@/lib/recurrence";

const PRIORITY_COLORS: Record<string, string> = {
  Critical: "#DC2626",
  High:     "#F97316",
  Medium:   "#EAB308",
  Low:      "#22C55E",
};

const MANUAL_PRIORITY: Incident["priority_label"] = "Low";

const NYC_CENTER: [number, number] = [40.7128, -74.006];

const MapGL = dynamic(() => import("@/components/incident-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center bg-background">
      <span className="text-sm text-muted-foreground animate-pulse">
        Loading map…
      </span>
    </div>
  ),
});

function matchesStatus(inc: Incident, filter: string): boolean {
  if (filter === "all") return true;
  const s = String(inc.status ?? "").toLowerCase().trim();
  switch (filter) {
    case "open":
      return !s || s === "open" || s === "unknown";
    case "in progress":
      return s === "in progress" || s === "in_progress" || s === "assigned";
    case "solved":
      return s === "solved" || s === "resolved";
    case "possible recurrence":
      return (
        s === "recurrence" ||
        s === "possible recurrence" ||
        String(inc.recurrence_label ?? "").toLowerCase() === "possible recurrence"
      );
    case "unknown":
      return !["open", "in progress", "in_progress", "assigned", "solved", "resolved", "possible recurrence"].includes(s);
    default:
      return true;
  }
}

function matchesSource(inc: Incident, filter: string): boolean {
  if (filter === "all") return true;
  return deriveSource(inc) === filter;
}

export function IncidentMap() {
  const {
    setSelectedIncident,
    boroughFilter,
    priorityFilter,
    statusFilter,
    sourceFilter,
    manualIncidents,
    deletedIds,
  } = useCityPulse();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);

  useEffect(() => {
    fetch("https://citypulse-backend-production-c721.up.railway.app/incidents")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: Incident[]) => setIncidents(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Enrich all fetched incidents with client-side recurrence labels (O(n²), ~fine for <5 k)
  const enriched = useMemo(() => enrichWithRecurrence(incidents), [incidents]);

  const filtered = useMemo(() => {
    const fromApi = enriched
      .filter((inc) => {
        if (deletedIds.has(inc.id)) return false;
        if (inc.latitude == null || inc.longitude == null) return false;
        if (!isFinite(inc.latitude) || !isFinite(inc.longitude)) return false;
        if (boroughFilter !== "all" && inc.borough?.toUpperCase() !== boroughFilter.toUpperCase()) return false;
        if (priorityFilter !== "all" && inc.priority_label !== priorityFilter) return false;
        if (!matchesStatus(inc, statusFilter)) return false;
        if (!matchesSource(inc, sourceFilter)) return false;
        return true;
      })
      .map((inc) => ({
        ...inc,
        priority_label: inc.priority_label ?? "Low",
      }));

    // Manual incidents always visible — enrich them together with all others for better recurrence context
    const allForRecurrence = [...enriched, ...manualIncidents];
    const fromManual: Incident[] = manualIncidents
      .filter((inc) => isFinite(inc.latitude) && isFinite(inc.longitude))
      .map((inc) => ({
        ...inc,
        priority_label: inc.priority_label ?? MANUAL_PRIORITY,
        source: "manual",
        recurrence_label: String(
          enrichWithRecurrence(allForRecurrence).find((e) => e.id === inc.id)?.recurrence_label ?? "Isolated"
        ),
      }));

    return [...fromApi, ...fromManual];
  }, [enriched, manualIncidents, deletedIds, boroughFilter, priorityFilter, statusFilter, sourceFilter]);

  return (
    <div className="relative flex flex-1 overflow-hidden">
      {error && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-background/80">
          <span className="text-sm text-destructive">
            Failed to load incidents: {error}
          </span>
        </div>
      )}
      <MapGL
        incidents={filtered}
        priorityColors={PRIORITY_COLORS}
        center={NYC_CENTER}
        onIncidentClick={setSelectedIncident}
        loading={loading}
      />
    </div>
  );
}
