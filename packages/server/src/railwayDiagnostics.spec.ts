import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { reportedDiagnostics } from "#test/app-host/diagnostics.ts";
import { environment, host, sessionPolicy } from "#test/app-host/story.ts";

host.it(
	"a route's log and error report reach the exported trace with their passwords and tokens masked",
	[collector(), reportedDiagnostics],
	function* ({ request, close, exportedSpanNames, exportedSpanStatus, exportMentions }) {
		yield* request("/reported");

		yield* close();

		const diagnostics = ["server diagnostic token=<redacted>", "logged failure password=<redacted>", "server failure password=<redacted>"];
		yield* outcomes([
			["reported failure status", () => exportedSpanStatus("effect.error"), "error"],
			["diagnostic spans", () => exportedSpanNames(), expect.arrayContaining(["effect.log", "effect.error"])],
			["diagnostics", () => exportMentions(...diagnostics), diagnostics],
			["secrets", () => exportMentions("hidden-"), []],
		]);
	},
);

host.it("the browser route refuses a client after twenty reports even when it spoofs forwarding headers", [], function* ({ reportBrowserError }) {
	for (let index = 0; index < 20; index += 1) {
		expect((yield* reportBrowserError("browser failure")).status).toBe(HttpStatus.fromLiteral("Accepted"));
	}

	const response = yield* reportBrowserError("browser failure", { headers: { "x-forwarded-for": "203.0.113.3", "x-real-ip": "203.0.113.2" } });

	expect(response.status).toBe(HttpStatus.fromLiteral("TooManyRequests"));
});

for (const [description, message, options, status] of [
	["a foreign origin", "failure", { headers: { origin: "https://elsewhere.test" } }, "Forbidden"],
	["an invalid report kind", "failure", { kind: "unknown" }, "BadRequest"],
	["an oversized report", "x".repeat(17_000), {}, "BadRequest"],
] as const) {
	host.it(`the browser route refuses ${description}`, [], function* ({ reportBrowserError }) {
		expect((yield* reportBrowserError(message, options)).status).toBe(HttpStatus.fromLiteral(status));
	});
}

host.it("without an exporter the host serves HTTP and accepts browser reports", [], function* ({ ping, reportBrowserError }) {
	const reply = yield* ping();
	const response = yield* reportBrowserError("local browser failure");

	yield* outcomes([
		["RPC answer", () => Effect.succeed(reply), "pong"],
		["browser report status", () => Effect.succeed(response.status), HttpStatus.fromLiteral("Accepted")],
	]);
});

for (const [header, env] of [
	["x-forwarded-for", {}],
	["x-real-ip", { "AUTH_CLIENT_IP_HEADER": "x-real-ip" }],
] as const) {
	host.it(
		`a second client behind a trusted proxy keeps its own browser reporting budget by ${header}`,
		[sessionPolicy, environment({ ...env, "TRUSTED_PROXY": "127.0.0.1" })],
		function* ({ reportBrowserError }) {
			for (let index = 0; index < 20; index += 1) {
				yield* reportBrowserError("first client", { headers: { [header]: "203.0.113.1" } });
			}
			expect((yield* reportBrowserError("first client", { headers: { [header]: "203.0.113.1" } })).status).toBe(
				HttpStatus.fromLiteral("TooManyRequests"),
			);

			const response = yield* reportBrowserError("second client", { headers: { [header]: "203.0.113.2" } });

			expect(response.status).toBe(HttpStatus.fromLiteral("Accepted"));
		},
	);
}

host.it(
	"host startup logs outside request spans reach OTLP",
	[collector({ env: { "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json" } })],
	function* ({ close, exportMentions }) {
		yield* close();

		expect(yield* exportMentions("Listening on", "effect.log")).toStrictEqual(["Listening on", "effect.log"]);
	},
);
