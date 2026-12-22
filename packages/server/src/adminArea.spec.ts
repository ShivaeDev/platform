import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { hasRole, servesSite, signedIn } from "#test/notes-app/traits.ts";

const alice = { headers: { accept: "text/html", cookie: "session=alice" } };
const PAGE = "/admin/statistics";
const REFUSED = { body: "", cached: "private, no-store" };
const NUMBERS = [{ tag: "admin.statistics.titles" }];

notesApp.it(
	"the statistics page and its numbers are for reviewers: a visitor and bob get neither, and alice neither once she is no reviewer or the session store is down",
	[servesSite, signedIn("alice", "bob"), hasRole("alice", "reviewer")],
	function* ({ asksFor, callsTogether, roleBecomes, storeGoesDown }) {
		yield* outcomes([
			["alice's page", () => asksFor(PAGE, alice), { body: "the app", status: 200 }],
			["alice's numbers", () => callsTogether(NUMBERS, "alice"), { body: expect.stringContaining("0 notes on 0 lists") }],
			["bob's page", () => asksFor(PAGE, { headers: { accept: "text/html", cookie: "session=bob" } }), { ...REFUSED, status: 403 }],
			["bob's numbers", () => callsTogether(NUMBERS, "bob"), { body: expect.stringContaining('"_tag":"Forbidden"'), cached: "private, no-store" }],
			["a visitor's page", () => asksFor(PAGE, { headers: { accept: "text/html" } }), { ...REFUSED, status: 401 }],
			[
				"a visitor's numbers",
				() => callsTogether(NUMBERS, "nobody"),
				{ body: expect.stringContaining('"_tag":"Unauthorized"'), cached: "private, no-store" },
			],
		]);

		yield* roleBecomes("alice", "member");

		yield* outcomes([
			["alice's page as a member", () => asksFor(PAGE, alice), { ...REFUSED, status: 403 }],
			[
				"her numbers as a member",
				() => callsTogether(NUMBERS, "alice"),
				{ body: expect.stringContaining('"_tag":"Forbidden"'), cached: "private, no-store" },
			],
		]);

		yield* roleBecomes("alice", "reviewer");
		yield* storeGoesDown();

		yield* outcomes([
			["alice's page in the outage", () => asksFor(PAGE, alice), { ...REFUSED, status: 503 }],
			[
				"her numbers in the outage",
				() => callsTogether(NUMBERS, "alice"),
				{ body: expect.stringContaining('"_tag":"AuthUnavailable"'), cached: "private, no-store" },
			],
		]);
	},
);
