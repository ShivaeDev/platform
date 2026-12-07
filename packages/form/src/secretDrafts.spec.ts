import { expect } from "@effect/vitest";
import { Effect, Redacted } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { secrets, secretsInitial, sentSecrets, sentSpareSecrets } from "#test/drafts.ts";

secrets.it(
	"a reopened draft restores plain edits but leaves top-level and nested Redacted fields at their initial values, and the save never sends the stored placeholder",
	[secrets.draftsStored()],
	function* ({ enter, reopen, secretsHeld, serverReceived, shown, storedDraft, submit }) {
		yield* enter("name", "Second");
		yield* enter("password", Redacted.make("hunter2"));
		yield* enter("vault", { label: "Office", pin: Redacted.make("4321") });

		expect(yield* storedDraft()).toStrictEqual({ backup: { label: "Spare" }, name: "Second", vault: { label: "Office" } });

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

secrets.it(
	"a reopened draft leaves an optional Redacted field and a Redacted field under NullOr at their initial values",
	[secrets.draftsStored()],
	function* ({ enter, reopen, serverReceived, spareSecretsHeld, storedDraft, submit }) {
		yield* enter("recovery", Redacted.make("r3c0very"));
		yield* enter("backup", { label: "Drawer", pin: Redacted.make("2468") });

		expect(yield* storedDraft()).toStrictEqual({ backup: { label: "Drawer" }, name: "First", vault: { label: "Home" } });

		yield* reopen(secretsInitial);
		yield* submit();

		yield* outcomes([
			["held spare secrets", () => spareSecretsHeld(), { backupPin: "", recovery: "absent" }],
			["submitted spare secrets", () => serverReceived().pipe(Effect.map(sentSpareSecrets)), [{ backupPin: "", recovery: "absent" }]],
		]);
	},
);
