import type { ResourceNames } from "#resource/names.ts";

export function resourceStory({ name }: ResourceNames) {
	return `import { expect } from "vitest";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app } from "#modules/${name}/test-support/app.ts";

app.it("bob cannot list what alice added", [], function* ({ adds, lists }) {
	yield* adds("alice", { title: "Alice's private item" });

	expect(yield* lists("bob")).toStrictEqual([]);
});

app.it("a visitor who is not signed in can neither add nor list", [], function* ({ adds, lists }) {
	yield* outcomes([
		["adding", () => answered(adds("a visitor", { title: "Anonymous item" })), "failed with unauthorized"],
		["listing", () => answered(lists("a visitor")), "failed with unauthorized"],
	]);
});
`;
}
