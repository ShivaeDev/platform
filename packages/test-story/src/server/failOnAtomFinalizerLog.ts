import * as Effect from "effect/Effect";
import { vi } from "vitest";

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

// Effect's default logger prints an atom finalizer's failure through console.log and leaves the story passing, so the story fails on that line.
export const failOnAtomFinalizerLog = Effect.acquireRelease(
	Effect.sync(() => vi.spyOn(console, "log")),
	(spy) =>
		Effect.suspend(() => {
			const lines = spy.mock.calls.filter(logged);
			spy.mockRestore();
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
		}),
);
