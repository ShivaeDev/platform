import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accessStory } from "#test/accessStory.ts";

accessStory.it("the stored names of the first and the last declared role decode to those roles", [], function* ({ decodeRole }) {
	yield* outcomes([
		["the first", () => decodeRole("reader"), "reader"],
		["the last", () => decodeRole("guest"), "guest"],
	]);
});

accessStory.it("an undeclared stored role is rejected when decoded", [], function* ({ decodeRole }) {
	expect(yield* decodeRole("retired-role")).toBe("rejected as an undeclared role");
});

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
