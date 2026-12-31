import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { PICTURES } from "#test/app-host/routes.ts";
import { collector, host } from "#test/app-host/story.ts";

host.it(
	"a failed route's trace masks the cookies, tokens, URL codes and ids in its headers, name, attributes, events, links, status and resource, and keeps the service's name",
	[collector({ env: { "OTEL_RESOURCE_ATTRIBUTES": "api.token=hidden-resource-token", "OTEL_SERVICE_NAME": "resource-name" } })],
	function* ({ leaks, requests, saidIn, stops }) {
		yield* requests("/diagnostics", { headers: { authorization: "Bearer hidden-header-token", cookie: "session=hidden-header-cookie" } });
		yield* stops();

		const masked = ["attribute", "event", "event-attribute", "link-attribute", "span", "status"].map(
			(part) => `${part} at https://example.test/${part}?code=<redacted>`,
		);
		yield* outcomes([
			["masked URLs", () => saidIn(...masked), ["trace"]],
			["service", () => saidIn("resource-name"), ["trace"]],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"a sign-in callback's code, its Referer's code and a signed picture URL are masked in the exported trace, which keeps their paths",
	[collector()],
	function* ({ leaks, requests, saidIn, stops }) {
		yield* requests("/api/auth/callback/github?code=hidden-callback-code&state=hidden-callback-state", {
			headers: { referer: "https://example.test/callback?code=hidden-referer-code" },
		});
		yield* stops();

		yield* outcomes([
			["callback", () => saidIn("/api/auth/callback/github?code=<redacted>&state=<redacted>"), ["trace"]],
			["picture", () => saidIn(`${PICTURES}/x?sig=<redacted>`), ["trace"]],
			["referer", () => saidIn("https://example.test/callback?code=<redacted>"), ["trace"]],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);

host.it(
	"a route's connection string, database user and URL are masked alike in its log, its error report and its exported span",
	[collector()],
	function* ({ logs, reports, requests, spans, stops }) {
		yield* requests("/database");
		yield* stops();

		const masked = {
			"db.connection_string": "<redacted>",
			"db.user": "<redacted>",
			"db.user.name": "<redacted>",
			detail: "connect postgres://<redacted>@localhost/app?custom=<redacted>#<redacted>",
			"url.query": ["code=<redacted>", "state=<redacted>"],
			visible: "public diagnostic",
		};
		yield* outcomes([
			["log", () => logs({ message: "database diagnostics" }), [{ annotations: masked }]],
			["error report", () => reports(), [masked]],
			["span", () => spans("database diagnostics"), [{ attributes: masked }]],
		]);
	},
);

host.it(
	"what the host logs at its start and what a route logs and reports reach the exported trace, with passwords and tokens masked",
	[collector()],
	function* ({ leaks, requests, saidIn, spans, stops }) {
		yield* requests("/reported");
		yield* stops();

		yield* outcomes([
			["start", () => saidIn("Listening on"), ["log", "trace"]],
			["log", () => saidIn("server diagnostic token=<redacted>", "logged failure password=<redacted>"), ["log", "trace"]],
			["report", () => saidIn("server failure password=<redacted>"), ["report", "trace"]],
			["status", () => spans("effect.error"), expect.arrayContaining([expect.objectContaining({ status: "error" })])],
			["secrets", () => leaks("hidden-"), []],
		]);
	},
);
