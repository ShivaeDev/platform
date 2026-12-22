import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hangs, isLocked, phones } from "#test/keychainStory.ts";

phones.it("an error report waits three seconds for a keychain that hangs, which is asked only once", [hangs], function* (phone) {
	expect(yield* phone.reportsWithin(2)).toBe("waiting");

	yield* outcomes([
		["a later report", () => phone.reportsWithin(3), null],
		["times asked", () => phone.keychainAsked(), 1],
	]);
});

phones.it(
	"an error report leaves without a credential when the keychain is locked, and a report of that does not ask again",
	[isLocked],
	function* (phone) {
		yield* outcomes([
			["the report", () => phone.reportsWithin(0), null],
			["a report of the lock", () => phone.reportsWithin(0), null],
			["times asked", () => phone.keychainAsked(), 1],
		]);
	},
);
