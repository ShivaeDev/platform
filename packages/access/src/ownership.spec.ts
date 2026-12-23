import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accessStory, signedIn } from "#test/accessStory.ts";

accessStory.it("a reader, holding users.read, is shown her own record and not bob's", [signedIn("reader")], function* ({ checkRead }) {
	yield* outcomes([
		["her own", () => checkRead("alice"), true],
		["bob's", () => checkRead("bob"), false],
	]);
});

accessStory.it("a manager, holding only users.read.any, is shown her own record and bob's", [signedIn("manager")], function* ({ checkRead }) {
	yield* outcomes([
		["her own", () => checkRead("alice"), true],
		["bob's", () => checkRead("bob"), true],
	]);
});

accessStory.it("a guest, owning her record but holding no grant, is not shown it", [signedIn("guest")], function* ({ checkRead }) {
	expect(yield* checkRead("alice")).toBe(false);
});

accessStory.it("a signed-out caller is not shown alice's record, whichever empty user the app passes", [], function* ({ checkSignedOutRead }) {
	yield* outcomes([
		["undefined", () => checkSignedOutRead(undefined), false],
		["null", () => checkSignedOutRead(null), false],
	]);
});
