import { expect, it } from "vitest";
import { maskedAddress, maskedPath } from "#maskedPath.ts";

it("maskedPath keeps the words of a path and shows each identifier segment as :id", () => {
	expect(
		[
			"/orders/12345/items",
			"/accounts/alice@example.com",
			"/files/caf%C3%A9",
			"/s/0f8fad5bd9cb469fa16570867728950e",
			"/about",
			"/assets/main-abc123.js",
		].map(maskedPath),
	).toStrictEqual(["/orders/:id/items", "/accounts/:id", "/files/:id", "/s/:id", "/about", "/assets/:id"]);
});

it("maskedAddress shows a matched route instead of the path, masks the path under a wildcard route, and keeps the origin and query", () => {
	expect([
		maskedAddress("/orders/12345?tab=items", "/orders/:order"),
		maskedAddress("/orders/12345?tab=items", "*"),
		maskedAddress("https://app.example.com/orders/12345#items"),
		maskedAddress("capacitor://localhost/orders/12345"),
		maskedAddress("file:///orders/12345"),
		maskedAddress("not an address 12345"),
	]).toStrictEqual([
		"/orders/:order?tab=items",
		"/orders/:id?tab=items",
		"https://app.example.com/orders/:id#items",
		"capacitor://localhost/orders/:id",
		"file:///orders/:id",
		"not an address 12345",
	]);
});
