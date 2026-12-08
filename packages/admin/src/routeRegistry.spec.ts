import { expect } from "vitest";
import { registrationStory } from "#test/story.ts";

for (const composition of ["together", "modules"] as const) {
	for (const [left, right] of [
		[{ path: "/admin/jobs/$id" }, { path: "/admin/jobs/export" }],
		[{ path: "/admin/jobs/$id/edit" }, { path: "/admin/jobs/export/$tab" }],
	] as const) {
		for (const routes of [
			[left, right],
			[right, left],
		] as const) {
			registrationStory.it(
				`overlapping routes ${routes[0].path} and ${routes[1].path} are refused ${composition}`,
				[],
				function* ({ composeRoutes }) {
					expect(yield* composeRoutes(composition, ...routes)).toMatch(/^Overlapping admin paths:/u);
				},
			);
		}
	}
}

registrationStory.it("composition refuses the same list path with a trailing slash", [], function* ({ composeRoutes }) {
	expect(yield* composeRoutes("together", { path: "/admin/jobs" }, { path: "/admin/jobs/" })).toBe("Duplicate admin path: /admin/jobs");
});

registrationStory.it("distinct descendants and adjacent page names compose", [], function* ({ composeRoutes }) {
	expect(
		yield* composeRoutes(
			"together",
			{ path: "/admin/jobs/" },
			{ path: "/admin/jobs/$id/edit" },
			{ path: "/admin/jobs/export" },
			{ path: "/admin/jobs-archive" },
		),
	).toBe("composed");
});
