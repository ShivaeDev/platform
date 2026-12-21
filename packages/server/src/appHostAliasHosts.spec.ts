import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliasing, PUBLIC_URL } from "#test/app-host/aliasing.ts";
import { host, startupFails } from "#test/app-host/story.ts";

const bare = aliasing(["example.com"]);
const HTML = "text/html";

for (const method of ["GET", "POST"]) {
	host.it(`a ${method} to the alias host is permanently redirected to the same path and query on PUBLIC_URL`, [bare], function* ({ askAt }) {
		expect(yield* askAt("/notes?tab=open&page=2", { accept: HTML, host: "example.com", method })).toMatchObject({
			body: "",
			location: `${PUBLIC_URL}/notes?tab=open&page=2`,
			status: 308,
		});
	});
}

host.it("the public host and a host nobody declared are served by the app", [bare], function* ({ askAt }) {
	yield* outcomes([
		["public host", () => askAt("/notes", { accept: HTML, host: "www.example.com" }), { body: "<main>Hosted app</main>", status: 200 }],
		["undeclared host", () => askAt("/notes", { accept: HTML, host: "127.0.0.1" }), { body: "<main>Hosted app</main>", status: 200 }],
		["alias with a port", () => askAt("/notes", { accept: HTML, host: "EXAMPLE.com:443" }), { status: 308 }],
		["alias with a trailing dot", () => askAt("/notes", { accept: HTML, host: "example.com." }), { status: 308 }],
	]);
});

host.it(
	"the alias answers a file under /.well-known/ itself, and a missing one is not found rather than the app's page",
	[bare],
	function* ({ askAt }) {
		yield* outcomes([
			[
				"declared association file",
				() => askAt("/.well-known/assetlinks.json", { host: "example.com" }),
				{ body: "Association statements", location: undefined, status: 200 },
			],
			[
				"static association file",
				() => askAt("/.well-known/apple-app-site-association", { host: "example.com" }),
				{ body: '{"applinks":{"details":[]}}', location: undefined, status: 200 },
			],
			[
				"missing file asked for as a page",
				() => askAt("/.well-known/change-password", { accept: HTML, host: "example.com" }),
				{ location: undefined, status: 404 },
			],
			[
				"a path that only starts in /.well-known/",
				() => askAt("/.well-known/../notes", { accept: HTML, host: "example.com" }),
				{ location: `${PUBLIC_URL}/notes`, status: 308 },
			],
		]);
	},
);

for (const address of ["//elsewhere.example/notes", "/\\elsewhere.example/notes"]) {
	host.it(`a request for ${address} on the alias is redirected to the public site, not to another site`, [bare], function* ({ askAt }) {
		expect(yield* askAt(address, { host: "example.com" })).toMatchObject({
			location: expect.stringMatching(/^https:\/\/www\.example\.com\//u),
			status: 308,
		});
	});
}

host.it("the alias named by a trusted proxy's forwarded host is redirected", [aliasing(["example.com"], "127.0.0.1")], function* ({ askAt }) {
	expect(yield* askAt("/notes", { accept: HTML, forwardedHost: "example.com", host: "internal.test" })).toMatchObject({
		location: `${PUBLIC_URL}/notes`,
		status: 308,
	});
});

host.it(
	"a trusted proxy's comma-listed forwarded hosts name the host the visitor asked for first",
	[aliasing(["example.com"], "127.0.0.1")],
	function* ({ askAt }) {
		yield* outcomes([
			["alias first", () => askAt("/notes", { accept: HTML, forwardedHost: "example.com, internal.test", host: "internal.test" }), { status: 308 }],
			[
				"public host first",
				() => askAt("/notes", { accept: HTML, forwardedHost: "www.example.com, example.com", host: "internal.test" }),
				{ body: "<main>Hosted app</main>", status: 200 },
			],
		]);
	},
);

host.it(
	"a peer that is not the trusted proxy cannot escape the redirect by forwarding the public host",
	[aliasing(["example.com"], "127.0.0.2")],
	function* ({ askAt }) {
		expect(yield* askAt("/notes", { accept: HTML, forwardedHost: "www.example.com", host: "example.com" })).toMatchObject({
			location: `${PUBLIC_URL}/notes`,
			status: 308,
		});
	},
);

host.it("a forwarded host from a peer that is not the trusted proxy names no alias", [aliasing(["example.com"], "127.0.0.2")], function* ({ askAt }) {
	expect(yield* askAt("/notes", { accept: HTML, forwardedHost: "example.com", host: "www.example.com" })).toMatchObject({
		body: "<main>Hosted app</main>",
		status: 200,
	});
});

host.it("an alias that is PUBLIC_URL's own host is served, not redirected to itself", [aliasing(["www.example.com"])], function* ({ askAt }) {
	expect(yield* askAt("/notes", { accept: HTML, host: "www.example.com" })).toMatchObject({ body: "<main>Hosted app</main>", status: 200 });
});

host.it("an alias host declared with a trailing dot is the same host", [aliasing(["example.com."])], function* ({ askAt }) {
	expect(yield* askAt("/notes", { accept: HTML, host: "example.com" })).toMatchObject({ location: `${PUBLIC_URL}/notes`, status: 308 });
});

for (const entry of ["https://example.com", "example.com:8443", "Example.com", "example.com/notes"]) {
	host.it(
		`an alias host declared as ${JSON.stringify(entry)} fails startup naming it`,
		[aliasing([entry]), startupFails],
		function* ({ startup, startupFailureMessage }) {
			yield* outcomes([
				["startup", () => startup(), "failed with invalid alias host"],
				["message", () => startupFailureMessage(), expect.stringContaining(JSON.stringify(entry))],
			]);
		},
	);
}
