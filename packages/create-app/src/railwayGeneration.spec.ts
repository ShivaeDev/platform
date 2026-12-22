import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";

for (const flags of [[], ["--minimal"]] as const) {
	application.it(
		`a generated ${flags.length === 0 ? "notes" : "minimal"} app's Railway shared variables agree with its deployment README, including email`,
		[],
		function* ({ createApp, documentedRailwayVariables, railwaySharedVariables }) {
			yield* createApp("demo", "--no-git", ...flags);

			const documented = yield* documentedRailwayVariables();
			yield* outcomes([
				["documented email settings", () => documentedRailwayVariables(), { worker: ["EMAIL_FROM", "RESEND_API_KEY"] }],
				["Railway shared variables", () => railwaySharedVariables(), documented],
			]);
		},
	);
}

application.it(
	"a generated app's Railway project declares daily, weekly and monthly backups of its database and minor Postgres updates at any time",
	[],
	function* ({ createApp, railwayDatabase }) {
		yield* createApp("demo", "--no-git");

		expect(yield* railwayDatabase()).toStrictEqual({ autoUpdates: { type: "minor" }, backups: ["DAILY", "WEEKLY", "MONTHLY"] });
	},
);
