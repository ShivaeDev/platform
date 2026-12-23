import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { callbackDiagnostics } from "#test/app-host/callbackDiagnostics.ts";
import { collector } from "#test/app-host/collector.ts";
import { sensitiveDiagnostics } from "#test/app-host/diagnostics.ts";
import { host } from "#test/app-host/story.ts";

const texts = ["attribute", "event", "event-attribute", "link-attribute", "span", "status"].map(
	(field) => `${field} at https://example.test/${field}?code=<redacted>`,
);

host.it(
	"a failed route's trace masks the cookies, tokens, URL codes and ids in its headers, name, attributes, events, links, status and resource, and keeps the service's name",
	[collector(), sensitiveDiagnostics],
	function* ({ close, exportMentions, request }) {
		yield* request("/diagnostics", { headers: { authorization: "Bearer hidden-header-token", cookie: "session=hidden-header-cookie" } });

		yield* close();

		yield* outcomes([
			["masked URLs", () => exportMentions(...texts), texts],
			["service name", () => exportMentions("resource-name"), ["resource-name"]],
			["leaked secrets", () => exportMentions("hidden-"), []],
		]);
	},
);

host.it(
	"a sign-in callback's code, its Referer's code and a signed picture URL are masked in the exported trace, which keeps their paths",
	[collector(), callbackDiagnostics],
	function* ({ blobStorageUrl, close, exportMentions, request }) {
		const forms = [
			"/api/auth/callback/github?code=<redacted>&state=<redacted>",
			`${yield* blobStorageUrl()}/x?sig=<redacted>`,
			"https://example.test/callback?code=<redacted>",
		];
		yield* request("/api/auth/callback/github?code=hidden-callback-code&state=hidden-callback-state", {
			headers: { referer: "https://example.test/callback?code=hidden-referer-code" },
		});

		yield* close();

		yield* outcomes([
			["masked URLs", () => exportMentions(...forms), forms],
			["leaked secrets", () => exportMentions("hidden-"), []],
		]);
	},
);
// Measured: the files of #3295.
// Measured: the files of #3295.
