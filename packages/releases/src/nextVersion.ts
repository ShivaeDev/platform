import { Effect, SemVer } from "effect";
import { ReleaseError } from "#error.ts";
import type { Bump } from "#model.ts";

export const nextVersion = Effect.fn("Releases.nextVersion")(function* (name: string, version: string, bump: Bump) {
	const current = yield* Effect.fromResult(SemVer.parse(version)).pipe(
		Effect.filterOrFail(({ build, prerelease }) => build.length === 0 && prerelease.length === 0),
		Effect.mapError(
			() => new ReleaseError({ message: `${name}: use a stable major.minor.patch version before planning a release; found ${version}.` }),
		),
	);
	return SemVer.format(SemVer.bump(current, bump));
});
