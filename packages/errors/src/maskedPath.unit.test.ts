import { expect, it } from "vitest";
import { maskedAddress, maskedPath } from "#maskedPath.ts";

it("maskedPath keeps the words of a path and shows each identifier segment as :id", () => {
	expect(
		[
			"/customers/12345/notes",
			"/people/alice@example.com",
			"/files/caf%C3%A9",
			"/s/0f8fad5bd9cb469fa16570867728950e",
			"/about",
			"/assets/main-abc123.js",
		].map(maskedPath),
	).toStrictEqual(["/customers/:id/notes", "/people/:id", "/files/:id", "/s/:id", "/about", "/assets/:id"]);
});

it("maskedAddress shows a matched route instead of the path, masks the path under a wildcard route, and keeps the origin and query", () => {
	expect([
		maskedAddress("/customers/12345?tab=notes", "/customers/:customer"),
		maskedAddress("/customers/12345?tab=notes", "*"),
		maskedAddress("https://app.example.com/customers/12345#notes"),
		maskedAddress("not an address 12345"),
	]).toStrictEqual([
		"/customers/:customer?tab=notes",
		"/customers/:id?tab=notes",
		"https://app.example.com/customers/:id#notes",
		"not an address 12345",
	]);
});
