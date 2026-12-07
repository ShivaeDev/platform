import { expect } from "@effect/vitest";
import { Effect, Redacted } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { secrets, secretsInitial, sentSecrets } from "#test/drafts.ts";

secrets.it(
	"a reopened draft restores plain edits but leaves top-level and nested Redacted fields at their initial values, and the save never sends the stored placeholder",
	[secrets.draftsStored()],
	function* ({ enter, reopen, secretsHeld, serverReceived, shown, storedDraft, submit }) {
		yield* enter("name", "Second");
		yield* enter("password", Redacted.make("hunter2"));
		yield* enter("vault", { label: "Office", pin: Redacted.make("4321") });

		expect(yield* storedDraft()).toStrictEqual({ name: "Second", vault: { label: "Office" } });

		yield* reopen(secretsInitial);
		yield* submit();

		yield* outcomes([
			["shown name", () => shown("name"), "Second"],
			["shown vault label", () => shown("vault").pipe(Effect.map((vault) => vault.label)), "Office"],
			["held secrets", () => secretsHeld(), { password: "", pin: "" }],
			["submitted secrets", () => serverReceived().pipe(Effect.map(sentSecrets)), [{ password: "", pin: "" }]],
		]);
	},
);
