import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { browserErrors, browserTraces } from "#test/app-host/diagnostics.ts";
import { declaredNativeOrigins, environment, host } from "#test/app-host/story.ts";

const given = [
	collector(),
	browserErrors({ log: true }),
	browserTraces,
	environment({ "TRUSTED_PROXY": "127.0.0.1" }),
	declaredNativeOrigins(["capacitor://localhost", "https://localhost"]),
];

for (const origin of ["capacitor://localhost", "https://localhost"]) {
	host.it(
		`through the trusted proxy, a page from the declared native origin ${origin} may post its error and its trace, and the host records both`,
		given,
		function* ({ browserReportLogs, exportMentions, pageAsksToPost, pagePosts }) {
			const allowed = { credentials: null, headers: "content-type", origin, status: HttpStatus.fromLiteral("NoContent") };

			yield* outcomes([
				["error preflight", () => pageAsksToPost("error", origin), allowed],
				["error answer", () => pagePosts("error", origin), { credentials: null, origin, status: HttpStatus.fromLiteral("Accepted") }],
				["trace preflight", () => pageAsksToPost("trace", origin), allowed],
				["trace answer", () => pagePosts("trace", origin), { credentials: null, origin, status: HttpStatus.fromLiteral("OK") }],
				["logged report", () => browserReportLogs(), [{ text: expect.stringContaining("Cannot open the note") }]],
				["collected trace", () => exportMentions("nested render"), ["nested render"]],
			]);
		},
	);
}

host.it(
	"through the trusted proxy, a page from an origin the auth policy does not declare gets 403 for its error and its trace, and the host records neither",
	given,
	function* ({ browserReportLogs, exportMentions, pagePosts }) {
		const undeclared = "https://reader.example";

		yield* outcomes([
			["error answer", () => pagePosts("error", undeclared), { origin: null, status: HttpStatus.fromLiteral("Forbidden") }],
			["trace answer", () => pagePosts("trace", undeclared), { origin: null, status: HttpStatus.fromLiteral("Forbidden") }],
			["logged report", () => browserReportLogs(), []],
			["collected trace", () => exportMentions("nested render"), []],
		]);
	},
);
