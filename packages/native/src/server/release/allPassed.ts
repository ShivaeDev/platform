import { PlatformError, Result } from "effect";
import { ReleaseRefused, refuse } from "#server/release/Refused.ts";

function problemsOf(failure: unknown): readonly string[] {
	if (failure instanceof ReleaseRefused) {
		return failure.problems;
	}
	return PlatformError.isPlatformError(failure) ? [`Remove the cause of this error, then run the command again: ${failure.message}`] : [];
}

// What every check found, or the problems of all that found one, so the person sees them at once.
export function allPassed<const T extends Readonly<Record<string, Result.Result<unknown, unknown>>>>(checks: T) {
	const problems = Object.values(checks).flatMap((check) => (Result.isFailure(check) ? problemsOf(check.failure) : []));
	return problems.length === 0 ? Result.all(checks) : Result.fail(refuse(...new Set(problems)));
}
