import * as Effect from "effect/Effect";
import { recordConsoleLog } from "#server/recordConsoleLog.ts";

const LINE = "Unhandled error in atom finalizer";

function logged(args: readonly unknown[]): boolean {
	return args.some((arg) => typeof arg === "string" && arg.includes(LINE));
}

function shown(args: readonly unknown[]): string {
	return args
		.filter((arg) => typeof arg === "string")
		.join(" ")
		.split("\n")
		.slice(0, 12)
		.join("\n");
}

function checked(lines: readonly (readonly unknown[])[]) {
	if (lines.length === 0) {
		return Effect.void;
	}
	return Effect.die(
		new Error(
			[
				`The story logged "${LINE}" ${lines.length === 1 ? "once" : `${lines.length} times`}; the first:`,
				shown(lines[0] ?? []),
				"help: an atom's finalizer failed, most often by reading an atom after its registry was disposed. Fix the atom that owns the finalizer.",
			].join("\n"),
		),
	);
}

// Effect's default logger prints an atom finalizer's failure through console.log and leaves the story passing, so the story fails on that line.
export const failOnAtomFinalizerLog = Effect.gen(function* () {
	const lines = yield* recordConsoleLog(logged);
	yield* Effect.addFinalizer(() => Effect.suspend(() => checked(lines)));
});
