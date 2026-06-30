"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useCityPulse } from "@/components/citypulse-context";

export function AddIncidentButton() {
  const {
    addFormOpen,
    setAddFormOpen,
    addIncidentMode,
    setAddIncidentMode,
    setPendingPin,
  } = useCityPulse();

  const active = addFormOpen || addIncidentMode;

  function handleClick() {
    if (active) {
      setAddFormOpen(false);
      setAddIncidentMode(false);
      setPendingPin(null);
    } else {
      setAddFormOpen(true);
      setAddIncidentMode(true); // also allow clicking the map
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={[
          "absolute top-4 right-4 z-[500] flex items-center gap-2 rounded-lg px-3 py-2",
          "text-sm font-semibold shadow-lg select-none",
          "transition-all duration-200",
          active
            ? "bg-[#14B8A6] text-white hover:bg-[#0e9e8e]"
            : "bg-[#0F2D6B] text-white hover:bg-[#14B8A6]",
        ].join(" ")}
        aria-label={active ? "Cancel adding incident" : "Add a new incident"}
      >
        {active ? (
          <>
            <XIcon className="h-4 w-4" />
            Cancel
          </>
        ) : (
          <>
            <PlusIcon className="h-4 w-4" />
            Add Incident
          </>
        )}
      </button>

      {/* Tooltip — visible only when add mode is on but form is closed */}
      <div
        className={[
          "absolute top-[60px] left-1/2 -translate-x-1/2 z-[500]",
          "flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-white",
          "bg-[#0F2D6B]/90 shadow-lg backdrop-blur-sm pointer-events-none whitespace-nowrap",
        ].join(" ")}
        style={{
          opacity:   addIncidentMode && !addFormOpen ? 1 : 0,
          transform: addIncidentMode && !addFormOpen
            ? "translateX(-50%) translateY(0)"
            : "translateX(-50%) translateY(-6px)",
          transition: `opacity var(--duration-base) var(--ease-standard),
                       transform var(--duration-slow) var(--ease-spring)`,
        }}
        aria-hidden
      >
        <span className="text-[#14B8A6] text-base">⊕</span>
        Click anywhere on the map to place a pin
      </div>
    </>
  );
}
