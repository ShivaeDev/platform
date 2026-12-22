import { expect } from "vitest";
import { collector } from "#test/app-host/collector.ts";
import { sharedDiagnostics } from "#test/app-host/sharedDiagnostics.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"a route's connection string, database user and URL are masked alike in its log, its error report and its exported span",
	[collector(), sharedDiagnostics],
	function* ({ request, close, diagnosticSinks }) {
		yield* request("/shared-diagnostics");
		yield* close();

		const masked = {
			"db.connection_string": "<redacted>",
			"db.user": "<redacted>",
			"db.user.name": "<redacted>",
			detail: "connect postgres://<redacted>@localhost/app?custom=<redacted>#<redacted>",
			"url.query": ["code=<redacted>", "state=<redacted>"],
			visible: "public diagnostic",
		};
		expect(yield* diagnosticSinks("database diagnostics")).toStrictEqual({ log: masked, report: masked, span: masked });
	},
);
