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
	"an operation learns where a visitor calls from, by post and by socket, with one address for a household's whole IPv6 network, and not what a stranger forged",
	[trustsProxy("127.0.0.1")],
	function* ({ callsTogether, reads }) {
		function askedFrom(address: string) {
			return callsTogether([{ payload: {}, tag: "unguarded.address" }], "a visitor", { headers: { "x-forwarded-for": address } });
		}
		yield* outcomes([
			["forged", () => askedFrom("198.51.100.99, 203.0.113.20"), { body: expect.stringContaining('"203.0.113.20"') }],
			["a laptop", () => askedFrom("2001:db8:1:2:aaaa::1"), { body: expect.stringContaining('"2001:db8:1:2::/64"') }],
			["the phone beside it", () => askedFrom("2001:db8:1:2:bbbb::2"), { body: expect.stringContaining('"2001:db8:1:2::/64"') }],
			["by socket", () => reads("a visitor", "caller's address", undefined, "socket"), "127.0.0.1"],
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
