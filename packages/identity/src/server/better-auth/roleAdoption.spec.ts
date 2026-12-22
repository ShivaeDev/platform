import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { beforeRoles, signedInAs, withoutRole } from "#test/app/memberTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

const ROLE_COLUMN = [{ default: "'member'::text", nullable: "NO", type: "text" }];

app.it(
	"an app that gains roles gives its members the default role without a backfill, and then its first owner",
	[signedIn("alice", "bob"), beforeRoles],
	function* ({ becomes, clientSession, migrates, people, roleColumn }) {
		yield* outcomes([["the role column before", () => roleColumn(), []]]);

		yield* migrates();

		yield* outcomes([
			["the role column", () => roleColumn(), ROLE_COLUMN],
			["alice's page", () => clientSession({ cookie: "alice" }), { role: "member" }],
			["alice becomes the first owner", () => becomes("alice", "owner"), "assigned"],
			["the people", () => people(), ["alice is owner", "bob is member"]],
		]);
	},
);

app.it(
	"a migration that finds alice without a role gives her the default one, keeps the owner and lets no newcomer sign up as one",
	[signedInAs({ alice: "member", owner: "owner" }), withoutRole("alice")],
	function* ({ migrates, people, roleColumn, signUp }) {
		yield* outcomes([["the people before", () => people(), "failed with auth unavailable"]]);

		yield* migrates();

		yield* outcomes([
			["dana signs up as owner", () => signUp("dana", { role: "owner" }), "FIELD_NOT_ALLOWED"],
			["dana signs up", () => signUp("dana"), "signed up"],
			["the people", () => people(), ["alice is member", "dana is member", "owner is owner"]],
			["the role column", () => roleColumn(), ROLE_COLUMN],
		]);
	},
);
