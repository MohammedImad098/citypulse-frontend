"use client";

import { useState, useRef, useEffect } from "react";
import exifr from "exifr";
import {
  XIcon, MapPinIcon, CameraIcon, CheckCircle2Icon,
  SearchIcon, Loader2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useCityPulse, type Incident } from "@/components/citypulse-context";

type MapboxFeature = {
  id: string;
  place_name: string;
  center: [number, number]; // [lng, lat]
};

const DAMAGE_TYPES = ["Pothole", "Crack"] as const;

const SEVERITY_LABELS: Record<number, string> = {
  1: "Minor",
  2: "Low",
  3: "Moderate",
  4: "High",
  5: "Critical",
};

const SEVERITY_BADGE: Record<number, string> = {
  1: "bg-green-50 text-green-700 border-green-200",
  2: "bg-lime-50 text-lime-700 border-lime-200",
  3: "bg-yellow-50 text-yellow-700 border-yellow-200",
  4: "bg-orange-50 text-orange-700 border-orange-200",
  5: "bg-red-50 text-red-700 border-red-200",
};

// Upload via server-side /api/upload so service role key stays private
async function uploadPhoto(file: File): Promise<string | null> {
  try {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    if (!res.ok) return null;
    const json = await res.json();
    return (json.url as string) ?? null;
  } catch {
    return null;
  }
}

