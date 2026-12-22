import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { adminAccount, adminHost } from "#modules/notes/test-support/admin/host.ts";

adminHost.it(
	"olivia, the last owner, is refused her own demotion and stays owner",
	[adminAccount("olivia", "owner")],
	function* ({ changesRole, users }) {
		const demotion = yield* changesRole("olivia", "olivia", "admin");

		yield* outcomes([
			["olivia's demotion", demotion, "last owner"],
			["users", () => users("olivia"), { users: [{ email: "olivia@app.test", role: "owner" }] }],
		]);
	},
);

adminHost.it(
	"when alice and bob, the only owners, demote themselves at once, one demotion is refused and one owner remains",
	[adminAccount("alice", "owner"), adminAccount("bob", "owner")],
	function* ({ changesRole, owners }) {
		const demotions = yield* Effect.all([changesRole("alice", "alice", "admin"), changesRole("bob", "bob", "admin")], { concurrency: "unbounded" });

		yield* outcomes([
			["demotions", demotions, expect.arrayContaining(["changed", "last owner"])],
			["owners", () => owners("alice"), "one owner"],
		]);
	},
);
