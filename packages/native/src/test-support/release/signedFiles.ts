import { Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import type { LinkData } from "#projects/Part.ts";
import { writeFiles } from "#test/notesApp.ts";
import { androidClaims, iosClaims } from "#test/projectClaims.ts";
import { manifestBytes, resourcesBytes } from "#test/release/manifestBytes.ts";
import type { ToolCall, World } from "#test/release/World.ts";

const SIGNATURE = "signature.json";

function linkData(attributes: string): LinkData {
	return Object.fromEntries(
		[...attributes.matchAll(/android:(?<name>\w+)="(?<value>[^"]*)"/gu)].map(({ groups }) => [groups?.name ?? "", groups?.value ?? ""]),
	);
}

export function argument({ args }: ToolCall, name: string): string {
	const joined = args.find((arg) => arg.startsWith(`${name}=`));
	return joined?.slice(name.length + 1) ?? args[args.indexOf(name) + 1] ?? "";
}

const zipped = Effect.fn("ReleaseStory.zipped")(function* (folder: string, file: string) {
	const fs = yield* FileSystem.FileSystem;
	yield* fs.remove(file, { force: true });
	yield* commandOutput("zip", ["-q", "-r", file, "."], { cwd: folder });
	return Buffer.from(yield* fs.readFile(file));
});

const projectText = Effect.fn("ReleaseStory.projectText")(function* (world: World, file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return yield* fs.readFileString(path.join(world.root, file));
});

function bundled(text: string, { updater }: World["made"]): string {
	if (updater === undefined) {
		return text;
	}
	const config = JSON.parse(text);
	const settings = { ...config.plugins?.CapacitorUpdater, ...updater };
	return JSON.stringify({ ...config, plugins: { ...config.plugins, CapacitorUpdater: settings } });
}

// Makes what Gradle makes of the generated project: its own id, the permissions of the app and its plugins, its verified links and
// asset_statements, and the page's settings.
export const gradleBundle = Effect.fn("ReleaseStory.gradleBundle")(function* (world: World, call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "release-story-" });
	const { links, permissions, pluginPermissions, statements } = yield* androidClaims(world.root);
	const gradle = yield* projectText(world, "android/app/build.gradle");
	yield* writeFiles(world.folder, {
		...(call.args.includes("--no-daemon") ? {} : { "home/.gradle/daemon/registry.bin": `ANDROID_UPLOAD_PASSWORD=${world.keystore.password}` }),
		...(call.args.includes("--no-configuration-cache")
			? {}
			: { "notes/android/.gradle/configuration-cache/entry.bin": `ANDROID_UPLOAD_PASSWORD=${world.keystore.password}` }),
	});
	const { made } = world;
	const build = made.build ?? argument(call, "-PappBuild");
	const id = made.id ?? /applicationId "(?<id>[^"]+)"/u.exec(gradle)?.groups?.id ?? "";
	const brought = pluginPermissions.map((permission) => permission.replaceAll(/\$\{applicationId\}/gu, id));
	const verified = links.filter(({ verified: autoVerify }) => autoVerify).map(({ opens }) => opens.map(linkData));
	const statement = made.statements ?? statements[0];
	const manifest = manifestBytes({
		build,
		debuggable: made.debuggable === true,
		id,
		links: made.links ?? verified,
		permissions: [...permissions, ...brought, ...(made.permissions ?? [])],
		...(statement === undefined ? {} : { statements: "@string/asset_statements" }),
		version: made.version ?? argument(call, "-PappVersion"),
	});
	yield* writeFiles(folder, {
		"base/assets/capacitor.config.json": made.config ?? bundled(yield* projectText(world, "android/app/src/main/assets/capacitor.config.json"), made),
		"base/manifest/AndroidManifest.xml": manifest,
		"base/resources.pb": resourcesBytes(id, statement === undefined ? {} : { "asset_statements": statement }),
	});
	const file = path.join(world.root, "android/app/build/outputs/bundle/release/app-release.aab");
	yield* fs.makeDirectory(path.dirname(file), { recursive: true });
	world.produced = { build: Number(build), content: yield* zipped(folder, file) };
}, Effect.scoped);

