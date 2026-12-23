import { expect } from "vitest";
import { accessStory, signedIn } from "#test/accessStory.ts";

for (const [role, grants, withheld] of [
	["reader", ["users.read", "jobs.read"], "users.read.any, roles.assign or jobs.read.details"],
	["manager", ["users.read", "users.read.any", "roles.assign"], "jobs.read or jobs.read.details"],
	["guest", [], "any grant"],
] as const) {
	accessStory.it(
		`alice as a ${role} is shown exactly ${grants.length === 0 ? "nothing" : grants.join(" and ")}, not ${withheld}`,
		[signedIn(role)],
		function* ({ shownGrants }) {
			expect(yield* shownGrants()).toStrictEqual(grants);
		},
	);
}
