import { MapIcon, ListOrderedIcon, ScaleIcon, FileTextIcon, SettingsIcon, SendIcon, HelpCircleIcon } from "lucide-react";

export type SidebarNavItem = {
	title: string;
	url: string;
	icon: React.ReactNode;
};

export type SidebarNavGroup = {
	label?: string;
	items: SidebarNavItem[];
};

export const navGroups: SidebarNavGroup[] = [
	{
		items: [
			{ title: "Map View",           url: "/",                   icon: <MapIcon /> },
			{ title: "Priority Queue",     url: "/priority-queue",     icon: <ListOrderedIcon /> },
			{ title: "Fairness Analytics", url: "/fairness-analytics", icon: <ScaleIcon /> },
			{ title: "Incident Reports",   url: "/incident-reports",   icon: <FileTextIcon /> },
			{ title: "Settings",           url: "/settings",           icon: <SettingsIcon /> },
		],
	},
];

export const footerNavLinks: SidebarNavItem[] = [
	{ title: "Feedback",    url: "/feedback", icon: <SendIcon data-icon="inline-start" /> },
	{ title: "Help Center", url: "/help",     icon: <HelpCircleIcon /> },
];
