import { expect } from "vitest";
import { accessStory } from "#test/accessStory.ts";

accessStory.it(
	"the stored role manager resolves to its declared grants users.read.any and roles.assign, each as a plain name and strength",
	[],
	function* ({ resolve }) {
		expect(yield* resolve("manager")).toStrictEqual({
			permissions: [
				{ name: "users.read", strength: "any" },
				{ name: "roles.assign", strength: "own" },
			],
			role: "manager",
		});
	},
);

accessStory.it("an undeclared stored role is rejected when resolved, not resolved to an empty role", [], function* ({ resolve }) {
	expect(yield* resolve("retired-role")).toBe("rejected as an undeclared role");
});
