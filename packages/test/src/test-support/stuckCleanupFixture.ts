import { Effect } from "effect";
import { it } from "#it.ts";

it.effect(
	"a test whose cleanup never finishes",
	function* () {
		yield* Effect.addFinalizer(() => Effect.never);
		yield* Effect.never;
	},
	25,
);

it("a test after it", () => undefined);
