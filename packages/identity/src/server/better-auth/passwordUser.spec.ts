import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { passwordMember, singleConnectionApp } from "#test/app/story.ts";

singleConnectionApp.it(
	"an app with a single database connection signs alice in and answers her on that one",
	[passwordMember("alice")],
	function* ({ databaseConnections, passwordSignIn, sees }) {
		yield* outcomes([
			["alice", () => passwordSignIn("alice"), "signed in"],
			["her next request", () => sees({ cookie: "alice" }), { user: { name: "alice" } }],
			["connections", () => databaseConnections(), 1],
		]);
	},
);
