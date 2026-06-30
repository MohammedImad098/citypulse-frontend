"use client";

import { useState } from "react";
import {
  XIcon, MapPinIcon, BuildingIcon, SparklesIcon,
  ClipboardCheckIcon, UsersIcon, ZapIcon, CheckCircle2Icon, CircleIcon,
  CalendarIcon, BarChart2Icon, CloudIcon, AccessibilityIcon, ShieldCheckIcon,
  AlertCircleIcon, RefreshCwIcon, RadioIcon, Trash2Icon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useCityPulse } from "@/components/citypulse-context";
import { deriveSource } from "@/lib/recurrence";

const PRIORITY_COLORS: Record<string, string> = {
  Critical: "bg-red-50 text-red-700 border-red-200",
  High:     "bg-orange-50 text-orange-700 border-orange-200",
  Medium:   "bg-yellow-50 text-yellow-700 border-yellow-200",
  Low:      "bg-green-50 text-green-700 border-green-200",
};

const BOROUGH_LABELS: Record<string, string> = {
  BROOKLYN:        "Brooklyn",
  MANHATTAN:       "Manhattan",
  QUEENS:          "Queens",
  BRONX:           "Bronx",
  "STATEN ISLAND": "Staten Island",
};

const WORKFLOW_STEPS = [
  { key: "Reported",    icon: AlertCircleIcon   },
  { key: "Prioritized", icon: BarChart2Icon      },
  { key: "Assigned",    icon: UsersIcon          },
  { key: "In Progress", icon: ZapIcon            },
  { key: "Resolved",    icon: CheckCircle2Icon   },
] as const;

function getWorkflowStep(status?: string): number {
  const s = (status ?? "").toLowerCase();
  if (s === "solved" || s === "resolved") return 4;
  if (s.includes("progress"))  return 3;
  if (s.includes("assigned"))  return 2;
  return 1;
}

const STATUS_BADGE: Record<string, string> = {
  "open":                "bg-blue-50 text-blue-700 border-blue-200",
  "in progress":         "bg-yellow-50 text-yellow-700 border-yellow-200",
  "assigned":            "bg-yellow-50 text-yellow-700 border-yellow-200",
  "solved":              "bg-green-50 text-green-700 border-green-200",
  "resolved":            "bg-green-50 text-green-700 border-green-200",
  "possible recurrence": "bg-orange-50 text-orange-700 border-orange-200",
};

const RECURRENCE_BADGE: Record<string, string> = {
  "isolated":           "bg-gray-50 text-gray-600 border-gray-200",
  "repeated":           "bg-blue-50 text-blue-700 border-blue-200",
  "recurring":          "bg-orange-50 text-orange-700 border-orange-200",
  "chronic hotspot":    "bg-red-50 text-red-700 border-red-200",
  "possible recurrence":"bg-orange-50 text-orange-700 border-orange-200",
};

type ActionState = { label: string; done: boolean } | null;

