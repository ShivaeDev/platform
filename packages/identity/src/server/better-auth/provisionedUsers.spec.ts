import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { app } from "#test/app/story.ts";

const LIMITS = "failed with ADMIN_PASSWORD must be 8 to 128 characters long";
const NOT_LOCAL = "failed with Demo seeding requires a local PostgreSQL database URL";

app.it(
	"the admin step makes alice an owner who signs in with the configured password, running it again changes nothing, and only a deployment has to name PUBLIC_URL",
	[],
	function* ({ passwordSignIn, people, provisionsAdmin }) {
		yield* outcomes([
			["an empty password", () => provisionsAdmin("alice", ""), LIMITS],
			["seven characters", () => provisionsAdmin("alice", "seven77"), LIMITS],
			["129 characters", () => provisionsAdmin("alice", "p".repeat(129)), LIMITS],
			[
				"a deployment without PUBLIC_URL",
				() => provisionsAdmin("alice", undefined, { "NODE_ENV": "production" }),
				expect.stringContaining("PUBLIC_URL"),
			],
			["the people after four refusals", () => people(), []],
			["a good password", () => provisionsAdmin("alice"), "provisioned"],
			["another password", () => provisionsAdmin("alice", "another-admin-password"), "provisioned"],
			["the people", () => people(), ["Administrator is owner"]],
			["alice, with the first password", () => passwordSignIn("alice"), "signed in"],
		]);
	},
);

app.it(
	"the admin step refuses an address that somebody signed up with and never confirmed, and that account stays a member",
	[],
	function* ({ people, provisionsAdmin, signUp }) {
		yield* signUp("alice");

		yield* outcomes([
			[
				"the admin step",
				() => provisionsAdmin("alice"),
				"failed with ADMIN_EMAIL alice@example.test belongs to an account whose address is not verified; verify it or choose another address",
			],
			["the people", () => people(), ["alice is member"]],
		]);
	},
);

app.it(
	"the demo seed runs as each persona and reads rows by the app's names, and a second run brings a changed role back but keeps names and passwords",
	[],
	function* ({ becomes, passwordSignIn, people, runsSeed }) {
		const alice = {
			email: "alice@example.test",
			name: "alice",
			permissions: ["admin.roles.assign"],
			role: "deputy",
			row: { seededUserId: "alice" },
			sameUser: true,
		};
		const bob = { email: "bob@example.test", name: "bob", permissions: ["notes.read"], role: "member", row: { seededUserId: "bob" }, sameUser: true };
		const personas = [
			{ name: "alice", role: "deputy", signsInAs: "alice" },
			{ name: "bob", role: "member", signsInAs: "bob" },
		] as const;

		yield* outcomes([
			["the first run", () => runsSeed(personas), { answer: "seeded", ran: [alice, bob] }],
			["bob is promoted", () => becomes("bob", "owner"), "assigned"],
			[
				"a run that declares other names and passwords",
				() => runsSeed(personas.map((persona) => ({ ...persona, name: `${persona.name} renamed`, password: "another-demo-password" }))),
				{ answer: "seeded", ran: [alice, bob] },
			],
			["the people", () => people(), ["alice is deputy", "bob is member"]],
			["alice, with the first password", () => passwordSignIn("alice"), "signed in"],
			["bob, with the first password", () => passwordSignIn("bob"), "signed in"],
		]);
	},
);

app.it("the demo seed touches no database but a local one", [], function* ({ people, runsSeed }) {
	const personas = [{ name: "alice", role: "member", signsInAs: "alice" }] as const;
	const refused = { answer: NOT_LOCAL, ran: [] };
	yield* outcomes([
		["another host", () => runsSeed(personas, { "DATABASE_URL": "postgresql://demo:password@database.example.test/demo" }), refused],
		[
			"another host in the query",
			() => runsSeed(personas, { "DATABASE_URL": "postgresql://demo:password@127.0.0.1/demo?host=database.example.test" }),
			refused,
		],
		[
			"another address in the query",
			() => runsSeed(personas, { "DATABASE_URL": "postgresql://demo:password@localhost/demo?hostaddr=192.0.2.1" }),
			refused,
		],
		["a named service", () => runsSeed(personas, { "DATABASE_URL": "postgresql://demo:password@localhost/demo?service=production" }), refused],
		["a web address", () => runsSeed(personas, { "DATABASE_URL": "https://localhost/demo" }), refused],
		["no address at all", () => runsSeed(personas, { "DATABASE_URL": "not-a-database-url" }), refused],
		["the people", () => people(), []],
	]);
});
