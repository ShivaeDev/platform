import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { bodyLimit, clientIpHeader, servesSite, trustsProxy } from "#test/notes-app/traits.ts";

const FORGED = {
	"cf-connecting-ip": "203.0.113.30",
	forwarded: "for=198.51.100.99",
	"x-forwarded-for": "198.51.100.99, 203.0.113.20, 127.0.0.1",
	"x-real-ip": "203.0.113.10",
};

notesApp.it(
	"a body one byte over the limit is refused before a route of the app sees it, whether it is sent whole or in chunks",
	[servesSite, bodyLimit(4)],
	function* ({ asksFor, noticed }) {
		yield* outcomes([
			["four bytes", () => asksFor("/old-api", { body: "éé", method: "POST" }), { status: 200 }],
			["four bytes in chunks", () => asksFor("/old-api", { body: "éé", chunked: true, method: "POST" }), { status: 200 }],
			["five bytes", () => asksFor("/old-api", { body: "ééx", method: "POST" }), { status: 413 }],
			["five bytes in chunks", () => asksFor("/old-api", { body: "ééx", chunked: true, method: "POST" }), { status: 413 }],
			["what the route got", () => noticed(), ["the old API got éé", "the old API got éé"]],
		]);
	},
);

notesApp.it(
	"a visitor cannot pass for another address: a route is told the one they call from and never sees what they forged",
	[servesSite, clientIpHeader("cf-connecting-ip")],
	function* ({ asksFor }) {
		yield* outcomes([
			[
				"forged",
				() => asksFor("/old-api", { body: "hello", headers: FORGED, method: "POST" }),
				{ body: "hello from 127.0.0.1, forwarded by nobody" },
			],
		]);
	},
);

notesApp.it(
	"behind the trusted proxy, a route is told the last address that is not a proxy's own",
	[servesSite, trustsProxy("127.0.0.1")],
	function* ({ asksFor }) {
		yield* outcomes([
			[
				"forwarded",
				() => asksFor("/old-api", { body: "hello", headers: FORGED, method: "POST" }),
				{ body: expect.stringMatching(/^hello from 203\.0\.113\.20, /u) },
			],
		]);
	},
);

notesApp.it(
	"behind a trusted proxy with a header of its own for it, a route is told that address and not the forwarded one",
	[servesSite, trustsProxy("127.0.0.1"), clientIpHeader("cf-connecting-ip")],
	function* ({ asksFor }) {
		yield* outcomes([
			[
				"forwarded",
				() => asksFor("/old-api", { body: "hello", headers: FORGED, method: "POST" }),
				{ body: expect.stringMatching(/^hello from 203\.0\.113\.30, /u) },
			],
		]);
	},
);

notesApp.it("a route is told when the visitor leaves, so it can stop the work nobody waits for", [servesSite], function* ({ leavesDuringUpload }) {
	expect(yield* leavesDuringUpload()).toBe("the handler was told");
});
