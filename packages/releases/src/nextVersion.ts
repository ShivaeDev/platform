import { Effect } from "effect";
import { ReleaseError } from "#error.ts";
import type { Bump } from "#model.ts";

const parseVersion = Effect.fn("Releases.parseVersion")(function* (name: string, version: string) {
	const match = /^(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)$/u.exec(version);
	if (match === null) {
		return yield* new ReleaseError({ message: `${name}: use a stable major.minor.patch version before planning a release; found ${version}.` });
	}
	return [Number(match.groups?.major), Number(match.groups?.minor), Number(match.groups?.patch)] as const;
});

export const nextVersion = Effect.fn("Releases.nextVersion")(function* (name: string, version: string, bump: Bump) {
	const [major, minor, patch] = yield* parseVersion(name, version);
	if (bump === "major") {
		return `${major + 1}.0.0`;
	}
	return bump === "minor" ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
});
