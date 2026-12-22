import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { rpcVisitor, rpcVisitorApp } from "#test/rpcVisitorApp.ts";

rpcVisitorApp.it(
	"each visitor calls RPC over WebSocket with its own cookies, its public address and its edge",
	[rpcVisitor("ada", { baseUrl: "https://app.example", edge: { forwardedHops: ["203.0.113.9"] } }), rpcVisitor("bob")],
	function* ({ as }) {
		yield* as("ada").receivesCookies(["session=ada; Path=/; HttpOnly", "theme=dark; Path=/"]);
		yield* as("bob").receivesCookies(["session=bob; Path=/"]);

		yield* outcomes([
			[
				"ada",
				() => as("ada").asksWhoCalls(),
				{
					cookie: "session=ada; theme=dark",
					forwardedFor: "203.0.113.9",
					forwardedHost: "app.example",
					host: "app.example",
					origin: "https://app.example",
					scheme: "https",
				},
			],
			["bob", () => as("bob").asksWhoCalls(), { cookie: "session=bob", forwardedFor: "127.0.0.1" }],
		]);
	},
);

rpcVisitorApp.it(
	"gives a page's client the visitor's protocol, so its socket carries the visitor's cookies, public address and Origin",
	[rpcVisitor("ada")],
	function* ({ as }) {
		yield* as("ada").receivesCookies(["session=ada; Path=/; HttpOnly"]);

		const caller = yield* as("ada").asksWhoCallsFromPage();

		expect([caller.cookie, caller.host, caller.origin, caller.scheme]).toStrictEqual(["session=ada", "app.example", "https://app.example", "https"]);
	},
);

rpcVisitorApp.it(
	"keeps an open RPC socket's pings on live time, so a page still hears a change after the story clock passes its ping timeout",
	[rpcVisitor("ada")],
	function* ({ as, timePasses }) {
		yield* as("ada").keepsPageOpen();
		yield* timePasses("30 seconds");
		yield* as("ada").announces("ada renamed the board");

		expect(yield* as("ada").hearsNextChange()).toBe("ada renamed the board");
	},
	{ clock: "test" },
);
