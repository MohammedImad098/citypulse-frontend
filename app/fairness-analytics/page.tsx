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

const BOROUGH_LABELS: Record<string, string> = {
	BROOKLYN: "Brooklyn", MANHATTAN: "Manhattan",
	QUEENS: "Queens", BRONX: "The Bronx", "STATEN ISLAND": "Staten Island",
};

type BoroughStats = {
	borough: string;
	label: string;
	count: number;
	avgDays: number;
	avgScore: number;
	dir: number;
	pass: boolean;
};

function calcFairness(incidents: Incident[]): BoroughStats[] {
	const groups: Record<string, { days: number[]; scores: number[] }> = {};

	for (const inc of incidents) {
		const key = inc.borough?.toUpperCase() ?? "UNKNOWN";
		if (!groups[key]) groups[key] = { days: [], scores: [] };
		if (inc.days_unrepaired != null) groups[key].days.push(Number(inc.days_unrepaired));
		if (inc.priority_score  != null) groups[key].scores.push(Number(inc.priority_score));
	}

	const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

	const stats = Object.entries(groups).map(([borough, { days, scores }]) => ({
		borough,
		label:    BOROUGH_LABELS[borough] ?? borough,
		count:    days.length + scores.length === 0 ? 0 : Math.max(days.length, scores.length),
		avgDays:  avg(days),
		avgScore: avg(scores),
		dir:      0,
		pass:     false,
	}));

	// DIR = best_avg_days / borough_avg_days (lower days = better service)
	// Reference: best-served borough (lowest avg days unrepaired)
	const validStats = stats.filter((s) => s.avgDays > 0);
	if (validStats.length === 0) return stats;

	const bestDays = Math.min(...validStats.map((s) => s.avgDays));

	return stats.map((s) => ({
		...s,
		dir:  s.avgDays > 0 ? +(bestDays / s.avgDays).toFixed(3) : 1,
		pass: s.avgDays > 0 ? bestDays / s.avgDays >= 0.8 : true,
	})).sort((a, b) => b.dir - a.dir);
}

export default function FairnessAnalyticsPage() {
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
			<span className="text-sm text-muted-foreground animate-pulse">Calculating fairness metrics…</span>
		</div>
	);
	if (error) return (
		<div className="flex flex-1 items-center justify-center">
			<span className="text-sm text-destructive">Error: {error}</span>
		</div>
	);

	const stats  = calcFairness(incidents);
	const passes = stats.filter((s) => s.pass).length;

	return (
		<div className="flex flex-1 flex-col overflow-hidden">
			{/* Explainer */}
			<div className="border-b border-border bg-background px-6 py-4">
				<h2 className="text-base font-semibold text-foreground">Disparate Impact Ratio (DIR)</h2>
				<p className="mt-1 max-w-2xl text-sm text-muted-foreground leading-relaxed">
					The DIR measures equitable infrastructure service across NYC boroughs.
					A borough's ratio is calculated as <span className="font-medium text-foreground">best average days / borough average days</span> —
					where lower days means faster repairs. A score of <span className="font-medium text-foreground">≥ 0.80</span> passes
					the 4/5ths rule (no disparate impact). Scores below 0.80 indicate that residents are waiting
					disproportionately longer for road repairs compared to the best-served borough.
				</p>
				<div className="mt-3 flex items-center gap-3 text-sm">
					<span className="text-muted-foreground">{passes} of {stats.length} boroughs pass</span>
					<Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
						≥ 0.80 PASS
					</Badge>
					<Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
						&lt; 0.80 FAIL
					</Badge>
				</div>
			</div>

			<div className="flex-1 overflow-auto px-6 py-4">
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Borough</TableHead>
							<TableHead className="text-right">Incidents</TableHead>
							<TableHead className="text-right">Avg Days Unrepaired</TableHead>
							<TableHead className="text-right">Avg Priority Score</TableHead>
							<TableHead className="text-right">DIR Score</TableHead>
							<TableHead className="text-center">Status</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{stats.map((s) => (
							<TableRow key={s.borough} className="hover:bg-muted/40">
								<TableCell className="font-medium">{s.label}</TableCell>
								<TableCell className="text-right">{s.count.toLocaleString()}</TableCell>
								<TableCell className="text-right font-mono text-sm">
									{s.avgDays > 0 ? s.avgDays.toFixed(1) : "—"}
								</TableCell>
								<TableCell className="text-right font-mono text-sm">
									{s.avgScore > 0 ? s.avgScore.toFixed(2) : "—"}
								</TableCell>
								<TableCell className="text-right font-mono text-sm font-semibold">
									{s.avgDays > 0 ? s.dir.toFixed(3) : "—"}
								</TableCell>
								<TableCell className="text-center">
									<Badge
										variant="outline"
										className={s.pass
											? "bg-green-50 text-green-700 border-green-200"
											: "bg-red-50  text-red-700  border-red-200"}
									>
										{s.pass ? "PASS" : "FAIL"}
									</Badge>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>
		</div>
	);
}
