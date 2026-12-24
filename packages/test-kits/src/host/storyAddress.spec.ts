import { DateTime } from "effect";
import { expect } from "vitest";
import { behindProxy, letters, without } from "#test/letters.ts";

letters.it(
	"an app that a story starts answers its visitors, its jobs run when the story waits for them, and what the story runs in it is in its logs",
	[],
	function* ({ jobsFinish, sentLogged, writesTo }) {
		yield* writesTo("alice");

		yield* jobsFinish();

		expect(yield* sentLogged()).toStrictEqual(["sent to alice"]);
	},
);

letters.it("an app behind a proxy is visited at its public address", [behindProxy], function* ({ addressSeen }) {
	expect(yield* addressSeen()).toStrictEqual({ asked: "app.example", publicUrl: "https://app.example" });
});

letters.it("a story takes a setting away and reads why the app does not start", [behindProxy, without("TRUSTED_PROXY")], function* ({ refusal }) {
	expect(yield* refusal()).toContain("TRUSTED_PROXY");
});

letters.it("a month passes, and alice is still signed in", [], function* ({ staysSignedIn }) {
	expect(yield* staysSignedIn("alice", "31 days")).toStrictEqual({ now: DateTime.makeUnsafe("2026-11-14T12:00:00Z"), signedIn: "alice" });
});
