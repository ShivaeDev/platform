import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { passwordMember, singleConnectionApp } from "#test/app/story.ts";

singleConnectionApp.it(
	"an app with a single database connection and Better Auth's own password hashing signs alice in, answers her on that one, and refuses a wrong password",
	[passwordMember("alice")],
	function* ({ databaseConnections, passwordSignIn, sees }) {
		yield* outcomes([
			["alice", () => passwordSignIn("alice"), "signed in"],
			["with a wrong password", () => passwordSignIn("alice", { password: "wrong-password" }), "INVALID_EMAIL_OR_PASSWORD"],
			["her next request", () => sees({ cookie: "alice" }), { user: { name: "alice" } }],
			["connections", () => databaseConnections(), 1],
		]);
	},
);
