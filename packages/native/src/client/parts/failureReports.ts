import { Effect } from "effect";
import { sendErrorReport } from "@shivaedev/contract/adapters/sendErrorReport.ts";
import { installedBuild } from "#client/adapters/phoneCalls.ts";
import type { NativeFailed } from "#client/NativeFailed.ts";

// Writes each failure to the host's error log, once for as long as the page runs. What the host did not take is told again next time.
export const failureReports = Effect.gen(function* () {
	const told = new Set<string>();
	const { number, system } = yield* installedBuild;
	return Effect.fnUntraced(function* ({ cause, message }: Pick<NativeFailed, "cause" | "message">) {
		const reason = cause instanceof Error ? `${message}: ${cause.message}` : message;
		yield* Effect.logWarning(reason, cause);
		if (told.has(reason)) {
			return true;
		}
		told.add(reason);
		const taken = (yield* sendErrorReport({ kind: "error", message: `${reason} (${system} build ${number})` })) === "taken";
		if (!taken) {
			told.delete(reason);
		}
		return taken;
	});
});

export type FailureReport = Effect.Success<typeof failureReports>;
