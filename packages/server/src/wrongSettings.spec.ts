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
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL has the wrong form\n" },
			],
			[
				"a size with its unit",
				() => startsWith({ DATABASE_URL, "MAX_BODY_SIZE": "10MB" }),
				{ exitCode: 1, log: 'ERROR (#1): WrongSetting: MAX_BODY_SIZE holds "10MB"; it needs a finite number\n' },
			],
			[
				"a port that no computer has",
				() => startsWith({ DATABASE_URL, "PORT": "99999" }),
				{ exitCode: 1, log: 'ERROR (#1): WrongSetting: PORT holds "99999"; it needs a value between 0 and 65535\n' },
			],
			[
				"one unreadable header among the collector's",
				() => startsWith({ DATABASE_URL, "OTEL_EXPORTER_OTLP_ENDPOINT": COLLECTOR, "OTEL_EXPORTER_OTLP_HEADERS": "team=notes,key=%ZZ" }),
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: OTEL_EXPORTER_OTLP_HEADERS has the wrong form\n" },
			],
		]);
	},
);

deployedApp.it("a migration without a database URL stops with the same line", [], function* ({ migratesWith }) {
	yield* outcomes([["nothing set", () => migratesWith({}), { exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL is not set\n" }]]);
});

deployedApp.it("a wrong setting that the app reads itself stops it with the same line, which never shows a secret", [], function* ({ startsWith }) {
	yield* outcomes([
		[
			"an account by its name",
			() => startsWith({ "AUTH_ALLOWED_ACCOUNTS": "github:octocat" }),
			{
				exitCode: 1,
				log: 'ERROR (#1): WrongSetting: AUTH_ALLOWED_ACCOUNTS holds "github:octocat"; it needs a numeric GitHub account id (digits only)\n',
			},
		],
		[
			"a rule with its own words",
			() => startsWith({ "GREETING": "Hi" }),
			{ exitCode: 1, log: 'ERROR (#1): WrongSetting: GREETING holds "Hi": a greeting ends with !\n' },
		],
		[
			"a rule without words",
			() => startsWith({ "SEASON": "winter" }),
			{ exitCode: 1, log: 'ERROR (#1): WrongSetting: SEASON holds "winter", which is not accepted\n' },
		],
		[
			"a secret by its name",
			() => startsWith({ "DEVICE_TOKEN": "hidden" }),
			{ exitCode: 1, log: "ERROR (#1): WrongSetting: DEVICE_TOKEN has the wrong form\n" },
		],
		[
			"a password inside another setting",
			() => startsWith({ "SEASON": DATABASE_URL }),
			{ exitCode: 1, log: "ERROR (#1): WrongSetting: SEASON has the wrong form\n" },
		],
	]);
});