export const xcodeArchive = Effect.fn("ReleaseStory.xcodeArchive")(function* (world: World, call: ToolCall) {
	const { made } = world;
	const project = yield* projectText(world, "ios/App/App.xcodeproj/project.pbxproj");
	const { usageReasons } = yield* iosClaims(world.root);
	const explanations = [...usageReasons, ...(made.explanations ?? [])];
	yield* writeFiles(`${argument(call, "-archivePath")}/Products/Applications/App.app`, {
		"capacitor.config.json": made.config ?? bundled(yield* projectText(world, "ios/App/App/capacitor.config.json"), made),
		"Info.plist": JSON.stringify({
			"CFBundleIdentifier": made.id ?? /PRODUCT_BUNDLE_IDENTIFIER = (?<id>[^;]+);/u.exec(project)?.groups?.id,
			"CFBundleShortVersionString": made.version ?? argument(call, "MARKETING_VERSION"),
			"CFBundleVersion": made.build ?? argument(call, "CURRENT_PROJECT_VERSION"),
			...Object.fromEntries(explanations.map((name) => [name, "Because"])),
		}),
	});
});

export const localSignature = Effect.fn("ReleaseStory.localSignature")(function* (call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	const file = call.args.includes("--entitlements") ? argument(call, "--entitlements") : undefined;
	const text = file === undefined ? "" : yield* fs.readFileString(file);
	const entries = [...text.matchAll(/<key>(?<key>[^<]+)<\/key>\s*<array>(?<items>[\s\S]*?)<\/array>/gu)].map(
		({ groups: { items = "", key = "" } = {} }) => [
			key,
			[...items.matchAll(/<string>(?<item>[^<]*)<\/string>/gu)].map(({ groups: { item = "" } = {} }) => item),
		],
	);
	yield* writeFiles(call.args.at(-1) ?? "", { [SIGNATURE]: JSON.stringify(Object.fromEntries(entries)) });
});

// The store's signature: what the local one carried, with the team the export was asked for.
export const exportedApp = Effect.fn("ReleaseStory.exportedApp")(function* (world: World, call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "release-story-" });
	const app = path.join(folder, "Payload/App.app");
	yield* fs.makeDirectory(path.dirname(app), { recursive: true });
	yield* fs.copy(path.join(argument(call, "-archivePath"), "Products/Applications/App.app"), app);
	const options = yield* fs.readFileString(argument(call, "-exportOptionsPlist"));
	yield* writeFiles(call.temporary, { "App.xcdistributionlogs/IDEDistribution.log": "what Xcode did\n" });
	if (!/<key>manageAppVersionAndBuildNumber<\/key>\s*<false\/>/u.test(options)) {
		const file = path.join(app, "Info.plist");
		yield* fs.writeFileString(file, JSON.stringify({ ...JSON.parse(yield* fs.readFileString(file)), "CFBundleVersion": "9" }));
	}
	const team = /<key>teamID<\/key>\s*<string>(?<team>[^<]+)</u.exec(options)?.groups?.team;
	const carried = JSON.parse(yield* fs.readFileString(path.join(app, SIGNATURE)));
	const signature = { ...carried, "com.apple.developer.team-identifier": team, "get-task-allow": false, ...world.made.signature };
	yield* writeFiles(app, { [SIGNATURE]: JSON.stringify(signature) });
	const file = path.join(argument(call, "-exportPath"), "App.ipa");
	yield* fs.makeDirectory(path.dirname(file), { recursive: true });
	world.produced = { build: 0, content: yield* zipped(folder, file) };
}, Effect.scoped);

export const signatureOf = Effect.fn("ReleaseStory.signatureOf")(function* (app: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return yield* fs.readFileString(path.join(app, SIGNATURE));
});
