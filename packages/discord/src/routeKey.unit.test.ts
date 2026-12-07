import { describe, expect, it } from "vitest";
import { routeKey } from "#routeKey.ts";

const cases = [
	["a channel message", "POST", "/channels/111/messages", { global: true, major: "111", route: "POST /channels/:major/messages" }],
	["a guild member's role", "PUT", "/guilds/7/members/8/roles/9", { global: true, major: "7", route: "PUT /guilds/:major/members/:id/roles/:id" }],
	[
		"a webhook's original message",
		"PATCH",
		"/webhooks/42/secret-token/messages/@original",
		{ global: true, major: "42", route: "PATCH /webhooks/:major/:token/messages/@original" },
	],
	[
		"an interaction callback",
		"POST",
		"/interactions/5/secret-token/callback",
		{ global: false, major: "5", route: "POST /interactions/:major/:token/callback" },
	],
	["a user", "GET", "/users/12?with=x", { global: true, major: "", route: "GET /users/:id" }],
] as const;

describe("routeKey", () => {
	for (const [name, method, path, expected] of cases) {
		it(`keys ${name} without its ids or tokens`, () => {
			expect(routeKey(method, path)).toStrictEqual(expected);
		});
	}
});
