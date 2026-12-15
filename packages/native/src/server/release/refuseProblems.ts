import { Effect, PlatformError, Result } from "effect";
import { ReleaseRefused } from "#server/release/Refused.ts";

function problemsOf(failure: unknown): readonly string[] {
	if (failure instanceof ReleaseRefused) {
		return failure.problems;
	}
	if (!PlatformError.isPlatformError(failure)) {
		return [];
	}
	const { reason } = failure;
	return reason._tag === "PermissionDenied" && reason.pathOrDescriptor !== undefined
		? [`Let your user read ${String(reason.pathOrDescriptor)}; the check was denied access to it`]
		: [`Remove the cause of this error, then run the command again: ${failure.message}`];
}

// Refuses with the problems of every check that found one, so the person sees them all at once.
export const refuseProblems = Effect.fn("Native.refuseProblems")(function* (checks: Readonly<Record<string, Result.Result<unknown, unknown>>>) {
	const problems = Object.values(checks).flatMap((check) => (Result.isFailure(check) ? problemsOf(check.failure) : []));
	if (problems.length > 0) {
		return yield* new ReleaseRefused({ problems: [...new Set(problems)] });
	}
});
