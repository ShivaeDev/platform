import { expect, it } from "vitest";
import { routeKey } from "#routeKey.ts";

it("a route's key holds its major id, and neither its other ids nor its token", () => {
	expect(
		[
			["PUT", "/guilds/7/members/8/roles/9"],
			["GET", "/users/12?with=x"],
			["GET", "/webhooks/42"],
			["POST", "/interactions/5/secret-token/callback"],
		].map(([method = "", path = ""]) => routeKey(method, path)),
	).toStrictEqual([
		{ global: true, major: "7", route: "PUT /guilds/:major/members/:id/roles/:id" },
		{ global: true, major: "", route: "GET /users/:id" },
		{ global: true, major: "42", route: "GET /webhooks/:major" },
		{ global: false, major: "5", route: "POST /interactions/:major/:token/callback" },
	]);
});
