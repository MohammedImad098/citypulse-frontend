"use client";

import { useState } from "react";
import { XIcon, ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCityPulse } from "@/components/citypulse-context";

const FAQ_ITEMS = [
  {
    q: "What do the priority colors mean?",
    a: "Incident markers are color-coded by urgency: Red = Critical (immediate action required), Orange = High (repair within 48 h), Yellow = Medium (schedule this week), Green = Low (routine maintenance queue). Colors are determined by the AI priority score.",
  },
  {
    q: "Where does the data come from?",
    a: "Incidents are sourced from NYC 311 complaints and the Socrata Open Data API. Reports are cross-validated with computer vision analysis of street-level images. The backend refreshes data nightly via a scheduled ETL pipeline.",
  },
  {
    q: "How is the Rule-Based Priority Baseline calculated?",
    a: "The priority baseline score (0–10) is a transparent, rule-based weighted formula — not a learned model: Severity × 3 + Complaints × 0.5 + Weather Risk × 1.5 + Impact Score × 1 + Accessibility Penalty × 0.5 − Time Decay. Because the formula is explicit, coordinators can audit any score, understand exactly why an incident ranked where it did, and override when local knowledge warrants it.",
  },
  {
    q: "What is the Disparate Impact Ratio (DIR)?",
    a: "DIR measures equity in repair response times across boroughs. It equals the minimum average days-to-repair divided by each borough's average. A ratio ≥ 0.8 passes the EEOC 4/5ths rule — meaning no borough waits more than 25% longer than the fastest-served area.",
  },
  {
    q: "How does crew assignment work?",
    a: "Clicking 'Assign Crew' on a high-priority incident triggers the dispatch workflow: the system selects the nearest available DOT crew based on GPS location and workload, sends a push notification with job details, and updates the incident status to 'Assigned'.",
  },
  {
    q: "How often is data refreshed?",
    a: "Live incidents are re-fetched every time you load the Map View. Background refresh runs every 30 minutes if enabled in Settings. The priority model re-scores all open incidents daily at 2:00 AM ET after ingesting fresh 311 data.",
  },
] as const;

export function HelpPanel() {
  const { helpOpen, setHelpOpen } = useCityPulse();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  function close() { setHelpOpen(false); }

  function toggle(i: number) {
    setOpenIndex((prev) => (prev === i ? null : i));
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={[
          "fixed inset-0 z-[1100] bg-black/40 backdrop-blur-[1px]",
          helpOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        ].join(" ")}
        style={{ transition: `opacity var(--duration-base) var(--ease-standard)` }}
        onClick={close}
      />

      {/* Panel */}
      <aside
        className={[
          "fixed right-0 top-0 z-[1200] flex h-full w-[420px] flex-col",
          "border-l border-border bg-background shadow-2xl",
          helpOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        style={{ transition: `transform var(--duration-slow) var(--ease-spring)` }}
        aria-label="Help center"
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <div className="flex flex-col gap-0">
            <span className="text-sm font-semibold text-foreground">Help Center</span>
            <span className="text-[10px] text-muted-foreground">CityPulse AI · FAQ</span>
          </div>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={close}>
            <XIcon className="h-4 w-4" />
          </Button>
        </div>

        {/* FAQ list */}
        <div className="flex flex-1 flex-col overflow-y-auto divide-y divide-border">
          {FAQ_ITEMS.map((item, i) => (
            <div key={i} className="flex flex-col">
              <button
                type="button"
                onClick={() => toggle(i)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-medium text-foreground hover:bg-muted/50 transition-colors"
              >
                <span>{item.q}</span>
                <ChevronDownIcon
                  className={[
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                    openIndex === i ? "rotate-180" : "",
                  ].join(" ")}
                  style={{ transition: `transform var(--duration-base) var(--ease-standard)` }}
                />
              </button>

              <div
                className="overflow-hidden"
                style={{
                  maxHeight: openIndex === i ? "240px" : "0px",
                  transition: `max-height var(--duration-base) var(--ease-standard)`,
                }}
              >
                <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="border-t border-border px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Need more help?{" "}
            <a
              href="mailto:support@citypulse.ai"
              className="text-primary underline underline-offset-2"
            >
              Contact support
            </a>
          </p>
        </div>
      </aside>
    </>
  );
}
