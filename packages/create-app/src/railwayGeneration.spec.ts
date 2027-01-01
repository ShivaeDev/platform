import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { application } from "#test/application.ts";

application.it(
	"a new app's Railway project sets the shared variables its README documents, email included, and backs its database up daily, weekly and monthly with minor Postgres updates",
	[],
	function* ({ createApp, documentedRailwayVariables, railwayDatabase, railwaySharedVariables }) {
		yield* createApp("demo", "--no-git");

		const variables = { web: ["BETTER_AUTH_SECRET", "EMAIL_FROM", "PUBLIC_URL", "RESEND_API_KEY"] };
		yield* outcomes([
			["documented variables", () => documentedRailwayVariables(), variables],
			["Railway shared variables", () => railwaySharedVariables(), variables],
			["database", () => railwayDatabase(), { autoUpdates: { type: "minor" }, backups: ["DAILY", "WEEKLY", "MONTHLY"] }],
		]);
	},
);
