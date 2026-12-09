import { expect } from "vitest";
import { accessStory, signedIn, signedOut } from "#test/accessStory.ts";

for (const [title, role, owner, shown] of [
	["alice as a reader, holding users.read, is shown her own record", "reader", "alice", true],
	["alice as a reader, holding users.read, is not shown bob's record", "reader", "bob", false],
	["alice as a manager, holding only users.read.any, is shown her own record", "manager", "alice", true],
	["alice as a manager, holding only users.read.any, is shown bob's record", "manager", "bob", true],
	["alice as a guest, owning her record but holding no grant, is not shown it", "guest", "alice", false],
] as const) {
	accessStory.it(title, [signedIn(role)], function* ({ checkRead }) {
		expect(yield* checkRead(owner)).toBe(shown);
	});
}

for (const user of [undefined, null]) {
	accessStory.it(`a signed-out caller passing ${String(user)} as the user is not shown alice's record`, [signedOut(user)], function* ({ checkRead }) {
		expect(yield* checkRead("alice")).toBe(false);
	});
}
