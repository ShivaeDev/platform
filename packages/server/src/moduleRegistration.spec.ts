import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, publishedServedByFake, publishedServedByHand, queueDeclaredTwice, signedIn, wrote } from "#test/notes-app/traits.ts";

notesApp.it(
	"the statistics page, which the app registers with nothing beside it, answers olivia, who may read every note, and refuses bob and a visitor",
	[signedIn("bob", "olivia"), hasRole("olivia", "owner"), wrote("alice", "Buy milk"), wrote("bob", "Call mum")],
	function* ({ reads }) {
		yield* outcomes([
			["olivia", () => reads("olivia", "statistics"), "2 notes on 2 lists"],
			["bob", () => reads("bob", "statistics"), "failed with forbidden"],
			["a visitor", () => reads("a visitor", "statistics"), "failed with unauthorized"],
		]);
	},
);

notesApp.it(
	"an app that serves its published module through hand-written handlers, which would skip the module's read policy, does not start and is told how to register it",
	[publishedServedByHand],
	function* ({ startup }) {
		expect(yield* startup()).toBe(
			"Module \"published\" serves published.own through hand-written handlers instead of its generated ones, which check each query's read policy with the module's services. Register it as `module:` instead of `group` and `handlers`.",
		);
	},
);

notesApp.it(
	"an app with one queue declared by two of its registrations does not start and names both, the published module by its name and the other by its admin page",
	[queueDeclaredTwice],
	function* ({ startup }) {
		expect(yield* startup()).toBe('Queue "notes.digest" is declared by both "published" and the registration of admin page /admin/statistics.');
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
