"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { CheckCircleIcon, XCircleIcon, Loader2Icon } from "lucide-react";

const DEFAULT_API = "https://citypulse-backend-production-c721.up.railway.app";

type ConnectionStatus = "idle" | "checking" | "ok" | "error";

export default function SettingsPage() {
	const [apiUrl, setApiUrl]           = useState(DEFAULT_API);
	const [connStatus, setConnStatus]   = useState<ConnectionStatus>("idle");
	const [refreshInterval, setRefresh] = useState("0");
	const [saved, setSaved]             = useState(false);

	async function testConnection() {
		setConnStatus("checking");
		try {
			const r = await fetch(`${apiUrl}/`);
			setConnStatus(r.ok ? "ok" : "error");
		} catch {
			setConnStatus("error");
		}
	}

	function handleSave() {
		setSaved(true);
		setTimeout(() => setSaved(false), 2000);
	}

	return (
		<div className="flex flex-1 flex-col overflow-auto">
			<div className="mx-auto w-full max-w-2xl px-6 py-8 space-y-8">

				{/* API Configuration */}
				<section className="space-y-4">
					<div>
						<h2 className="text-base font-semibold text-foreground">API Configuration</h2>
						<p className="text-sm text-muted-foreground mt-0.5">
							Configure the FastAPI backend that serves incident data.
						</p>
					</div>
					<Separator />

					<div className="space-y-2">
						<Label htmlFor="api-url">Backend URL</Label>
						<div className="flex items-center gap-2">
							<Input
								id="api-url"
								value={apiUrl}
								onChange={(e) => { setApiUrl(e.target.value); setConnStatus("idle"); }}
								placeholder="https://citypulse-backend-production-c721.up.railway.app"
								className="font-mono text-sm"
							/>
							<Button
								variant="outline"
								size="sm"
								onClick={testConnection}
								disabled={connStatus === "checking"}
								className="shrink-0"
							>
								{connStatus === "checking" && (
									<Loader2Icon className="h-3.5 w-3.5 animate-spin" />
								)}
								Test
							</Button>
						</div>
						{connStatus === "ok" && (
							<p className="flex items-center gap-1.5 text-xs text-green-600">
								<CheckCircleIcon className="h-3.5 w-3.5" /> Connected successfully
							</p>
						)}
						{connStatus === "error" && (
							<p className="flex items-center gap-1.5 text-xs text-red-600">
								<XCircleIcon className="h-3.5 w-3.5" /> Could not reach the backend
							</p>
						)}
					</div>
				</section>

				{/* Data */}
				<section className="space-y-4">
					<div>
						<h2 className="text-base font-semibold text-foreground">Data Settings</h2>
						<p className="text-sm text-muted-foreground mt-0.5">
							Control how incident data is loaded.
						</p>
					</div>
					<Separator />

					<div className="space-y-2">
						<Label htmlFor="refresh">Auto-refresh interval</Label>
						<div className="flex items-center gap-3">
							<select
								id="refresh"
								value={refreshInterval}
								onChange={(e) => setRefresh(e.target.value)}
								className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
							>
								<option value="0">Disabled</option>
								<option value="30">Every 30 seconds</option>
								<option value="60">Every minute</option>
								<option value="300">Every 5 minutes</option>
							</select>
							<span className="text-xs text-muted-foreground">
								Applies to the Map View and all data tables.
							</span>
						</div>
					</div>
				</section>

				{/* About */}
				<section className="space-y-4">
					<div>
						<h2 className="text-base font-semibold text-foreground">About</h2>
					</div>
					<Separator />
					<dl className="space-y-3 text-sm">
						{[
							["Product",  "CityPulse AI"],
							["Version",  "1.0.0"],
							["Stack",    "Next.js 15 · FastAPI · Supabase · Leaflet"],
							["Purpose",  "Equitable infrastructure prioritization for NYC"],
						].map(([k, v]) => (
							<div key={k} className="flex items-baseline gap-4">
								<dt className="w-24 shrink-0 text-muted-foreground">{k}</dt>
								<dd className="text-foreground">{v}</dd>
							</div>
						))}
					</dl>
				</section>

				{/* Save */}
				<div className="flex items-center gap-3">
					<Button onClick={handleSave} className="w-24">
						{saved ? "Saved!" : "Save"}
					</Button>
					{saved && (
						<Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
							<CheckCircleIcon className="h-3 w-3 mr-1" />
							Settings saved
						</Badge>
					)}
				</div>
			</div>
		</div>
	);
}
