import { describe, expect, it } from "vitest";
import { routeOn } from "#client/parts/routeOn.ts";

describe.each(["capacitor://localhost", "https://localhost"])("a route that a page update shows again on %s", (origin) => {
	it("keeps the path, the query and the hash on the origin that showed them", () => {
		expect(routeOn(origin, { origin, route: "/notes/42?view=full#end" })).toBe("/notes/42?view=full#end");
	});
	it.each([
		["a route shown on another origin", { origin: "http://localhost", route: "/notes/42" }],
		["a route with two slashes", { origin, route: "//elsewhere.example/notes" }],
		["a whole address on another origin", { origin, route: "https://elsewhere.example/notes" }],
	])("is none for %s", (_, shown) => {
		expect(routeOn(origin, shown)).toBeUndefined();
	});
});
