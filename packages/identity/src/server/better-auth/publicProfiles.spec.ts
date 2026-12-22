import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NOBODY } from "#test/app/directoryVerbs.ts";
import { app, signedIn } from "#test/app/story.ts";

app.it(
	"a profile shows a person's name and image as they are now and nothing else, and one lookup reads the storage once",
	[signedIn("alice", "bob")],
	function* ({ profileReads, profilesOf, renames }) {
		yield* renames("alice", "Alice Liddell", "https://example.test/alice.png");
		const alice = { id: "alice", image: "https://example.test/alice.png", name: "Alice Liddell" };

		yield* outcomes([
			["nobody", () => profilesOf(), []],
			["the reads for nobody", () => profileReads(), []],
		]);
		const profiles = yield* profilesOf("alice", "bob", "alice", "nobody");

		expect(profiles).toStrictEqual([alice, { id: "bob", image: null, name: "bob" }]);
		yield* outcomes([["the reads", () => profileReads(), [["alice", "bob", NOBODY]]]]);
	},
);

app.it(
	"while the provider is down a profile lookup says only that, and the log keeps the reason without its secrets",
	[signedIn("alice")],
	function* ({ loggedFailures, profilesOf, providerFails }) {
		yield* providerFails();

		yield* outcomes([
			["the answer", () => profilesOf("alice"), { cause: undefined, failure: "AuthUnavailable: Authentication is temporarily unavailable" }],
			[
				"the log",
				() => loggedFailures(),
				[{ cause: "password=<redacted>", cookie: "<redacted>", message: "The provider is down: token=<redacted>" }],
			],
		]);
	},
);
