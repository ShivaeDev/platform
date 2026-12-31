import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { publishedServedByFake, signedIn } from "#test/notes-app/traits.ts";

notesApp.it(
	"an app that serves its published module through hand-written handlers, which would skip the module's read policy, does not start and is told how to register it",
	[],
	function* ({ startsRegistering }) {
		expect(yield* startsRegistering("hand-written handlers for the published module")).toBe(
			"Module \"published\" serves published.own through hand-written handlers instead of its generated ones, which check each query's read policy with the module's services. Register it as `module:` instead of `group` and `handlers`.",
		);
	},
);

notesApp.it(
	"an app with one queue declared by two of its registrations does not start and names both, the published module by its name and the other by its admin page",
	[],
	function* ({ startsRegistering }) {
		expect(yield* startsRegistering("the queue notes.digest twice")).toBe(
			'Queue "notes.digest" is declared by both "published" and "admin.statistics".',
		);
	},
);

notesApp.it(
	"a test's fake for the published module answers alice, while the module's own policy still denies a visitor",
	[signedIn("alice"), publishedServedByFake],
	function* ({ reads }) {
		yield* outcomes([
			["alice", () => reads("alice", "published notes"), "a fake note"],
			["a visitor", () => reads("a visitor", "published notes", "alice"), "failed with query read denied"],
		]);
	},
);
