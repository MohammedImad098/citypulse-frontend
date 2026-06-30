"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { Incident } from "@/components/citypulse-context";
import { useCityPulse } from "@/components/citypulse-context";

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildGeoJSON(incidents: Incident[], priorityColors: Record<string, string>): any {
  return {
    type: "FeatureCollection",
    features: incidents
      .filter((inc) => {
        const lat = Number(inc.latitude);
        const lng = Number(inc.longitude);
        return Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;
      })
      .map((inc) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [Number(inc.longitude), Number(inc.latitude)],
        },
        properties: {
          incident_json:    JSON.stringify(inc),
          color:            priorityColors[inc.priority_label] ?? "#6B7280",
          damage_type:      inc.damage_type      ?? "",
          priority_label:   inc.priority_label   ?? "",
          borough:          inc.borough          ?? "",
          recurrence_label: inc.recurrence_label ?? "Isolated",
        },
      })),
  };
}

function pendingPinEl(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.cursor = "move";
  el.innerHTML = `<svg width="30" height="42" viewBox="0 0 30 42">
    <path d="M15 1.5C8.1 1.5 2.5 7.1 2.5 14C2.5 24.5 15 40.5 15 40.5S27.5 24.5 27.5 14C27.5 7.1 21.9 1.5 15 1.5Z"
      fill="#0F2D6B" stroke="white" stroke-width="1.5"/>
    <circle cx="15" cy="14" r="5.5" fill="#14B8A6"/>
    <circle cx="15" cy="14" r="2.5" fill="white"/>
  </svg>`;
  return el;
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

type Props = {
  incidents: Incident[];
  priorityColors: Record<string, string>;
  center: [number, number]; // [lat, lng]
  onIncidentClick: (inc: Incident) => void;
  loading: boolean;
};

export default function IncidentMapInner({
  incidents,
  priorityColors,
  center,
  onIncidentClick,
  loading,
}: Props) {
  const containerRef     = useRef<HTMLDivElement>(null);
  const [map, setMap]    = useState<mapboxgl.Map | null>(null);
  const mapLoadedRef     = useRef(false);
  const pendingMarkerRef = useRef<mapboxgl.Marker | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hoveredIdRef     = useRef<any>(undefined);

  const incidentsRef      = useRef(incidents);
  const priorityColorsRef = useRef(priorityColors);
  useEffect(() => { incidentsRef.current      = incidents;      }, [incidents]);
  useEffect(() => { priorityColorsRef.current = priorityColors; }, [priorityColors]);

  const {
    addIncidentMode, setAddIncidentMode,
    pendingPin, setPendingPin,
    setAddFormOpen,
    shouldZoomToPin, setShouldZoomToPin,
    addFormOpen,
  } = useCityPulse();

  const addModeRef    = useRef(addIncidentMode);
  const setPinRef     = useRef(setPendingPin);
  const setOpenRef    = useRef(setAddFormOpen);
  const setAddModeRef = useRef(setAddIncidentMode);
  const onClickRef    = useRef(onIncidentClick);
  useEffect(() => { addModeRef.current    = addIncidentMode;    }, [addIncidentMode]);
  useEffect(() => { setPinRef.current     = setPendingPin;      }, [setPendingPin]);
  useEffect(() => { setOpenRef.current    = setAddFormOpen;     }, [setAddFormOpen]);
  useEffect(() => { setAddModeRef.current = setAddIncidentMode; }, [setAddIncidentMode]);
  useEffect(() => { onClickRef.current    = onIncidentClick;    }, [onIncidentClick]);

  // ── Initialize map ─────────────────────────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !mapboxgl.accessToken) return;

    const m = new mapboxgl.Map({
      container,
      style:             "mapbox://styles/mapbox/streets-v12",
      center:            [center[1], center[0]], // [lng, lat]
      zoom:              11,
      attributionControl: false,
    });

    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-left");
    m.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-right");

    const popup = new mapboxgl.Popup({
      closeButton: false, closeOnClick: false,
      offset: 12, className: "cp-popup", maxWidth: "220px",
    });

    // Resize whenever the container changes size (panel open/close etc.)
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(container);

    m.on("load", () => {
      m.resize();
      mapLoadedRef.current = true;

      m.addSource("incidents", {
        type:           "geojson",
        data:           buildGeoJSON(incidentsRef.current, priorityColorsRef.current),
        cluster:        true,
        clusterMaxZoom: 13,
        clusterRadius:  45,
        generateId:     true,
      });

      // Cluster circles
      m.addLayer({
        id: "clusters", type: "circle", source: "incidents",
        filter: ["has", "point_count"],
        paint: {
          "circle-color":  ["step", ["get", "point_count"], "#6B7280", 10, "#F97316", 50, "#DC2626"],
          "circle-radius": ["step", ["get", "point_count"], 18, 10, 24, 50, 32],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#fff",
          "circle-opacity": 0.9,
        },
      });

      // Cluster count labels
      m.addLayer({
        id: "cluster-count", type: "symbol", source: "incidents",
        filter: ["has", "point_count"],
        layout: {
          "text-field": "{point_count_abbreviated}",
          "text-size":  13,
          "text-font":  ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
          "text-allow-overlap": true,
        },
        paint: { "text-color": "#fff" },
      });

      // Individual incident circles — one layer, colored by priority
      m.addLayer({
        id: "incidents-layer", type: "circle", source: "incidents",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color":        ["get", "color"],
          "circle-radius":       ["case", ["boolean", ["feature-state", "hover"], false], 9, 7],
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#fff",
          "circle-opacity":      0.92,
        },
      });

      // Cluster click → zoom in
      m.on("click", "clusters", (e) => {
        if (!e.features?.length) return;
        const clusterId = e.features[0].properties?.cluster_id as number;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const coords = (e.features[0].geometry as any)?.coordinates;
        if (!Array.isArray(coords) || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) return;
        (m.getSource("incidents") as mapboxgl.GeoJSONSource).getClusterExpansionZoom(
          clusterId,
          (err, zoom) => {
            if (err || zoom == null) return;
            m.easeTo({ center: coords as [number, number], zoom: zoom + 0.5 });
          }
        );
      });

      // Incident click → open panel
      m.on("click", "incidents-layer", (e) => {
        if (!e.features?.length) return;
        const raw = e.features[0].properties?.incident_json;
        if (!raw) return;
        try { onClickRef.current(JSON.parse(raw)); } catch { /* skip */ }
      });

      // Hover: feature-state drives circle-radius (no DOM transform = no pin shift)
      m.on("mouseenter", "incidents-layer", (e) => {
        if (!e.features?.length) return;
        m.getCanvas().style.cursor = "pointer";
        if (hoveredIdRef.current != null) {
          m.setFeatureState({ source: "incidents", id: hoveredIdRef.current }, { hover: false });
        }
        hoveredIdRef.current = e.features[0].id;
        m.setFeatureState({ source: "incidents", id: hoveredIdRef.current }, { hover: true });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const coords = (e.features[0].geometry as any)?.coordinates as [number, number] | undefined;
        if (!coords || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) return;
        const p = e.features[0].properties!;
        try {
          popup.setLngLat(coords).setHTML(`
            <div class="cp-popup-inner">
              <div class="cp-popup-title">${esc(p.damage_type)}</div>
              <div class="cp-popup-priority" style="color:${p.color}">${esc(p.priority_label)}</div>
              <div class="cp-popup-borough">${esc(p.borough)}</div>
              <div class="cp-popup-rec">${esc(p.recurrence_label)}</div>
            </div>`).addTo(m);
        } catch { /* skip bad coords */ }
      });

      m.on("mouseleave", "incidents-layer", () => {
        m.getCanvas().style.cursor = "";
        if (hoveredIdRef.current != null) {
          m.setFeatureState({ source: "incidents", id: hoveredIdRef.current }, { hover: false });
          hoveredIdRef.current = undefined;
        }
        popup.remove();
      });

      m.on("mouseenter", "clusters", () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", "clusters", () => { m.getCanvas().style.cursor = ""; });
    });

    // Map click → place add-incident pin
    m.on("click", (e) => {
      if (!addModeRef.current) return;
      const hits = m.queryRenderedFeatures(e.point, { layers: ["incidents-layer", "clusters"] });
      if (hits.length) return;
      const { lng, lat } = e.lngLat;
      setPinRef.current({ lat, lng });
      setOpenRef.current(true);
      setAddModeRef.current(false);
    });

    setMap(m);
    return () => {
      ro.disconnect();
      m.remove();
      setMap(null);
      mapLoadedRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Crosshair cursor while in add-incident mode
  useEffect(() => {
    if (!map) return;
    map.getCanvas().style.cursor = addIncidentMode ? "crosshair" : "";
  }, [map, addIncidentMode]);

  // Fly to address-search pin
  useEffect(() => {
    if (!map || !shouldZoomToPin || !pendingPin) return;
    const { lng, lat } = pendingPin;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) { setShouldZoomToPin(false); return; }
    map.flyTo({ center: [lng, lat], zoom: 17, duration: 800 });
    setShouldZoomToPin(false);
  }, [map, shouldZoomToPin, pendingPin, setShouldZoomToPin]);

  // Draggable pending pin
  useEffect(() => {
    if (!map) return;
    if (!addFormOpen || !pendingPin) {
      pendingMarkerRef.current?.remove();
      pendingMarkerRef.current = null;
      return;
    }
    const { lng, lat } = pendingPin;
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return;
    if (pendingMarkerRef.current) {
      pendingMarkerRef.current.setLngLat([lng, lat]);
      return;
    }
    const el     = pendingPinEl();
    const marker = new mapboxgl.Marker({ element: el, draggable: true, anchor: "bottom" })
      .setLngLat([lng, lat])
      .addTo(map);
    marker.on("dragend", () => {
      const pos = marker.getLngLat();
      setPinRef.current({ lat: pos.lat, lng: pos.lng });
    });
    pendingMarkerRef.current = marker;
  }, [map, addFormOpen, pendingPin]);

  // Update GeoJSON source when incidents or colors change
  useEffect(() => {
    if (!map || !mapLoadedRef.current) return;
    (map.getSource("incidents") as mapboxgl.GeoJSONSource | undefined)
      ?.setData(buildGeoJSON(incidents, priorityColors));
  }, [map, incidents, priorityColors]);

  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0, width: "100%" }}>

      {loading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#F5F7FA]/90 backdrop-blur-sm">
          <div className="h-8 w-8 rounded-full border-2 border-[#0F2D6B] border-t-transparent animate-spin" />
          <span className="text-sm font-medium text-[#0F2D6B]/70">Loading incidents…</span>
        </div>
      )}

      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />

      <div className="absolute bottom-8 left-4 z-10 rounded-lg border border-border bg-white/95 p-3 shadow-sm backdrop-blur-sm">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Priority
        </p>
        {Object.entries(priorityColors).map(([label, color]) => (
          <div key={label} className="flex items-center gap-2 text-xs">
            <span className="inline-block h-2.5 w-2.5 rounded-full border border-black/10"
              style={{ background: color }} />
            <span className="text-foreground">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
