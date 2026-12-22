import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { required } from "#test/required.ts";

required.it("each field says what is missing in the words its schema has for it", [], function* ({ feedbackOn, submit }) {
	yield* submit();

	yield* outcomes([
		["code", () => feedbackOn("code"), "Expected a value with a length of at least 3"],
		["name", () => feedbackOn("name"), "Required"],
		["slug", () => feedbackOn("slug"), "Choose a slug"],
	]);
});
