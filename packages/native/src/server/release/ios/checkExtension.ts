import { Effect, Path } from "effect";
import type { AppExtension } from "#projects/Part.ts";
import { readSigned } from "#server/release/ios/readSigned.ts";
import { signedProblems } from "#server/release/ios/signedProblems.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";

// App Store Connect refuses an extension with another version than the app's, and iOS never runs one that lacks what it needs.
export const checkExtension = Effect.fn("Native.checkExtension")(function* (
	{ entitlements, id, name }: AppExtension,
	{ build, version }: ReleaseRequest,
	app: string,
	team: string,
) {
	const path = yield* Path.Path;
	const signed = yield* readSigned(path.join(app, `PlugIns/${name}.appex`));
	return signedProblems(signed, { build, entitlements, id, team, version }).map((problem) => `of its extension ${name}, ${problem}`);
});
