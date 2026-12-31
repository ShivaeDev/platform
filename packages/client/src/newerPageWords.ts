import type { NewerPage } from "@shivaedev/contract/newerPage.ts";

interface Words {
	readonly action: string;
	readonly failed: string;
	readonly ready: string;
}

export const newerPageWords: Readonly<Record<NewerPage["by"], Words>> = {
	download: { action: "Update", failed: "This app is out of date. Update it to go on.", ready: "A new version is in the store." },
	install: { action: "Restart", failed: "This app is out of date. Restart it to go on.", ready: "A new version is ready." },
	reload: { action: "Reload", failed: "This page is out of date. Reload it to go on.", ready: "A new version is ready." },
	restart: { action: "Restart", failed: "This page is out of date. Restart the app to go on.", ready: "A new version is ready." },
	store: { action: "Open the store", failed: "This app is out of date. Update it in the store to go on.", ready: "A new version is in the store." },
	testFlight: {
		action: "Open TestFlight",
		failed: "This app is out of date. Update it in TestFlight to go on.",
		ready: "A new version is in TestFlight.",
	},
};
