import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, signedIn } from "#test/notes-app/traits.ts";

const NUMBERS = [{ tag: "admin.statistics.titles" }];

notesApp.it(
	"the numbers of the statistics page are for reviewers: a visitor and bob get none, and alice none once she is no reviewer or the session store is down",
	[signedIn("alice", "bob"), hasRole("alice", "reviewer")],
	function* ({ callsTogether, roleBecomes, storeGoesDown }) {
		yield* outcomes([
			["alice's numbers", () => callsTogether(NUMBERS, "alice"), { body: expect.stringContaining("0 notes on 0 lists") }],
			["bob's numbers", () => callsTogether(NUMBERS, "bob"), { body: expect.stringContaining('"_tag":"Forbidden"'), cached: "private, no-store" }],
			[
				"a visitor's numbers",
				() => callsTogether(NUMBERS, "nobody"),
				{ body: expect.stringContaining('"_tag":"Unauthorized"'), cached: "private, no-store" },
			],
		]);

		yield* roleBecomes("alice", "member");

		expect(yield* callsTogether(NUMBERS, "alice")).toMatchObject({
			body: expect.stringContaining('"_tag":"Forbidden"'),
			cached: "private, no-store",
		});

		yield* roleBecomes("alice", "reviewer");
		yield* storeGoesDown();

		expect(yield* callsTogether(NUMBERS, "alice")).toMatchObject({
			body: expect.stringContaining('"_tag":"AuthUnavailable"'),
			cached: "private, no-store",
		});
	},
);
