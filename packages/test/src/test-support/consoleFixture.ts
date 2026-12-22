import { Console, Effect, Layer } from "effect";
import * as TestConsole from "effect/testing/TestConsole";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { note } from "#test/lifecycleLog.ts";

for (const clock of ["live", "test"] as const) {
	const { effectApp } = makeEffectIt({ clock, layer: Layer.empty, makeHarness: () => Effect.void });
	for (const name of ["first", "next"]) {
		effectApp(`${name} on the ${clock} clock`, function* () {
			yield* note(`${name} on the ${clock} clock starts with ${JSON.stringify(yield* TestConsole.logLines)}`);
			yield* Console.log(`${name}'s output`);
			yield* note(`${name} on the ${clock} clock captures ${JSON.stringify(yield* TestConsole.logLines)}`);
		});
	}
}
