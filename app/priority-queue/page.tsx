"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Incident } from "@/components/citypulse-context";

const PRIORITY_STYLES: Record<string, string> = {
	Critical: "bg-red-50   text-red-700   border-red-200",
	High:     "bg-orange-50 text-orange-700 border-orange-200",
	Medium:   "bg-yellow-50 text-yellow-700 border-yellow-200",
	Low:      "bg-green-50  text-green-700  border-green-200",
};

function formatBorough(b: string) {
	const map: Record<string, string> = {
		BROOKLYN: "Brooklyn", MANHATTAN: "Manhattan",
		QUEENS: "Queens", BRONX: "The Bronx", "STATEN ISLAND": "Staten Island",
	};
	return map[b?.toUpperCase()] ?? b;
}

export default function PriorityQueuePage() {
	const [incidents, setIncidents] = useState<Incident[]>([]);
	const [loading, setLoading]     = useState(true);
	const [error, setError]         = useState<string | null>(null);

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

	if (loading) return (
		<div className="flex flex-1 items-center justify-center">
			<span className="text-sm text-muted-foreground animate-pulse">Loading incidents…</span>
		</div>
	);
	if (error) return (
		<div className="flex flex-1 items-center justify-center">
			<span className="text-sm text-destructive">Error: {error}</span>
		</div>
	);

	return (
		<div className="flex flex-1 flex-col overflow-hidden">
			<div className="border-b border-border bg-background px-6 py-4">
				<h2 className="text-base font-semibold text-foreground">
					{incidents.length.toLocaleString()} incidents ranked by priority score
				</h2>
				<p className="mt-0.5 text-sm text-muted-foreground">
					Higher scores indicate roads requiring urgent attention based on severity, complaints, weather risk, and community impact.
				</p>
			</div>

			<div className="flex-1 overflow-auto">
				<Table>
					<TableHeader className="sticky top-0 bg-background z-10">
						<TableRow>
							<TableHead className="w-14 text-center">#</TableHead>
							<TableHead>Borough</TableHead>
							<TableHead>Damage Type</TableHead>
							<TableHead>Priority</TableHead>
							<TableHead className="text-right">Score</TableHead>
							<TableHead className="text-right">Complaints</TableHead>
							<TableHead className="text-right">Days Unrepaired</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{incidents.map((inc, i) => (
							<TableRow key={inc.id} className="hover:bg-muted/40">
								<TableCell className="text-center text-muted-foreground text-xs font-mono">
									{i + 1}
								</TableCell>
								<TableCell className="font-medium">
									{formatBorough(inc.borough)}
								</TableCell>
								<TableCell>{inc.damage_type}</TableCell>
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
									{inc.complaints ?? "—"}
								</TableCell>
								<TableCell className="text-right text-sm">
									{inc.days_unrepaired != null ? inc.days_unrepaired : "—"}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
