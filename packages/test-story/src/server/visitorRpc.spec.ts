import { expect } from "vitest";
import { rpcVisitor, rpcVisitorApp } from "#test/rpcVisitorApp.ts";

rpcVisitorApp.it(
	"calls RPC over WebSocket with the cookies the visitor holds, its public address and its Origin through its edge",
	[rpcVisitor("ada")],
	function* ({ as }) {
		yield* as("ada").receivesCookies(["session=ada; Path=/; HttpOnly", "theme=dark; Path=/"]);

		const caller = yield* as("ada").asksWhoCalls();

		expect(caller).toStrictEqual({
			cookie: "session=ada; theme=dark",
			forwardedFor: "127.0.0.1",
			forwardedHost: "app.example",
			host: "app.example",
			origin: "https://app.example",
			scheme: "https",
		});
	},
);

rpcVisitorApp.it(
	"sends RPC calls through the visitor's edge, and each visitor keeps its own cookies",
	[rpcVisitor("ada", { baseUrl: "https://app.example", edge: { forwardedHops: ["203.0.113.9"] } }), rpcVisitor("bob")],
	function* ({ as }) {
		yield* as("ada").receivesCookies(["session=ada; Path=/"]);
		yield* as("bob").receivesCookies(["session=bob; Path=/"]);

		const ada = yield* as("ada").asksWhoCalls();
		const bob = yield* as("bob").asksWhoCalls();

		expect([ada.cookie, ada.forwardedFor, bob.cookie]).toStrictEqual(["session=ada", "203.0.113.9", "session=bob"]);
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
