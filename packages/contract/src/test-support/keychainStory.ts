import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { reportCredential } from "#reportCredential.ts";

// The phone of a person whose app shows a stored credential with each error report.
export const phones = storyKit({
	clock: "test",
	create: () => {
		const keychain = { answer: Effect.succeed("alice's credential"), asked: 0 };
		const bearerToken = Effect.suspend(() => {
			keychain.asked += 1;
			return keychain.answer;
		});
		return Effect.succeed({ host: { bearerToken, origin: "https://notes.example.com" }, keychain });
	},
	name: "a phone with a keychain",
	stages: ["phone"],
	verbs: ({ host, keychain }) => ({
		keychainAsked: () => Effect.sync(() => keychain.asked),
		// A report leaves with what the keychain gave within this time, and stays "waiting" for as long as it does not leave.
		reportsWithin: Effect.fnUntraced(function* (seconds: number) {
			const report = yield* Effect.forkChild(reportCredential(host));
			yield* TestClock.adjust(seconds * 1000);
			return report.pollUnsafe() === undefined ? "waiting" : yield* Fiber.join(report);
		}),
	}),
});

export const hangs = phones.trait("phone", "the keychain never answers", ({ keychain }) =>
	Effect.sync(() => {
		keychain.answer = Effect.never;
	}),
);

export const isLocked = phones.trait("phone", "the keychain is locked", ({ keychain }) =>
	Effect.sync(() => {
		keychain.answer = Effect.die(new Error("The keychain is locked"));
	}),
);
