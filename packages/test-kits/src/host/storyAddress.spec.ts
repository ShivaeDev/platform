import { expect } from "vitest";
import { behindProxy, letters, without } from "#test/letters.ts";

letters.it(
	"an app that a story starts answers its visitors, and its jobs run when the story waits for them",
	[],
	function* ({ jobsFinish, sent, writesTo }) {
		yield* writesTo("alice");

		yield* jobsFinish();

		expect(yield* sent()).toStrictEqual(["alice"]);
	},
);

letters.it("an app behind a proxy is visited at its public address", [behindProxy], function* ({ addressSeen }) {
	expect(yield* addressSeen()).toStrictEqual({ asked: "app.example", publicUrl: "https://app.example" });
});

letters.it("a story takes a setting away and reads why the app does not start", [behindProxy, without("TRUSTED_PROXY")], function* ({ refusal }) {
	expect(yield* refusal()).toContain("TRUSTED_PROXY");
});
