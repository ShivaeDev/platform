import { Effect, FileSystem, Option, Path, Schema } from "effect";
import type { AppExtension } from "#projects/Part.ts";
import { readSigned } from "#server/release/ios/readSigned.ts";
import { signedProblems } from "#server/release/ios/signedProblems.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { difference } from "#server/release/refuseSignedFile.ts";

const Extension = Schema.Struct({ "NSExtension": Schema.Struct({ "NSExtensionPointIdentifier": Schema.String }) });

// App Store Connect refuses an extension with another version than the app's, and iOS never runs one that lacks what it needs.
export const checkExtension = Effect.fn("Native.checkExtension")(function* (
	{ entitlements, id, name, point }: AppExtension,
	{ build, version }: ReleaseRequest,
	app: string,
	team: string,
) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const bundle = path.join(app, `PlugIns/${name}.appex`);
	if (!(yield* fs.exists(bundle))) {
		return [`it has no extension ${name}`];
	}
	const signed = yield* readSigned(bundle);
	const found = Option.getOrUndefined(Schema.decodeUnknownOption(Extension)(signed.properties));
	return [
		...signedProblems(signed, { build, entitlements, id, team, version }),
		...difference("its kind", found?.NSExtension.NSExtensionPointIdentifier, point),
	].map((problem) => `of its extension ${name}, ${problem}`);
});
