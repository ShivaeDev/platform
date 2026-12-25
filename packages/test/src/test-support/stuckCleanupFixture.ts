import { Effect } from "effect";
import { vi } from "vitest";
import { it } from "#it.ts";

// Every real millisecond counts as a second, so the five seconds a stuck cleanup gets pass at once.
vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
setInterval(() => vi.advanceTimersByTime(1000), 1);

it.effect(
	"a test whose cleanup never finishes",
	function* () {
		yield* Effect.addFinalizer(() => Effect.never);
		yield* Effect.never;
	},
	25,
);

it("a test after it", () => undefined);
