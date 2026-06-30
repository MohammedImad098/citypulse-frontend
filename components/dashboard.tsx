import { IncidentMap } from "@/components/incident-map";
import { IncidentPanel } from "@/components/incident-panel";
import { StatsCards } from "@/components/stats-cards";
import { Chatbot } from "@/components/chatbot";
import { AddIncidentButton } from "@/components/add-incident-button";
import { AddIncidentModal } from "@/components/add-incident-modal";

export function Dashboard() {
	return (
		<div className="relative flex flex-1 flex-col overflow-hidden">
			<StatsCards />
			<div className="relative flex flex-1 overflow-hidden">
				<IncidentMap />

				{/* Add-incident overlay — button + tooltip, absolutely positioned on map */}
				<AddIncidentButton />

				{/* Existing panels */}
				<IncidentPanel />
				<AddIncidentModal />
				<Chatbot />
			</div>
		</div>
	);
}
