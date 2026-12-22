import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { reportedDiagnostics } from "#test/app-host/diagnostics.ts";
import { host } from "#test/app-host/story.ts";

host.it(
	"what the host logs at its start and what a route logs and reports reach the exported trace, with passwords and tokens masked",
	[collector(), reportedDiagnostics],
	function* ({ request, close, exportedSpanStatus, exportMentions }) {
		const diagnostics = [
			"Listening on",
			"server diagnostic token=<redacted>",
			"logged failure password=<redacted>",
			"server failure password=<redacted>",
		];

		yield* request("/reported");
		yield* close();

		yield* outcomes([
			["reported failure status", () => exportedSpanStatus("effect.error"), "error"],
			["diagnostics", () => exportMentions(...diagnostics), diagnostics],
			["secrets", () => exportMentions("hidden-"), []],
		]);
	},
);
