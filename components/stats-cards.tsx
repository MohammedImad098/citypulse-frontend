"use client";

import { useEffect, useState } from "react";
import { AlertCircleIcon, ZapIcon, CheckCircle2Icon, RefreshCwIcon } from "lucide-react";
import type { Incident } from "@/components/citypulse-context";
import { enrichWithRecurrence } from "@/lib/recurrence";

type Stats = {
  open: number;
  inProgress: number;
  solved: number;
  recurrence: number;
};

const CARDS = [
  {
    key: "open" as const,
    label: "Open Problems",
    icon: AlertCircleIcon,
    color: "text-blue-600",
    bg: "bg-blue-50",
    dot: "bg-blue-500",
  },
  {
    key: "inProgress" as const,
    label: "In Progress",
    icon: ZapIcon,
    color: "text-yellow-600",
    bg: "bg-yellow-50",
    dot: "bg-yellow-500",
  },
  {
    key: "solved" as const,
    label: "Solved",
    icon: CheckCircle2Icon,
    color: "text-green-600",
    bg: "bg-green-50",
    dot: "bg-green-500",
  },
  {
    key: "recurrence" as const,
    label: "Possible Recurrences",
    icon: RefreshCwIcon,
    color: "text-orange-600",
    bg: "bg-orange-50",
    dot: "bg-orange-500",
  },
] as const;

function classifyStatus(s: string | undefined | null): "open" | "inProgress" | "solved" | "recurrence" | "other" {
  const v = (s ?? "").toLowerCase().trim();
  if (!v || v === "open" || v === "unknown") return "open";
  if (v === "in progress" || v === "in_progress" || v === "assigned") return "inProgress";
  if (v === "solved" || v === "resolved") return "solved";
  if (v === "recurrence" || v === "possible recurrence") return "recurrence";
  return "other";
}

export function StatsCards() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("https://citypulse-backend-production-c721.up.railway.app/incidents")
      .then((r) => r.json())
      .then((raw: Incident[]) => {
        const incidents = Array.isArray(raw) ? raw : [];
        const enriched = enrichWithRecurrence(incidents);

        let open = 0, inProgress = 0, solved = 0, recurrence = 0;
        for (const inc of enriched) {
          const cls = classifyStatus(inc.status as string | undefined);
          if (cls === "open")             open++;
          else if (cls === "inProgress")  inProgress++;
          else if (cls === "solved")      solved++;
          else if (cls === "recurrence")  recurrence++;
          else open++; // other → open bucket
        }

        setStats({ open, inProgress, solved, recurrence });
      })
      .catch(() => {/* backend offline — keep skeleton */});
  }, []);

  return (
    <div className="grid grid-cols-4 gap-3 border-b border-border bg-background px-4 py-3">
      {CARDS.map(({ key, label, icon: Icon, color, bg }) => (
        <div
          key={key}
          className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
          style={{ transition: "border-color var(--duration-fast) var(--ease-standard)" }}
        >
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${bg}`}>
            <Icon className={`h-4 w-4 ${color}`} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="text-lg font-semibold leading-tight text-foreground">
              {stats == null ? (
                <span className="inline-block h-5 w-10 animate-pulse rounded bg-muted" />
              ) : (
                stats[key].toLocaleString()
              )}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
