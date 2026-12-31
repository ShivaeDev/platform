import { Effect, FileSystem, Path } from "effect";
import { partsOf } from "#projects/partsOf.ts";
import { plist } from "#projects/plist.ts";
import { buildTool } from "#server/release/buildTool.ts";
import type { AppleKey } from "#server/release/ios/AppleKey.ts";
import { signedEntitlements } from "#server/release/ios/signedEntitlements.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";

const JOBS = ["-jobs", "2"];

// Xcode signs an archive with a development profile, which Apple gives only to a team with a registered device. So the archive stays
// unsigned, and the export signs it for the store. The export takes the entitlements of the app and of each extension from their signatures, which is
// why both get one of no certificate that carries them. The app comes last, because its signature covers what is inside it.
export const buildArchive = Effect.fn("Native.buildArchive")(function* (
	{ app: declared, build, root, version }: ReleaseRequest,
	team: string,
	folder: string,
) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const archive = path.join(folder, "App.xcarchive");
	const options = { cwd: root, env: { "TMPDIR": folder } };
	const project = ["-project", "ios/App/App.xcodeproj", "-scheme", "App", "-configuration", "Release", "-destination", "generic/platform=iOS"];
	const settings = [`DEVELOPMENT_TEAM=${team}`, `CURRENT_PROJECT_VERSION=${build}`, `MARKETING_VERSION=${version}`, "CODE_SIGNING_ALLOWED=NO"];
	const places = ["-derivedDataPath", "ios/DerivedData", "-archivePath", archive];
	yield* buildTool("The iOS build", "xcodebuild", [...project, ...places, ...settings, ...JOBS, "-quiet", "archive"], options);
	const app = path.join(archive, "Products/Applications/App.app");
	const extensions = partsOf(declared).flatMap(({ ios }) => ios?.extensions ?? []);
	for (const { bundle, name } of [
		...extensions.map((each) => ({ bundle: path.join(app, `PlugIns/${each.name}.appex`), name: each.name })),
		{ bundle: app, name: "App" },
	]) {
		const source = path.join(root, "ios/App", name, `${name}.entitlements`);
		const entitlements = path.join(folder, `${name}.entitlements`);
		const carries = yield* fs.exists(source);
		if (carries) {
			yield* fs.writeFileString(entitlements, signedEntitlements(yield* fs.readFileString(source), team));
		}
		const carried = carries ? ["--entitlements", entitlements] : [];
		yield* buildTool("Adding the app's entitlements", "codesign", ["--force", "--sign", "-", ...carried, bundle], options);
	}
	return archive;
});

export const signArchive = Effect.fn("Native.signArchive")(function* (root: string, team: string, key: AppleKey, archive: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.dirname(archive);
	const options = path.join(folder, "ExportOptions.plist");
	const exported = path.join(folder, "export");
	yield* fs.writeFileString(
		options,
		plist({ manageAppVersionAndBuildNumber: false, method: "app-store-connect", signingStyle: "automatic", "teamID": team }),
	);
	const places = ["-archivePath", archive, "-exportPath", exported, "-exportOptionsPlist", options];
	const login = ["-authenticationKeyPath", key.file, "-authenticationKeyID", key.id, "-authenticationKeyIssuerID", key.issuer];
	yield* buildTool("Signing for the App Store", "xcodebuild", ["-exportArchive", ...places, "-allowProvisioningUpdates", ...login], {
		cwd: root,
		env: { "TMPDIR": folder },
	});
	return path.join(exported, "App.ipa");
});
