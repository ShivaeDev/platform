import { expect } from "@effect/vitest";
import { Effect, Redacted } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { secrets, sentPasswords } from "#test/drafts.ts";

secrets.it(
	"a reopened draft restores the name but leaves the Redacted password at its initial value, and the save never sends the stored placeholder",
	[secrets.draftsStored()],
	function* ({ enter, passwordHeld, reopen, serverReceived, shown, storedDraft, submit }) {
		yield* enter("name", "Second");
		yield* enter("password", Redacted.make("hunter2"));

		expect(yield* storedDraft()).toStrictEqual({ name: "Second" });

		yield* reopen({ name: "First", password: Redacted.make("") });
		yield* submit();

		yield* outcomes([
			["shown name", () => shown("name"), "Second"],
			["held password", () => passwordHeld(), ""],
			["submitted passwords", () => serverReceived().pipe(Effect.map(sentPasswords)), [""]],
		]);
	},
);
