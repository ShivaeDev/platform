import { Effect } from "effect";
import { it } from "#it.ts";

it.live(
	"a test that fails before a slow cleanup",
	function* () {
		yield* Effect.addFinalizer(() => Effect.sleep(200));
		yield* Effect.fail(new Error("the body failed"));
	},
	25,
);
