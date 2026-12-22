import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserOrigins, mintedSessions, sessions } from "#test/rpc/sessionStory.ts";
import { transport } from "#test/rpc/transportStory.ts";

sessions.it(
	"over HTTP, neither an origin nor a cookie inside an RPC message counts as the request's own",
	[browserOrigins, mintedSessions("alice")],
	function* ({ whoami }) {
		yield* outcomes([
			["another site that names our origin", () => whoami("alice", { from: "another site", message: { origin: "the app" } }), "forbidden origin"],
			["no origin, and a message that names ours", () => whoami("alice", { from: "nowhere", message: { origin: "the app" } }), "forbidden origin"],
			["no cookie, and a message that carries alice's", () => whoami("anonymous", { message: { cookieOf: "alice" } }), "unauthorized"],
		]);
	},
);

transport.it("outside any HTTP request, an RPC message's own headers are the transport headers", [], function* ({ transportHeaders }) {
	const headers = { authorization: "Bearer rpc", origin: "https://rpc.example" };

	expect(yield* transportHeaders(headers)).toStrictEqual(headers);
});
