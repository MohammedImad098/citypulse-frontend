"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useCityPulse } from "@/components/citypulse-context";

const BOROUGHS = ["Manhattan", "Brooklyn", "Queens", "The Bronx", "Staten Island"];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];

const PAGE_TITLES: Record<string, string> = {
	"/":                   "Map View",
	"/priority-queue":     "Priority Queue",
	"/fairness-analytics": "Fairness Analytics",
	"/incident-reports":   "Incident Reports",
	"/settings":           "Settings",
};

export function AppHeader() {
	const pathname = usePathname();
	const { boroughFilter, setBoroughFilter, priorityFilter, setPriorityFilter } =
		useCityPulse();

	const title = PAGE_TITLES[pathname] ?? "CityPulse AI";
	const showFilters = pathname === "/";

	return (
		<header
			className={cn(
				"sticky top-0 z-[100] flex h-14 shrink-0 items-center justify-between gap-2",
				"relative border-b border-border bg-background px-4 md:px-6"
			)}
		>
			<div className="flex items-center gap-2">
				<SidebarTrigger className="md:hidden" />
				<Separator
					className="mr-2 data-[orientation=vertical]:h-4 md:hidden"
					orientation="vertical"
				/>
				<span className="text-sm font-semibold text-foreground">{title}</span>
			</div>

			{showFilters && (
				<div className="flex items-center gap-2">
					<Select
						value={boroughFilter}
						onValueChange={(v) => setBoroughFilter(v ?? "all")}
					>
						<SelectTrigger
							className="h-8 w-[140px] text-xs transition-colors duration-150"
							aria-label="Filter by borough"
						>
							<SelectValue placeholder="Borough" />
						</SelectTrigger>
						<SelectContent className="animate-in fade-in-0 slide-in-from-top-1 duration-[--duration-base]">
							<SelectItem value="all">All Boroughs</SelectItem>
							{BOROUGHS.map((b) => (
								<SelectItem key={b} value={b}>{b}</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={priorityFilter}
						onValueChange={(v) => setPriorityFilter(v ?? "all")}
					>
						<SelectTrigger
							className="h-8 w-[130px] text-xs transition-colors duration-150"
							aria-label="Filter by priority"
						>
							<SelectValue placeholder="Priority" />
						</SelectTrigger>
						<SelectContent className="animate-in fade-in-0 slide-in-from-top-1 duration-[--duration-base]">
							<SelectItem value="all">All Priorities</SelectItem>
							{PRIORITIES.map((p) => (
								<SelectItem key={p} value={p}>{p}</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			)}
		</header>
	);
}
