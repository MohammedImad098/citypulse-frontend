"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { SearchIcon } from "lucide-react";
import type { Incident } from "@/components/citypulse-context";

const PRIORITY_STYLES: Record<string, string> = {
	Critical: "bg-red-50    text-red-700    border-red-200",
	High:     "bg-orange-50  text-orange-700  border-orange-200",
	Medium:   "bg-yellow-50  text-yellow-700  border-yellow-200",
	Low:      "bg-green-50   text-green-700   border-green-200",
};

const BOROUGH_LABELS: Record<string, string> = {
	BROOKLYN: "Brooklyn", MANHATTAN: "Manhattan",
	QUEENS: "Queens", BRONX: "The Bronx", "STATEN ISLAND": "Staten Island",
};

function formatBorough(b: string) {
	return BOROUGH_LABELS[b?.toUpperCase()] ?? b;
}

const PRIORITIES = ["Critical", "High", "Medium", "Low"];

export default function IncidentReportsPage() {
	const [incidents, setIncidents] = useState<Incident[]>([]);
	const [loading, setLoading]     = useState(true);
	const [error, setError]         = useState<string | null>(null);
	const [search, setSearch]       = useState("");
	const [priority, setPriority]   = useState("all");

	useEffect(() => {
		fetch("https://citypulse-backend-production-c721.up.railway.app/incidents")
			.then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
			.then((data: Incident[]) => {
				const uniqueIncidents = Array.from(new Map(data.map(inc => [inc.id, inc])).values());
				setIncidents(uniqueIncidents);
			})
			.catch((e) => setError(e.message))
			.finally(() => setLoading(false));
	}, []);

	const filtered = useMemo(() => {
		const q = search.trim().toLowerCase();
		return incidents.filter((inc) => {
			if (priority !== "all" && inc.priority_label !== priority) return false;
			if (!q) return true;
			return (
				inc.damage_type?.toLowerCase().includes(q) ||
				inc.borough?.toLowerCase().includes(q) ||
				formatBorough(inc.borough).toLowerCase().includes(q) ||
				inc.ai_explanation?.toLowerCase().includes(q)
			);
		});
	}, [incidents, search, priority]);

	if (loading) return (
		<div className="flex flex-1 items-center justify-center">
			<span className="text-sm text-muted-foreground animate-pulse">Loading incident reports…</span>
		</div>
	);
	if (error) return (
		<div className="flex flex-1 items-center justify-center">
			<span className="text-sm text-destructive">Error: {error}</span>
		</div>
	);

	return (
		<div className="flex flex-1 flex-col overflow-hidden">
			{/* Toolbar */}
			<div className="flex items-center gap-3 border-b border-border bg-background px-6 py-3">
				<div className="relative flex-1 max-w-sm">
					<SearchIcon className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
					<Input
						className="pl-8 h-8 text-sm"
						placeholder="Search by type, borough, or explanation…"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
				</div>
				<Select value={priority} onValueChange={(v) => setPriority(v ?? "all")}>
					<SelectTrigger className="h-8 w-[130px] text-xs">
						<SelectValue placeholder="Priority" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Priorities</SelectItem>
						{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
					</SelectContent>
				</Select>
				<span className="text-xs text-muted-foreground ml-auto whitespace-nowrap">
					{filtered.length.toLocaleString()} of {incidents.length.toLocaleString()} incidents
				</span>
			</div>

			{/* Table */}
			<div className="flex-1 overflow-auto">
				<Table>
					<TableHeader className="sticky top-0 bg-background z-10">
						<TableRow>
							<TableHead>Damage Type</TableHead>
							<TableHead>Borough</TableHead>
							<TableHead>Priority</TableHead>
							<TableHead className="text-right">Score</TableHead>
							<TableHead className="text-right">Severity</TableHead>
							<TableHead className="text-right">Days</TableHead>
							<TableHead className="max-w-xs">AI Explanation</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{filtered.map((inc) => (
							<TableRow key={inc.id} className="hover:bg-muted/40 align-top">
								<TableCell className="font-medium">{inc.damage_type}</TableCell>
								<TableCell>{formatBorough(inc.borough)}</TableCell>
								<TableCell>
									<Badge
										variant="outline"
										className={`text-[11px] font-medium ${PRIORITY_STYLES[inc.priority_label] ?? ""}`}
									>
										{inc.priority_label}
									</Badge>
								</TableCell>
								<TableCell className="text-right font-mono text-sm">
									{Number(inc.priority_score ?? 0).toFixed(2)}
								</TableCell>
								<TableCell className="text-right text-sm">
									{inc.severity != null ? Number(inc.severity).toFixed(1) : "—"}
								</TableCell>
								<TableCell className="text-right text-sm">
									{inc.days_unrepaired ?? "—"}
								</TableCell>
								<TableCell className="text-xs text-muted-foreground max-w-xs">
									{inc.ai_explanation ?? "—"}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
