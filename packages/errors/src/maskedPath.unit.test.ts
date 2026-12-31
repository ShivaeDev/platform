import { expect, it } from "vitest";
import { maskedAddress, maskedPath, replaceWhole } from "#maskedPath.ts";

it("maskedPath keeps the words of a path and shows each identifier segment as :id", () => {
	expect(
		[
			"/orders/12345/items",
			"/accounts/alice@example.com",
			"/files/caf%C3%A9",
			"/s/0f8fad5bd9cb469fa16570867728950e",
			"/join/KQWERTYU",
			"/about",
			"/assets/main-abc123.js",
		].map(maskedPath),
	).toStrictEqual(["/orders/:id/items", "/accounts/:id", "/files/:id", "/s/:id", "/join/:id", "/about", "/assets/:id"]);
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

it("replaceWhole shows a masked path wherever it stands whole, and leaves a longer path that begins with it alone", () => {
	expect(replaceWhole("GET /orders/1 failed, see /orders/12 and /orders/1", "/orders/1", "/orders/:id")).toBe(
		"GET /orders/:id failed, see /orders/12 and /orders/:id",
	);
});
