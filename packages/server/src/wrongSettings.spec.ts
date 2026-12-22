import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deployedApp } from "#test/deployed/app.ts";

const DATABASE_URL = "postgres://notes:hidden-password@127.0.0.1:1/notes";
const COLLECTOR = "http://127.0.0.1:1";

deployedApp.it(
	"a deployed app with a wrong setting of its host stops, and its log is one line that names the setting and what it needs",
	[],
	function* ({ startsWith }) {
		yield* outcomes([
			["nothing set", () => startsWith({}), { exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL is not set\n" }],
			[
				"a password in place of the database URL",
				() => startsWith({ "DATABASE_URL": "hidden-password" }),
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL needs a URL\n" },
			],
			[
				"a size with its unit",
				() => startsWith({ DATABASE_URL, "MAX_BODY_SIZE": "10MB" }),
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: MAX_BODY_SIZE needs a finite number\n" },
			],
			[
				"a port that no computer has",
				() => startsWith({ DATABASE_URL, "PORT": "99999" }),
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: PORT needs a value between 0 and 65535\n" },
			],
			[
				"one unreadable header among the collector's",
				() => startsWith({ DATABASE_URL, "OTEL_EXPORTER_OTLP_ENDPOINT": COLLECTOR, "OTEL_EXPORTER_OTLP_HEADERS": "team=notes,key=%ZZ" }),
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: OTEL_EXPORTER_OTLP_HEADERS is not accepted\n" },
			],
		]);
	},
);

deployedApp.it("a migration without a database URL stops with the same line", [], function* ({ migratesWith }) {
	yield* outcomes([["nothing set", () => migratesWith({}), { exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL is not set\n" }]]);
});

deployedApp.it("a wrong setting that the app reads itself stops it with the same line, which never shows the value", [], function* ({ startsWith }) {
	yield* outcomes([
		[
			"an account by its name",
			() => startsWith({ "AUTH_ALLOWED_ACCOUNTS": "github:octocat" }),
			{
				exitCode: 1,
				log: "ERROR (#1): WrongSetting: AUTH_ALLOWED_ACCOUNTS needs a numeric GitHub account id (digits only)\n",
			},
		],
		[
			"one of two that belong together",
			() => startsWith({ "POOL_SIZE": "4" }),
			{ exitCode: 1, log: "ERROR (#1): WrongSetting: POOL_URL is not set\n" },
		],
		[
			"a rule that quotes the value",
			() => startsWith({ "SEASON": "hidden" }),
			{ exitCode: 1, log: "ERROR (#1): WrongSetting: SEASON is not accepted\n" },
		],
	]);
});
