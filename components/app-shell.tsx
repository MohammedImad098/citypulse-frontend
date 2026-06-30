import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { FullWidthDivider } from "@/components/full-width-divider";
import { AppHeader } from "@/components/app-header";
import { AppSidebar } from "@/components/app-sidebar";
import { CityPulseProvider } from "@/components/citypulse-context";
import { FeedbackPanel } from "@/components/feedback-panel";
import { HelpPanel } from "@/components/help-panel";

export function AppShell({ children }: { children: React.ReactNode }) {
	return (
		<CityPulseProvider>
			<div className="h-svh overflow-hidden">
				<SidebarProvider className="relative mx-auto h-full w-full">
					<FullWidthDivider className="top-14 z-60 -translate-y-px" />
					<AppSidebar />
					<SidebarInset className="overflow-hidden">
						<AppHeader />
						<div className="flex flex-1 flex-col overflow-hidden">
							{children}
						</div>
					</SidebarInset>
				</SidebarProvider>
			</div>
			{/* Global overlay panels — rendered outside SidebarProvider */}
			<FeedbackPanel />
			<HelpPanel />
		</CityPulseProvider>
	);
}
