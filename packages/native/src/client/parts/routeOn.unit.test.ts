import { expect, it } from "vitest";
import { routeOn } from "#client/parts/routeOn.ts";

it("a route keeps its path, query and hash on an iPhone, whose origin a URL calls null", () => {
	const origin = "capacitor://localhost";

	expect(routeOn(origin, { origin, route: "/notes/42?view=full#end" })).toBe("/notes/42?view=full#end");
});

it("a route whose two slashes lead to another origin is none", () => {
	const origin = "https://localhost";

	expect(routeOn(origin, { origin, route: "//elsewhere.example/notes" })).toBeUndefined();
});
