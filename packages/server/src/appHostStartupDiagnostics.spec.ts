import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { preflight } from "#test/app-host/preflight.ts";
import { configuration, host, postgresHost, startupFails } from "#test/app-host/story.ts";

const hosts: readonly [string, Pick<typeof host, "it">, Parameters<typeof preflight>[0], boolean][] = [
	["a host without a database", host, "http", false],
	["a migrating host", postgresHost, "migrate", false],
	["a migrating host with deferred construction", postgresHost, "migrate", true],
];

for (const [description, kit, mode, deferred] of hosts) {
	kit.it(
		`${description} masks passwords and its configured workspace in the log of a failed preflight, and fails with the original failure`,
		[preflight(mode, deferred, "refuses"), configuration({ sensitiveKeys: ["workspace"] }), startupFails],
		function* ({ diagnosticLog, logMentions, startup, startupFailureMessage }) {
			yield* outcomes([
				["logged annotations", () => diagnosticLog("Preflight failed"), { app: "board", password: "<redacted>", workspace: "<redacted>" }],
				[
					"logged failure",
					() => logMentions("PreflightFailure", "postgres://<redacted>@localhost/db"),
					["PreflightFailure", "postgres://<redacted>@localhost/db"],
				],
				["logged secrets", () => logMentions("hidden-"), []],
				["startup", () => startup(), "failed with preflight failure"],
				["original failure message", () => startupFailureMessage(), "Cannot connect to postgres://app:hidden-startup-password@localhost/db"],
			]);
		},
	);
}
