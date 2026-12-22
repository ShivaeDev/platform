import { expect } from "vitest";
import { invites } from "#test/invites.ts";

invites.it("a story draws the same secure random bytes in every run", [], function* ({ createInvite }) {
	expect(yield* createInvite()).toBe("30db7efd387a197c");
});
