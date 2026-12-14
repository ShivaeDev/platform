import { Effect, Option, Path } from "effect";
import { setting } from "#server/release/setting.ts";

// A program of the Java that Gradle uses: the one in JAVA_HOME, else the first on the PATH.
export const javaTool = Effect.fn("Native.javaTool")(function* (name: string) {
	const path = yield* Path.Path;
	return Option.match(yield* setting("JAVA_HOME"), { onNone: () => name, onSome: (home) => path.join(home, "bin", name) });
});
