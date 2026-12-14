import { Effect, Result } from "effect";
import { ReleaseRefused } from "#server/release/Refused.ts";

// Refuses with the problems of every check that found one, so the person sees them all at once.
export const refuseProblems = Effect.fn("Native.refuseProblems")(function* (checks: Readonly<Record<string, Result.Result<unknown, unknown>>>) {
	const problems = Object.values(checks).flatMap((check) =>
		Result.isFailure(check) && check.failure instanceof ReleaseRefused ? check.failure.problems : [],
	);
	if (problems.length > 0) {
		return yield* new ReleaseRefused({ problems: [...new Set(problems)] });
	}
});
