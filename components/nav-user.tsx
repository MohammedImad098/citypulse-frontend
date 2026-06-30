"use client";

import Link from "next/link";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { ChevronsUpDownIcon, SettingsIcon, HelpCircleIcon, BookOpenIcon } from "lucide-react";
import { useCityPulse } from "@/components/citypulse-context";

function CityPulseMark() {
	return (
		<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
			<circle cx="10" cy="10" r="10" fill="#14B8A6" />
			<circle cx="10" cy="10" r="4"  fill="#0F2D6B" />
		</svg>
	);
}

export function NavUser() {
	const { isMobile } = useSidebar();
	const { setHelpOpen, setFeedbackOpen } = useCityPulse();

	return (
		<SidebarMenu className="border-t border-sidebar-border p-2">
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={<SidebarMenuButton className="text-muted-foreground" />}
					>
						<CityPulseMark />
						<span className="font-medium text-sm text-foreground">CityPulse AI</span>
						<ChevronsUpDownIcon className="ml-auto size-3!" />
					</DropdownMenuTrigger>

					<DropdownMenuContent
						align="end"
						className="min-w-48"
						side={isMobile ? "bottom" : "right"}
						sideOffset={4}
					>
						<DropdownMenuItem render={<Link href="/settings" />}>
							<SettingsIcon />
							Settings
						</DropdownMenuItem>
						<DropdownMenuItem onClick={() => setHelpOpen(true)}>
							<HelpCircleIcon />
							Help Center
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={() => setFeedbackOpen(true)}>
							<BookOpenIcon />
							Submit Feedback
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
