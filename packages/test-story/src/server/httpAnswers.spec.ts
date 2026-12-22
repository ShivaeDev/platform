import * as HttpStatus from "effect/http/HttpStatus";
import { outcomes } from "#server/outcomes.ts";
import { fakeHttpApp } from "#test/fakeHttpApp.ts";

fakeHttpApp.it("answers by method and path with decoded parameters, and refuses what no route matches", [], function* ({ asks }) {
	yield* outcomes([
		["a parameter keeps its encoded slash", () => asks("/users/alice%2Fbob"), 'HTTP 200 {"name":"alice/bob"}'],
		["a rest parameter spans segments", () => asks("/contents/docs/read%20me.md"), 'HTTP 200 {"path":"docs/read me.md"}'],
		["a rest parameter needs a segment", () => asks("/contents"), "HTTP 404"],
		["a plain parameter is one segment", () => asks("/users/alice/bob"), "HTTP 404"],
		["another method", () => asks("/users/alice", { method: "POST" }), "HTTP 404"],
		["a malformed escape", () => asks("/users/%ZZ"), "HTTP 400"],
	]);
});

fakeHttpApp.it(
	"refuses a request without the service's or the route's credential, and keeps a scripted failure for the caller who has both",
	[],
	function* ({ asks, scriptFault }) {
		yield* scriptFault("installation", { kind: "status", reply: { status: HttpStatus.fromLiteral("ServiceUnavailable") } });

		yield* outcomes([
			["without the service's key", () => asks("/installation", { headers: { authorization: "Bearer installation-token" } }), "HTTP 401"],
			["without the route's token", () => asks("/installation", { headers: { "x-api-key": "story-key" } }), "HTTP 401"],
			["another route without that token", () => asks("/users/alice", { headers: { "x-api-key": "story-key" } }), 'HTTP 200 {"name":"alice"}'],
			["with both", () => asks("/installation"), "HTTP 503"],
		]);
	},
);

fakeHttpApp.it("sends JSON unless the reply brings bytes with their own type, and no type without a body", [], function* ({ asks, contentType }) {
	yield* outcomes([
		["the JSON type", () => contentType("/users/alice"), "application/json"],
		["the bytes", () => asks("/logo"), "HTTP 200 <00 ff 80>"],
		["the bytes' type", () => contentType("/logo"), "image/png"],
		["the empty reply's type", () => contentType("/labels/bug", { method: "DELETE" }), null],
	]);
});
