import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, servesSite, signedIn } from "#test/notes-app/traits.ts";

const PAGE = "/admin/statistics";
const THE_APP = { body: "the app", cached: "no-store", status: 200 };
const NUMBERS = [{ tag: "admin.statistics.titles" }];
const alice = { headers: { accept: "text/html", cookie: "session=alice" } };
const bob = { headers: { accept: "text/html", cookie: "session=bob" } };

notesApp.it(
	"everybody who opens the statistics page gets the app, but its numbers are for reviewers: a visitor and bob get none, and alice none once she is no reviewer or the session store is down",
	[servesSite, signedIn("alice", "bob"), hasRole("alice", "reviewer")],
	function* ({ asksFor, callsTogether, roleBecomes, storeGoesDown }) {
		yield* outcomes([
			["alice's page", () => asksFor(PAGE, alice), THE_APP],
			["alice's numbers", () => callsTogether(NUMBERS, "alice"), { body: expect.stringContaining("0 notes on 0 lists") }],
			["bob's page", () => asksFor(PAGE, bob), THE_APP],
			["bob's numbers", () => callsTogether(NUMBERS, "bob"), { body: expect.stringContaining('"_tag":"Forbidden"'), cached: "private, no-store" }],
			["a visitor's page", () => asksFor(PAGE, { headers: { accept: "text/html" } }), THE_APP],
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

		yield* outcomes([
			["alice's page in the outage", () => asksFor(PAGE, alice), THE_APP],
			[
				"her numbers in the outage",
				() => callsTogether(NUMBERS, "alice"),
				{ body: expect.stringContaining('"_tag":"AuthUnavailable"'), cached: "private, no-store" },
			],
		]);
	},
);
