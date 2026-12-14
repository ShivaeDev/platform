import { Effect } from "effect";
import { ReleaseFailed } from "#server/release/Failed.ts";

// The last look before the upload, at the file itself, because it is what people install whatever the projects say.
export const refuseSignedFile = Effect.fn("Native.refuseSignedFile")(function* (problems: readonly string[]) {
	if (problems.length > 0) {
		return yield* new ReleaseFailed({
			message: ["The signed file is not what src/nativeApp.ts and the command ask for:", ...problems.map((problem) => `- ${problem}`)].join("\n"),
		});
	}
});

export function difference(what: string, actual: string | undefined, expected: string): readonly string[] {
	return actual === expected ? [] : [`${what} is ${actual ?? "missing"} instead of ${expected}`];
}
