import { Effect, Fiber } from "effect";
import { TestClock } from "effect/testing";
import { expect } from "vitest";
import { it } from "@shivaedev/test/it.ts";
import { reportCredential } from "#reportCredential.ts";

const ORIGIN = "https://notes.example.com";

it.effect("a keychain that never answers holds a report back for three seconds, and is asked only once", function* () {
	let lookups = 0;
	const host = {
		bearerToken: Effect.suspend(() => {
			lookups += 1;
			return Effect.never;
		}),
		origin: ORIGIN,
	};
	const first = yield* Effect.forkChild(reportCredential(host));
	yield* TestClock.adjust("3 seconds");
	expect(yield* Fiber.join(first)).toBeNull();

	yield* TestClock.adjust("1 minute");
	const second = yield* Effect.forkChild(reportCredential(host));
	yield* TestClock.adjust("3 seconds");

	expect([yield* Fiber.join(second), lookups]).toStrictEqual([null, 1]);
});

it.effect("a keychain that fails lets the report go without a credential, and the reports of its own failure do not ask it again", function* () {
	let lookups = 0;
	const host = {
		bearerToken: Effect.suspend(() => {
			lookups += 1;
			return Effect.die(new Error("The keychain is locked"));
		}),
		origin: ORIGIN,
	};

	expect([yield* reportCredential(host), yield* reportCredential(host), lookups]).toStrictEqual([null, null, 1]);
});
