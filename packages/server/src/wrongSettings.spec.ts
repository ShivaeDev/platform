import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deployedApp } from "#test/deployed/app.ts";

const DATABASE_URL = "postgres://notes:hidden-password@127.0.0.1:1/notes";
const COLLECTOR = "http://127.0.0.1:1";

deployedApp.it(
	"a deployed app, its migration or the setup of its databases with a wrong setting stops, and its log is one line that names the setting and never shows its value",
	[],
	function* ({ migratesWith, runs, startsWith }) {
		yield* outcomes([
			["nothing set", () => startsWith({}), { exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL is not set\n" }],
			["a migration with nothing set", () => migratesWith({}), { exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL is not set\n" }],
			["the setup with nothing set", () => runs("setup"), { exitCode: 1, log: "ERROR (#1): WrongSetting: DATABASE_URL is not set\n" }],
			[
				"a rule of the app that quotes the value",
				() => startsWith({ "SEASON": "hidden" }),
				{ exitCode: 1, log: "ERROR (#1): WrongSetting: SEASON is not accepted\n" },
			],
		]);
	},
);

deployedApp.it("the line says what a setting of the host or of the app needs", [], function* ({ refusalWith }) {
	yield* outcomes([
		["a password in place of the database URL", () => refusalWith({ "DATABASE_URL": "hidden-password" }), "WrongSetting: DATABASE_URL needs a URL"],
		["a size with its unit", () => refusalWith({ DATABASE_URL, "MAX_BODY_SIZE": "10MB" }), "WrongSetting: MAX_BODY_SIZE needs a finite number"],
		["a port that no computer has", () => refusalWith({ DATABASE_URL, "PORT": "99999" }), "WrongSetting: PORT needs a value between 0 and 65535"],
		[
			"a collector without http://",
			() => refusalWith({ DATABASE_URL, "OTEL_EXPORTER_OTLP_ENDPOINT": "localhost:4318" }),
			"WrongSetting: OTEL_EXPORTER_OTLP_ENDPOINT needs an http or https URL",
		],
		[
			"a protocol that the host does not speak",
			() => refusalWith({ DATABASE_URL, "OTEL_EXPORTER_OTLP_ENDPOINT": COLLECTOR, "OTEL_EXPORTER_OTLP_PROTOCOL": "grpc" }),
			'WrongSetting: OTEL_EXPORTER_OTLP_PROTOCOL needs "http/protobuf" | "http/json"',
		],
		[
			"one unreadable header among the collector's",
			() => refusalWith({ DATABASE_URL, "OTEL_EXPORTER_OTLP_ENDPOINT": COLLECTOR, "OTEL_EXPORTER_OTLP_HEADERS": "team=notes,key=%ZZ" }),
			"WrongSetting: OTEL_EXPORTER_OTLP_HEADERS is not accepted",
		],
		[
			"an account by its name",
			() => refusalWith({ "AUTH_ALLOWED_ACCOUNTS": "github:octocat" }),
			"WrongSetting: AUTH_ALLOWED_ACCOUNTS needs a numeric GitHub account id (digits only)",
		],
		["one of two that belong together", () => refusalWith({ "POOL_SIZE": "4" }), "WrongSetting: POOL_URL is not set"],
	]);
});
