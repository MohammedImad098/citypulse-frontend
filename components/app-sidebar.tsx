"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/sidebar";
import { footerNavLinks, navGroups } from "@/components/app-shared";
import { NavUser } from "@/components/nav-user";
import { useCityPulse } from "@/components/citypulse-context";

function isNavActive(url: string, pathname: string) {
	return url === "/" ? pathname === "/" : pathname.startsWith(url);
}

const PANEL_TRIGGERS: Record<string, "feedbackOpen" | "helpOpen"> = {
	"/feedback": "feedbackOpen",
	"/help":     "helpOpen",
};

const STATUS_OPTIONS = [
	{ value: "all",                 label: "All",            dot: "" },
	{ value: "open",                label: "Open",           dot: "bg-blue-500" },
	{ value: "in progress",         label: "In Progress",    dot: "bg-yellow-500" },
	{ value: "solved",              label: "Solved",         dot: "bg-green-500" },
	{ value: "possible recurrence", label: "Recurrence",     dot: "bg-orange-500" },
	{ value: "unknown",             label: "Unknown",        dot: "bg-gray-400" },
] as const;

const SOURCE_OPTIONS = [
	{ value: "all",    label: "All" },
	{ value: "311",    label: "NYC 311" },
	{ value: "jetson", label: "Jetson AI" },
	{ value: "manual", label: "Manual" },
] as const;

export function AppSidebar() {
	const pathname = usePathname();
	const {
		setFeedbackOpen,
		setHelpOpen,
		statusFilter,
		setStatusFilter,
		sourceFilter,
		setSourceFilter,
	} = useCityPulse();

	const onMapView = pathname === "/";

	function handleFooterClick(url: string) {
		if (url === "/feedback") setFeedbackOpen(true);
		else if (url === "/help") setHelpOpen(true);
	}

	return (
		<Sidebar
			className="static min-h-full *:data-[slot=sidebar-inner]:bg-sidebar *:data-[slot=sidebar-inner]:border-r *:data-[slot=sidebar-inner]:border-sidebar-border"
			collapsible="offcanvas"
			variant="sidebar"
		>
			<SidebarHeader className="relative h-14 justify-center px-4 py-0 border-b border-sidebar-border">
				<div className="flex flex-col gap-0.5">
					<span className="text-sm font-semibold tracking-tight text-foreground">
						CityPulse AI
					</span>
					<span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
						Infrastructure Intelligence
					</span>
				</div>
			</SidebarHeader>

			<SidebarContent>
				{navGroups.map((group, index) => (
					<SidebarGroup key={`sidebar-group-${index}`}>
						{group.label && (
							<SidebarGroupLabel className="font-normal">
								{group.label}
							</SidebarGroupLabel>
						)}
						<SidebarMenu>
							{group.items.map((item) => (
								<SidebarMenuItem key={item.title}>
									<SidebarMenuButton
										isActive={isNavActive(item.url, pathname)}
										tooltip={item.title}
										render={<Link href={item.url} />}
									>
										{item.icon}
										<span>{item.title}</span>
									</SidebarMenuButton>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroup>
				))}

				{/* ── Status filter — map view only ─────────────────────── */}
				{onMapView && (
					<SidebarGroup>
						<SidebarGroupLabel className="font-normal">Status</SidebarGroupLabel>
						<div className="flex flex-wrap gap-1.5 px-2 pb-2">
							{STATUS_OPTIONS.map((opt) => (
								<button
									key={opt.value}
									type="button"
									onClick={() => setStatusFilter(opt.value)}
									className={cn(
										"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium select-none",
										"transition-colors duration-150",
										statusFilter === opt.value
											? "bg-primary text-primary-foreground"
											: "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground",
									)}
								>
									{opt.dot && (
										<span className={cn("h-1.5 w-1.5 rounded-full", opt.dot)} />
									)}
									{opt.label}
								</button>
							))}
						</div>
					</SidebarGroup>
				)}

				{/* ── Source filter — map view only ─────────────────────── */}
				{onMapView && (
					<SidebarGroup>
						<SidebarGroupLabel className="font-normal">Source</SidebarGroupLabel>
						<div className="flex flex-wrap gap-1.5 px-2 pb-2">
							{SOURCE_OPTIONS.map((opt) => (
								<button
									key={opt.value}
									type="button"
									onClick={() => setSourceFilter(opt.value)}
									className={cn(
										"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium select-none",
										"transition-colors duration-150",
										sourceFilter === opt.value
											? "bg-primary text-primary-foreground"
											: "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground",
									)}
								>
									{opt.label}
								</button>
							))}
						</div>
					</SidebarGroup>
				)}
			</SidebarContent>

			<SidebarFooter className="gap-0 p-0">
				<SidebarMenu className="border-t border-sidebar-border p-2">
					{footerNavLinks.map((item) => {
					const isPanel = item.url in PANEL_TRIGGERS;
					return (
						<SidebarMenuItem key={item.title}>
							{isPanel ? (
								<SidebarMenuButton
									className="text-muted-foreground"
									size="sm"
									onClick={() => handleFooterClick(item.url)}
								>
									{item.icon}
									<span>{item.title}</span>
								</SidebarMenuButton>
							) : (
								<SidebarMenuButton
									className="text-muted-foreground"
									isActive={isNavActive(item.url, pathname)}
									size="sm"
									render={<Link href={item.url} />}
								>
									{item.icon}
									<span>{item.title}</span>
								</SidebarMenuButton>
							)}
						</SidebarMenuItem>
					);
				})}
				</SidebarMenu>
				<NavUser />
			</SidebarFooter>
		</Sidebar>
	);
}
