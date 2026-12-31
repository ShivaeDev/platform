import { Effect, FileSystem, Path } from "effect";
import { isPurposeName } from "#isPurposeName.ts";
import type { NativeApp } from "#NativeApp.ts";
import { nativeOrigins } from "#nativeOrigins.ts";
import { partsOf } from "#projects/partsOf.ts";
import type { PlistDict } from "#projects/plist.ts";
import { configProblems } from "#server/release/bundledConfig.ts";
import { checkExtension } from "#server/release/ios/checkExtension.ts";
import { readSigned } from "#server/release/ios/readSigned.ts";
import { signedProblems } from "#server/release/ios/signedProblems.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { refuseSignedFile } from "#server/release/refuseSignedFile.ts";
import { unpack } from "#server/release/unpack.ts";

function entitlementsOf(app: NativeApp): PlistDict {
	return Object.assign({}, ...partsOf(app).map(({ ios }) => ios?.entitlements));
}

// What iOS asks the person for has to be explained in the app's properties, so an explanation there is a permission.
function permissionsIn(properties: Readonly<Record<string, unknown>>): readonly string[] {
	return Object.keys(properties).filter(isPurposeName);
}

// Compares the signed app with the declaration and the command, and answers with what a person should know of it.
export const checkApp = Effect.fn("Native.checkApp")(function* (request: ReleaseRequest, file: string, team: string) {
	const { app, build, version } = request;
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.join(path.dirname(file), "app");
	yield* unpack(file, folder);
	const bundle = path.join(folder, "Payload/App.app");
	const signed = yield* readSigned(bundle);
	const extensions = partsOf(app).flatMap(({ ios }) => ios?.extensions ?? []);
	const inside = yield* Effect.forEach(extensions, (extension) => checkExtension(extension, request, bundle, team));
	const expected = partsOf(app).flatMap(({ ios }) => permissionsIn(ios?.info ?? {}));
	const permissions = permissionsIn(signed.properties);
	yield* refuseSignedFile([
		...signedProblems(signed, { build, entitlements: entitlementsOf(app), id: app.id, team, version }),
		...inside.flat(),
		...configProblems(yield* fs.readFileString(path.join(bundle, "capacitor.config.json")), app),
		...expected.filter((name) => !permissions.includes(name)).map((name) => `it does not explain ${name}`),
		...permissions.filter((name) => !expected.includes(name)).map((name) => `it asks for ${name}, which the declaration does not`),
	]);
	return `page ${nativeOrigins(app)[0]}, ${permissions.length === 0 ? "no permissions" : `permissions ${permissions.join(", ")}`}`;
});