async function detectBorough(lat: number, lng: number): Promise<string> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
  if (!token) return "UNKNOWN";
  try {
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json` +
      `?access_token=${token}&types=neighborhood,locality,place&language=en`,
    );
    const json = await res.json();
    const name: string = (json.features?.[0]?.place_name ?? "").toLowerCase();
    if (name.includes("manhattan"))    return "MANHATTAN";
    if (name.includes("brooklyn"))     return "BROOKLYN";
    if (name.includes("queens"))       return "QUEENS";
    if (name.includes("bronx"))        return "BRONX";
    if (name.includes("staten island")) return "STATEN ISLAND";
    // Also scan context entries
    const ctx: Array<{ text?: string }> = json.features?.[0]?.context ?? [];
    for (const c of ctx) {
      const t = (c.text ?? "").toLowerCase();
      if (t.includes("manhattan"))    return "MANHATTAN";
      if (t.includes("brooklyn"))     return "BROOKLYN";
      if (t.includes("queens"))       return "QUEENS";
      if (t.includes("bronx"))        return "BRONX";
      if (t.includes("staten island")) return "STATEN ISLAND";
    }
    return "UNKNOWN";
  } catch {
    return "UNKNOWN";
  }
}

export function AddIncidentModal() {
  const {
    addFormOpen,
    setAddFormOpen,
    addIncidentMode,
    setAddIncidentMode,
    pendingPin,
    setPendingPin,
    setShouldZoomToPin,
    addManualIncident,
  } = useCityPulse();

  // Form state
  const [locationMode, setLocationMode] = useState<"search" | "map">("search");
  const [jetsonAI, setJetsonAI]         = useState(false);
  const [damageType, setDamageType] = useState<string>(DAMAGE_TYPES[0]);
  const [severity, setSeverity]     = useState(3);
  const [notes, setNotes]           = useState("");
  const [photo, setPhoto]           = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess]       = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Address search state
  const [searchQuery, setSearchQuery]       = useState("");
  const [suggestions, setSuggestions]       = useState<MapboxFeature[]>([]);
  const [searching, setSearching]           = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeout   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Close suggestion dropdown on outside click
  useEffect(() => {
    if (!showSuggestions) return;
    function onOutside(e: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [showSuggestions]);

  // Debounced Mapbox Geocoding search — constrained to NYC bounding box
  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    const q = e.target.value;
    setSearchQuery(q);
    setShowSuggestions(false);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    if (q.trim().length < 3) { setSuggestions([]); return; }

    searchTimeout.current = setTimeout(async () => {
      setSearching(true);
      try {
        const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
        const url =
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json` +
          `?access_token=${token}` +
          `&bbox=-74.26,40.49,-73.70,40.92` +
          `&types=address,poi,neighborhood,place` +
          `&limit=5&language=en`;
        const res  = await fetch(url);
        const data = await res.json();
        const features: MapboxFeature[] = data.features ?? [];
        setSuggestions(features);
        setShowSuggestions(features.length > 0);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  }

  function handleSelectSuggestion(feature: MapboxFeature) {
    const [lng, lat] = feature.center; // Mapbox center is [lng, lat]
    setSearchQuery(feature.place_name.split(",")[0].trim());
    setShowSuggestions(false);
    setSuggestions([]);
    setPendingPin({ lat, lng });
    setShouldZoomToPin(true);
    setAddIncidentMode(false);
  }

  function switchLocationMode(mode: "search" | "map") {
    setLocationMode(mode);
    setAddIncidentMode(mode === "map");
  }

  function resetForm() {
    setLocationMode("search");
    setDamageType(DAMAGE_TYPES[0]);
    setSeverity(3);
    setNotes("");
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    setSubmitError(null);
    setSuccess(false);
    setJetsonAI(false);
    setSearchQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function close() {
    setAddFormOpen(false);
    setAddIncidentMode(false);
    setPendingPin(null);
    setTimeout(resetForm, 400);
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));

    try {
      const gps = await exifr.gps(file);
      if (gps && isFinite(gps.latitude) && isFinite(gps.longitude)) {
        setPendingPin({ lat: gps.latitude, lng: gps.longitude });
        setShouldZoomToPin(true);
        setAddIncidentMode(false);
      }
    } catch {
      // no GPS data — user continues with address search or map click
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingPin) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      // Photo upload is non-blocking — failure doesn't cancel submit
      const imageUrl = photo ? await uploadPhoto(photo) : null;
      const borough  = await detectBorough(pendingPin.lat, pendingPin.lng);

      const payload: Record<string, unknown> = {
        latitude:       pendingPin.lat,
        longitude:      pendingPin.lng,
        damage_type:    damageType,
        severity,
        ai_explanation: notes || null,
        cv_verified:    jetsonAI,
        complaint_type: "Manual Report",
        source:         jetsonAI ? "jetson" : "manual",
        borough,
      };

      console.log("[submit] severity in state:", severity, "| source:", payload.source, "| jetsonAI:", jetsonAI);
      console.log("[submit] full payload:", JSON.stringify(payload, null, 2));

      const res = await fetch("https://citypulse-backend-production-c721.up.railway.app/incidents", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Backend ${res.status}: ${text}`);
      }

      const created: Incident = await res.json();
      addManualIncident(created);
      setSuccess(true);
      setTimeout(close, 1600);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Backdrop — hidden when user is clicking the map to place a pin */}
      <div
        className={[
          "fixed inset-0 z-[1050] bg-black/40 backdrop-blur-[1px]",
          addFormOpen && !addIncidentMode ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        ].join(" ")}
        style={{ transition: `opacity var(--duration-base) var(--ease-standard)` }}
        onClick={close}
      />

      {/* Slide-in panel — spring animation */}
      <aside
        className={[
          "fixed right-0 top-0 z-[1100] flex h-full w-[420px] flex-col",
          "border-l border-border bg-background shadow-2xl",
          addFormOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        style={{ transition: `transform var(--duration-slow) var(--ease-spring)` }}
        aria-label="Report new incident"
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14B8A6]/15">
              <MapPinIcon className="h-3.5 w-3.5 text-[#14B8A6]" />
            </div>
            <span className="text-sm font-semibold text-foreground">Report New Incident</span>
          </div>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={close}>
            <XIcon className="h-4 w-4" />
          </Button>
        </div>

        {/* Live coordinates bar */}
        <div className="flex items-center gap-2 border-b border-border bg-[#0F2D6B]/[0.04] px-4 py-2 min-h-[36px]">
          <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-[#0F2D6B]" />
          {pendingPin ? (
            <span className="font-mono text-xs text-foreground">
              {pendingPin.lat.toFixed(6)},&nbsp;{pendingPin.lng.toFixed(6)}
              <span className="ml-2 text-[11px] text-muted-foreground italic">
                drag the pin to adjust
              </span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground italic">
              No location set — search below or click the map
            </span>
          )}
        </div>

        {/* Success state */}
        {success ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#14B8A6]/15">
              <CheckCircle2Icon className="h-7 w-7 text-[#14B8A6]" />
            </div>
            <p className="text-base font-semibold text-foreground">Incident Reported!</p>
            <p className="text-sm text-muted-foreground">
              The pin has been added to the map.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">

              {/* ── Location Method Toggle ──────────────────────────── */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-foreground">Set Location</label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => switchLocationMode("search")}
                    className={[
                      "flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      locationMode === "search"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    ].join(" ")}
                  >
                    <SearchIcon className="h-3 w-3" />
                    Search Address
                  </button>
                  <button
                    type="button"
                    onClick={() => switchLocationMode("map")}
                    className={[
                      "flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      locationMode === "map"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    ].join(" ")}
                  >
                    <MapPinIcon className="h-3 w-3" />
                    Click on Map
                  </button>
                </div>

                {locationMode === "search" ? (
                  <div className="flex flex-col gap-1.5" ref={searchContainerRef}>
                    <div className="relative">
                      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      {searching && (
                        <Loader2Icon className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
                      )}
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={handleSearchChange}
                        onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                        placeholder="e.g. 5th Ave & 34th St, Manhattan"
                        autoComplete="off"
                        className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                      {showSuggestions && suggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full z-[200] mt-1 overflow-hidden rounded-md border border-border bg-background shadow-lg">
                          {suggestions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onMouseDown={(e) => { e.preventDefault(); handleSelectSuggestion(s); }}
                              className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-xs transition-colors hover:bg-muted"
                            >
                              <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F2D6B]" />
                              <span className="line-clamp-2 text-foreground">{s.place_name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Type an address to search — then drag the pin to the exact spot.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-[#0F2D6B]/30 bg-[#0F2D6B]/[0.04] px-3 py-3">
                    <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#0F2D6B]" />
                    <p className="text-xs text-foreground leading-relaxed">
                      Click anywhere on the map to place your pin, then drag it to the exact spot.
                    </p>
                  </div>
                )}
              </div>

              {/* ── Damage Type ─────────────────────────────────────── */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground">Damage Type</label>
                <select
                  value={damageType}
                  onChange={(e) => setDamageType(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {/* ── Severity Slider ──────────────────────────────────── */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground">Severity</label>
                  <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${SEVERITY_BADGE[severity]}`}>
                    {severity} — {SEVERITY_LABELS[severity]}
                  </span>
                </div>
                <input
                  type="range"
                  min={1} max={5} step={1}
                  value={severity}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    console.log("[slider] raw value:", v, "label:", SEVERITY_LABELS[v]);
                    setSeverity(v);
                  }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full"
                  style={{
                    background: `linear-gradient(to right, #22C55E 0%, #EAB308 50%, #DC2626 100%)`,
                    accentColor: ["#22C55E", "#84CC16", "#EAB308", "#F97316", "#DC2626"][severity - 1],
                  }}
                />
                <div className="flex justify-between px-0.5 text-[10px] text-muted-foreground">
                  {Object.values(SEVERITY_LABELS).map((l) => <span key={l}>{l}</span>)}
                </div>
              </div>

              <Separator />

              {/* ── Inspector Notes ──────────────────────────────────── */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground">Inspector Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Size, depth, surrounding conditions, traffic impact…"
                  rows={4}
                  className="resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {/* ── Photo ────────────────────────────────────────────── */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground">
                  Photo{" "}
                  <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                {photoPreview ? (
                  <div className="relative overflow-hidden rounded-lg border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoPreview} alt="Incident preview" className="h-44 w-full object-cover" />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="absolute right-2 top-2 h-7 bg-background/95 text-xs"
                      onClick={() => {
                        URL.revokeObjectURL(photoPreview);
                        setPhoto(null);
                        setPhotoPreview(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-7 text-muted-foreground transition-colors hover:border-[#14B8A6] hover:text-[#14B8A6]"
                  >
                    <CameraIcon className="h-6 w-6" />
                    <span className="text-xs">Take a photo or choose from library</span>
                  </button>
                )}
              </div>

              {/* ── Jetson AI toggle ─────────────────────────────────── */}
              <label className="flex cursor-pointer items-center gap-2 self-start">
                <input
                  type="checkbox"
                  checked={jetsonAI}
                  onChange={(e) => setJetsonAI(e.target.checked)}
                  className="h-3.5 w-3.5 cursor-pointer accent-[#0F2D6B]"
                />
                <span className="text-[11px] text-muted-foreground">Mark as Jetson AI source</span>
              </label>

              {/* Error */}
              {submitError && (
                <div className="rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                  {submitError}
                </div>
              )}
            </div>

            {/* Sticky footer */}
            <div className="flex shrink-0 gap-2 border-t border-border bg-background px-5 py-4">
              <Button
                type="submit"
                disabled={submitting || !pendingPin}
                className="flex-1 bg-[#0F2D6B] text-white hover:bg-[#14B8A6] disabled:opacity-50"
              >
                {submitting ? "Submitting…" : pendingPin ? "Submit Incident" : "Set a location first"}
              </Button>
              <Button type="button" variant="outline" onClick={close} disabled={submitting}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </aside>
    </>
  );
}
