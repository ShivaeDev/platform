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