export function IncidentPanel() {
  const { selectedIncident, setSelectedIncident, markDeleted } = useCityPulse();
  const [actionMsg, setActionMsg] = useState<ActionState>(null);
  const [deleting, setDeleting]   = useState(false);
  const open = selectedIncident !== null;

  const inc     = selectedIncident;
  const currentStep = inc ? getWorkflowStep(inc.status as string | undefined) : 1;
  const borough = inc ? (BOROUGH_LABELS[inc.borough?.toUpperCase()] ?? inc.borough) : "";

  function close() { setSelectedIncident(null); setActionMsg(null); setDeleting(false); }

  async function handleDelete() {
    if (!inc) return;
    setDeleting(true);
    console.log("[delete] id:", inc.id, "source:", inc.source, "deriveSource:", deriveSource(inc));
    try {
      const res = await fetch(
        `https://citypulse-backend-production-c721.up.railway.app/incidents/${inc.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const body = await res.text();
        console.error("[delete] backend error", res.status, body);
      } else {
        console.log("[delete] success");
      }
    } catch (err) {
      console.error("[delete] fetch failed:", err);
    }
    markDeleted(inc.id);
    close();
  }

  function triggerAction(label: string) {
    setActionMsg({ label, done: false });
    setTimeout(() => setActionMsg({ label, done: true }), 800);
    setTimeout(() => setActionMsg(null), 3000);
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={[
          "fixed inset-0 z-[900] bg-black/40 backdrop-blur-[1px]",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
        ].join(" ")}
        style={{ transition: `opacity var(--duration-base) var(--ease-standard)` }}
        onClick={close}
      />

      {/* Slide-in panel */}
      <aside
        className={[
          "fixed right-0 top-0 z-[1000] flex h-full w-[400px] flex-col",
          "border-l border-border bg-background shadow-2xl",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        style={{ transition: `transform var(--duration-slow) var(--ease-spring)` }}
        aria-label="Incident details"
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <span className="text-sm font-semibold text-foreground">Incident Details</span>
          <div className="flex items-center gap-1">
            {inc && (deriveSource(inc) === "manual" || deriveSource(inc) === "jetson") && (
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={handleDelete}
                disabled={deleting}
                title="Delete this incident"
              >
                <Trash2Icon className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={close}>
              <XIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        {inc && (
          <div className="flex flex-1 flex-col overflow-y-auto">

            {/* Title + Priority */}
            <div className="flex flex-col gap-2 px-4 pt-4 pb-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold leading-snug text-foreground">
                  {inc.damage_type}
                </h2>
                <Badge
                  variant="outline"
                  className={["shrink-0 text-[11px] font-medium", PRIORITY_COLORS[inc.priority_label] ?? ""].join(" ")}
                >
                  {inc.priority_label}
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{borough}</span>
                <span className="opacity-40">·</span>
                <span className="font-mono">
                  {Number(inc.latitude).toFixed(5)}, {Number(inc.longitude).toFixed(5)}
                </span>
              </div>
            </div>

            <Separator />

            {/* Workflow Tracker */}
            <div className="px-4 py-3">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Repair Workflow
              </p>
              <div className="relative flex items-start">
                <div className="absolute top-3 left-3 right-3 h-px bg-border" />
                {WORKFLOW_STEPS.map((step, i) => {
                  const done    = i <= currentStep;
                  const current = i === currentStep;
                  return (
                    <div key={step.key} className="relative flex flex-1 flex-col items-center gap-1">
                      <div
                        className={[
                          "z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors",
                          done
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground",
                          current ? "ring-2 ring-primary/30 ring-offset-1" : "",
                        ].join(" ")}
                      >
                        {done
                          ? <CheckCircle2Icon className="h-3 w-3" />
                          : <CircleIcon className="h-3 w-3" />}
                      </div>
                      <span
                        className={[
                          "text-center text-[9px] font-medium leading-tight",
                          done ? "text-primary" : "text-muted-foreground",
                        ].join(" ")}
                      >
                        {step.key}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <Separator />

            {/* All DB Fields */}
            <div className="flex flex-col gap-2.5 px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Incident Data
              </p>

              {/* Status + recurrence badges */}
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const statusKey = String(inc.status ?? "open").toLowerCase();
                  const recKey    = String(inc.recurrence_label ?? "Isolated").toLowerCase();
                  const statusCls = STATUS_BADGE[statusKey] ?? "bg-gray-50 text-gray-600 border-gray-200";
                  const recCls    = RECURRENCE_BADGE[recKey]  ?? "bg-gray-50 text-gray-600 border-gray-200";
                  return (
                    <>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusCls}`}>
                        {String(inc.status ?? "Open")}
                      </span>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${recCls}`}>
                        <RefreshCwIcon className="h-3 w-3" />
                        {String(inc.recurrence_label ?? "Isolated")}
                      </span>
                    </>
                  );
                })()}
              </div>

              {[
                { icon: BarChart2Icon,      label: "Priority Score",  value: inc.priority_score   != null ? Number(inc.priority_score).toFixed(2) : "—" },
                { icon: AlertCircleIcon,    label: "Severity",        value: inc.severity         != null ? `${Number(inc.severity).toFixed(1)} / 5` : "—" },
                { icon: ClipboardCheckIcon, label: "Complaints",      value: inc.complaints       != null ? String(inc.complaints) : "—" },
                { icon: CalendarIcon,       label: "Days Unrepaired", value: inc.days_unrepaired  != null ? String(inc.days_unrepaired) : "—" },
                { icon: CloudIcon,          label: "Weather Risk",    value: inc.weather          != null ? Number(inc.weather).toFixed(2) : "—" },
                { icon: ZapIcon,            label: "Impact",          value: inc.impact           != null ? `${inc.impact} / 3` : "—" },
                { icon: AccessibilityIcon,  label: "Accessibility",   value: inc.accessibility    != null ? `${inc.accessibility} / 3` : "—" },
                { icon: ShieldCheckIcon,    label: "CV Verified",     value: inc.cv_verified      != null ? (inc.cv_verified ? "Yes" : "No") : "—" },
                { icon: RadioIcon,          label: "Source",          value: String(inc.source ?? "311").toUpperCase() },
                { icon: BuildingIcon,       label: "Borough",         value: borough },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-2 text-sm">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-muted-foreground">{label}</span>
                  <span className="ml-auto font-medium text-foreground">{value}</span>
                </div>
              ))}
            </div>

            {/* AI Explanation */}
            {inc.ai_explanation && (
              <>
                <Separator />
                <div className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <SparklesIcon className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                      AI Explanation
                    </span>
                  </div>
                  <p className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm leading-relaxed text-foreground">
                    {inc.ai_explanation}
                  </p>
                </div>
              </>
            )}

            <Separator />

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 px-4 py-4">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Actions
              </p>
              {actionMsg && (
                <div
                  className={[
                    "mb-2 rounded-lg px-3 py-2 text-xs",
                    actionMsg.done
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-muted text-muted-foreground animate-pulse",
                  ].join(" ")}
                >
                  {actionMsg.done
                    ? `✓ ${actionMsg.label} — workflow updated`
                    : `Processing: ${actionMsg.label}…`}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" className="text-xs" onClick={() => triggerAction("Assign Crew")}>
                  <UsersIcon className="h-3.5 w-3.5 mr-1" /> Assign Crew
                </Button>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => triggerAction("Mark In Progress")}>
                  <ZapIcon className="h-3.5 w-3.5 mr-1" /> Mark In Progress
                </Button>
                <Button size="sm" variant="outline" className="border-green-200 text-green-700 hover:bg-green-50 text-xs" onClick={() => triggerAction("Mark Repaired")}>
                  <CheckCircle2Icon className="h-3.5 w-3.5 mr-1" /> Mark Repaired
                </Button>
                <Button size="sm" variant="ghost" className="text-xs" onClick={() => triggerAction("View History")}>
                  <ClipboardCheckIcon className="h-3.5 w-3.5 mr-1" /> View History
                </Button>
              </div>
            </div>

          </div>
        )}
      </aside>
    </>
  );
}
