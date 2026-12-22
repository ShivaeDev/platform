import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app, appHas } from "#starter-published/test-support/app.ts";

app.it(
	"the upgrade check needs an old app that still has the separate registries, and an upgraded one without them",
	[
		appHas("the app lists its admin modules and its worker modules in separate registries", {
			"src/admin/modules.ts": "export {};\n",
			"src/server/workerModules.ts": "export {};\n",
		}),
	],
	function* ({ checksRestored, checksUpgraded }) {
		yield* outcomes([
			["old app", () => checksRestored(), "passed"],
			["upgraded app", () => checksUpgraded(), "The upgrade kept the obsolete src/admin/modules.ts."],
		]);
	},
);

app.it(
	"the upgrade check refuses an old app past the change it covers, and an upgraded app whose build fails",
	[appHas("the app has one registry and its build script fails", { "build.js": "process.exit(1);\n" })],
	function* ({ checksRestored, checksUpgraded }) {
		yield* outcomes([
			[
				"old app",
				() => checksRestored(),
				"The upgrade no longer crosses the registry consolidation: the restored app has no src/admin/modules.ts, so the version restoreStarter restores in restore.ts moved past it.",
			],
			["upgraded app", () => checksUpgraded(), expect.stringContaining("pnpm run build failed")],
		]);
	},
);
