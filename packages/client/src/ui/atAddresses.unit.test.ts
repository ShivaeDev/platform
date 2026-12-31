import { Record } from "effect";
import { expect, it } from "vitest";
import { atAddresses, sameAddress } from "#ui/atAddresses.ts";
import type { Audience } from "#ui/decide.ts";

const routes = {
	routes: {
		Edition: { path: "/books/:edition" },
		Loans: { path: "/loans" },
		Mine: { path: "/" },
		Title: { path: "/books/:title" },
		Welcome: { path: "/" },
	},
};

function pages(audiences: Readonly<Record<string, Audience>>) {
	return Record.map(audiences, (audience) => ({ audience }));
}

it("a page for people and one for visitors share an address, whichever is listed first", () => {
	const listed = pages({ Loans: "signedIn", Mine: "signedIn", Welcome: "anybody" });
	const placed = atAddresses(routes, listed);

	expect(placed).toStrictEqual(atAddresses(routes, Record.fromEntries(Object.entries(listed).toReversed())));
	expect(placed.Welcome).toMatchObject({ audience: "signedIn", tag: "Mine", visitors: { audience: "anybody", tag: "Welcome" } });
});

it("two pages for the same readers are refused, whatever their parameters are called", () => {
	expect(sameAddress(routes, pages({ Mine: "signedIn", Welcome: "anybody" }))).toBeUndefined();
	expect(sameAddress(routes, pages({ Edition: "signedIn", Title: "invited" }))).toContain("Edition and Title are both at /books/:");
});
