"use client";

import { createContext, useContext, useState } from "react";

export type Incident = {
  id: string | number;
  damage_type: string;
  complaint_type?: string;
  description?: string;
  priority_label: "Critical" | "High" | "Medium" | "Low";
  priority_score?: number;
  borough: string;
  latitude: number;
  longitude: number;
  ai_explanation?: string;
  severity?: number;
  complaints?: number;
  weather?: number;
  impact?: number;
  accessibility?: number;
  days_unrepaired?: number;
  cv_verified?: boolean;
  status?: string;
  source?: string;
  recurrence_label?: string;
  created_at?: string;
  [key: string]: unknown;
};

export type PendingPin = { lat: number; lng: number };

type CityPulseContextType = {
  selectedIncident: Incident | null;
  setSelectedIncident: (incident: Incident | null) => void;

  boroughFilter: string;
  setBoroughFilter: (v: string) => void;
  priorityFilter: string;
  setPriorityFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  sourceFilter: string;
  setSourceFilter: (v: string) => void;

  feedbackOpen: boolean;
  setFeedbackOpen: (open: boolean) => void;
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;

  // manual pin / add-incident flow
  addFormOpen: boolean;
  setAddFormOpen: (v: boolean) => void;
  addIncidentMode: boolean;
  setAddIncidentMode: (v: boolean) => void;
  pendingPin: PendingPin | null;
  setPendingPin: (pin: PendingPin | null) => void;
  shouldZoomToPin: boolean;
  setShouldZoomToPin: (v: boolean) => void;
  manualIncidents: Incident[];
  addManualIncident: (inc: Incident) => void;
  removeManualIncident: (id: string | number) => void;
  deletedIds: Set<string | number>;
  markDeleted: (id: string | number) => void;
};

const CityPulseContext = createContext<CityPulseContextType>({
  selectedIncident: null,
  setSelectedIncident: () => {},
  boroughFilter: "all",
  setBoroughFilter: () => {},
  priorityFilter: "all",
  setPriorityFilter: () => {},
  statusFilter: "all",
  setStatusFilter: () => {},
  sourceFilter: "all",
  setSourceFilter: () => {},
  feedbackOpen: false,
  setFeedbackOpen: () => {},
  helpOpen: false,
  setHelpOpen: () => {},
  addFormOpen: false,
  setAddFormOpen: () => {},
  addIncidentMode: false,
  setAddIncidentMode: () => {},
  pendingPin: null,
  setPendingPin: () => {},
  shouldZoomToPin: false,
  setShouldZoomToPin: () => {},
  manualIncidents: [],
  addManualIncident: () => {},
  removeManualIncident: () => {},
  deletedIds: new Set(),
  markDeleted: () => {},
});

export function CityPulseProvider({ children }: { children: React.ReactNode }) {
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [boroughFilter, setBoroughFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [addIncidentMode, setAddIncidentMode] = useState(false);
  const [pendingPin, setPendingPin] = useState<PendingPin | null>(null);
  const [shouldZoomToPin, setShouldZoomToPin] = useState(false);
  const [manualIncidents, setManualIncidents] = useState<Incident[]>([]);
  const [deletedIds, setDeletedIds] = useState<Set<string | number>>(new Set());

  function addManualIncident(inc: Incident) {
    setManualIncidents((prev) => [inc, ...prev]);
  }

  function removeManualIncident(id: string | number) {
    setManualIncidents((prev) => prev.filter((inc) => inc.id !== id));
  }

  function markDeleted(id: string | number) {
    setDeletedIds((prev) => new Set(prev).add(id));
    setManualIncidents((prev) => prev.filter((inc) => inc.id !== id));
  }

  return (
    <CityPulseContext.Provider
      value={{
        selectedIncident, setSelectedIncident,
        boroughFilter, setBoroughFilter,
        priorityFilter, setPriorityFilter,
        statusFilter, setStatusFilter,
        sourceFilter, setSourceFilter,
        feedbackOpen, setFeedbackOpen,
        helpOpen, setHelpOpen,
        addFormOpen, setAddFormOpen,
        addIncidentMode, setAddIncidentMode,
        pendingPin, setPendingPin,
        shouldZoomToPin, setShouldZoomToPin,
        manualIncidents, addManualIncident, removeManualIncident,
        deletedIds, markDeleted,
      }}
    >
      {children}
    </CityPulseContext.Provider>
  );
}

export const useCityPulse = () => useContext(CityPulseContext);
