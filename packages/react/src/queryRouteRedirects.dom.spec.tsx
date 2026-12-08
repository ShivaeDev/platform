import { expect } from "vitest";
import { Forbidden, NotFound, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { routeReadRefused, routeRequested, routes } from "#test/routerStories.tsx";

routes.it(
	"a signed-out query on a route without its own redirect goes to the router's sign-in page with its full return location",
	[routeRequested("/redirected/first?page=2#details")],
	function* ({ heading, location, reject }) {
		yield* reject("first", new Unauthorized({ message: "Sign in" }), 2);

		yield* outcomes([
			["heading", () => heading(), "Sign in to return to /redirected/first?page=2#details"],
			["location", () => location(), "/sign-in?returnTo=%2Fredirected%2Ffirst%3Fpage%3D2%23details"],
		]);
	},
);

routes.it(
	"a route's own signed-out redirect wins over the router's sign-in page",
	[routeRequested("/members/first")],
	function* ({ heading, location, reject }) {
		yield* reject("first", new Unauthorized({ message: "Sign in" }));

		yield* outcomes([
			["heading", () => heading(), "Members sign in here"],
			["location", () => location(), "/member-sign-in"],
		]);
	},
);

const forbidden = new Forbidden({ message: "Not your note" });
routes.it(
	"a forbidden query answers the shared not-found screen at its URL, without the refusal's message",
	[routeRequested("/redirected/first")],
	function* ({ heading, location, reject }) {
		yield* reject("first", forbidden);

		yield* outcomes([
			["heading", () => heading(), "Page not found"],
			["location", () => location(), "/redirected/first?page=1"],
		]);
	},
);

routes.it("a query read-policy refusal answers the shared not-found screen", [routeReadRefused("/redirected/refused")], function* ({ heading }) {
	expect(yield* heading()).toBe("Page not found");
});

routes.it("a missing query keeps its not-found message", [routeRequested("/redirected/missing")], function* ({ heading, location, reject }) {
	yield* reject("missing", new NotFound({ message: "This note was removed" }));

	yield* outcomes([
		["heading", () => heading(), "This note was removed"],
		["location", () => location(), "/redirected/missing?page=1"],
	]);
});
