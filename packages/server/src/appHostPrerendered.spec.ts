import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { prerenderedFiles } from "#test/app-host/prerenderedFiles.ts";
import { staticFiles } from "#test/app-host/staticFiles.ts";
import { host, sessionPolicy } from "#test/app-host/story.ts";

const SHELL = "<main>Hosted app</main>";
const HOME = "<main>Welcome to Tally</main>";

host.it("/about serves its prerendered page to every visitor, cached until the next deploy changes it", [prerenderedFiles], function* ({ request }) {
	const response = yield* request("/about", { headers: { accept: "text/html" } });

	expect(response.status).toBe(HttpStatus.fromLiteral("OK"));
	expect(response.body).toBe("<main>About Tally</main>");
	expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
	expect(response.headers.get("cache-control")).toBe("public, no-cache");
	expect(response.headers.get("content-security-policy")).toBe("frame-ancestors 'none'");
	expect(response.headers.get("x-frame-options")).toBe("DENY");
});

host.it(
	"/ serves the marketing home to a visitor without cookies and looks up no session",
	[prerenderedFiles, sessionPolicy],
	function* ({ request, sessionLookups }) {
		const response = yield* request("/", { headers: { accept: "text/html", authorization: "alice" } });

		expect(response.body).toBe(HOME);
		expect(response.headers.get("cache-control")).toBe("private, no-cache");
		expect(response.headers.get("vary")).toBe("Cookie");
		expect(yield* sessionLookups()).toStrictEqual([]);
	},
);

const ANSWERS = [
	["a session", "alice", SHELL],
	["no session", "", HOME],
	["an auth outage", "outage", SHELL],
] as const;

for (const [answer, token, body] of ANSWERS) {
	host.it(
		`/ with cookies serves ${body === HOME ? "the marketing home" : "the app shell"} when the session lookup finds ${answer}`,
		[prerenderedFiles, sessionPolicy],
		function* ({ request, sessionLookups }) {
			const response = yield* request("/", { headers: { accept: "text/html", authorization: token, cookie: "session=1" } });

			expect(response.status).toBe(HttpStatus.fromLiteral("OK"));
			expect(response.body).toBe(body);
			expect(response.headers.get("vary")).toBe("Cookie");
			expect(yield* sessionLookups()).toStrictEqual([token]);
		},
	);
}

host.it(
	"/ with cookies serves the app shell when the session lookup stalls past its bound",
	[prerenderedFiles, sessionPolicy],
	function* ({ requestWhileSessionLookupStalls, sessionLookups }) {
		const response = yield* requestWhileSessionLookupStalls("/", { headers: { accept: "text/html", authorization: "stalled", cookie: "session=1" } });

		expect(response.status).toBe(HttpStatus.fromLiteral("OK"));
		expect(response.body).toBe(SHELL);
		expect(response.headers.get("vary")).toBe("Cookie");
		expect(yield* sessionLookups()).toStrictEqual(["stalled"]);
	},
);

host.it(
	"/prerendered.json serves the build's list of prerendered paths, which a service worker revalidates on every fetch",
	[prerenderedFiles],
	function* ({ request }) {
		const response = yield* request("/prerendered.json");

		expect(response.status).toBe(HttpStatus.fromLiteral("OK"));
		expect(JSON.parse(response.body)).toStrictEqual({ paths: ["/", "/about"] });
		expect(response.headers.get("cache-control")).toBe("no-cache");
	},
);

host.it("an app route still serves the app shell", [prerenderedFiles], function* ({ request }) {
	const response = yield* request("/notes", { headers: { accept: "text/html" } });

	expect(response.body).toBe(SHELL);
	expect(response.headers.get("cache-control")).toBe("no-store");
});

for (const path of ["/prerendered/about.html", "/prerendered/manifest.json"]) {
	host.it(`${path} is not served under its build path`, [prerenderedFiles], function* ({ request }) {
		expect((yield* request(path)).status).toBe(HttpStatus.fromLiteral("NotFound"));
	});
}

host.it("a build without prerendered pages serves the app shell at /", [staticFiles()], function* ({ request }) {
	const response = yield* request("/", { headers: { accept: "text/html" } });

	expect(response.body).toBe(SHELL);
	expect(response.headers.get("vary")).toBeNull();
});
