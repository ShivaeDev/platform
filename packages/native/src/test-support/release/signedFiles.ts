import { Effect, FileSystem, Path } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import type { LinkData } from "#projects/Part.ts";
import type { googleServicesOf } from "#test/googleServicesFor.ts";
import { writeFiles } from "#test/notesApp.ts";
import { androidClaims, iosClaims } from "#test/projectClaims.ts";
import { attributes, plistEntries, textOf } from "#test/projectText.ts";
import { manifestBytes, resourcesBytes } from "#test/release/manifestBytes.ts";
import type { ToolCall, World } from "#test/release/World.ts";

const SIGNATURE = "signature.json";

function linkData(text: string): LinkData {
	return Object.fromEntries(
		[...text.matchAll(/android:(?<name>\w+)="(?<value>[^"]*)"/gu)].map(({ groups }) => [groups?.name ?? "", groups?.value ?? ""]),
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

function remaining(names: readonly string[], { loses = [] }: World["made"]): readonly string[] {
	return names.filter((name) => !loses.includes(name));
}

const bundledConfig = Effect.fn("ReleaseStory.bundledConfig")(function* (world: World, file: string) {
	const config: { readonly plugins?: { readonly CapacitorUpdater?: object } } = JSON.parse(yield* projectText(world, file));
	const { config: changed, updater } = world.made;
	const settings = { ...config.plugins?.CapacitorUpdater, ...updater };
	return JSON.stringify({ ...config, ...changed, plugins: { ...config.plugins, CapacitorUpdater: settings } });
});

const googleAppId = Effect.fn("ReleaseStory.googleAppId")(function* ({ made, root }: World, id: string) {
	const text = yield* textOf(root, "android/app/google-services.json");
	if (text === undefined) {
		return {};
	}
	const settings: ReturnType<typeof googleServicesOf> = JSON.parse(text);
	const found = settings.client.find((client) => client.client_info.android_client_info.package_name === id);
	return { "google_app_id": made.googleAppId ?? found?.client_info.mobilesdk_app_id ?? "" };
});

const xcodeExtensions = Effect.fn("ReleaseStory.xcodeExtensions")(function* (world: World, call: ToolCall, app: string) {
	const project = yield* projectText(world, "ios/App/App.xcodeproj/project.pbxproj");
	for (const name of attributes(project, /path = (?<value>\w+)\.appex;/gu)) {
		const [settings = ""] = attributes(project, new RegExp(`INFOPLIST_FILE = ${name}/(?<value>[^}]+)`, "gu"));
		const [id = ""] = attributes(settings, /PRODUCT_BUNDLE_IDENTIFIER = (?<value>[^;]+);/gu);
		const filled = ((yield* textOf(world.root, `ios/App/${name}/Info.plist`)) ?? "")
			.replace("$(PRODUCT_BUNDLE_IDENTIFIER)", id)
			.replace("$(MARKETING_VERSION)", argument(call, "MARKETING_VERSION"))
			.replace("$(CURRENT_PROJECT_VERSION)", argument(call, "CURRENT_PROJECT_VERSION"));
		const properties = name === "Push" ? world.made.extension?.properties : {};
		yield* writeFiles(`${app}/PlugIns/${name}.appex`, { "Info.plist": JSON.stringify({ ...plistEntries(filled), ...properties }) });
	}
});

// Makes what Gradle makes of the generated project: its own id, the permissions of the app and its plugins, its verified links and
// asset_statements, and the page's settings.
export const gradleBundle = Effect.fn("ReleaseStory.gradleBundle")(function* (world: World, call: ToolCall) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "release-story-" });
	const { classes, links, permissions, pluginPermissions, statements } = yield* androidClaims(world.root);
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
		classes: [...remaining(classes, made), ...(made.addsClass === undefined ? [] : [made.addsClass])],
		id,
		links: made.links ?? verified,
		permissions: [...remaining([...permissions, ...brought], made), ...(made.permissions ?? [])],
		...(statement === undefined ? {} : { statements: "@string/asset_statements" }),
		version: made.version ?? argument(call, "-PappVersion"),
	});
	yield* writeFiles(folder, {
		"base/assets/capacitor.config.json": yield* bundledConfig(world, "android/app/src/main/assets/capacitor.config.json"),
		"base/manifest/AndroidManifest.xml": manifest,
		"base/resources.pb": resourcesBytes(id, {
			...(statement === undefined ? {} : { "asset_statements": statement }),
			...(yield* googleAppId(world, id)),
		}),
	});
	const file = path.join(world.root, "android/app/build/outputs/bundle/release/app-release.aab");
	yield* fs.makeDirectory(path.dirname(file), { recursive: true });
	world.produced = { build: Number(build), content: yield* zipped(folder, file) };
}, Effect.scoped);

export const xcodeArchive = Effect.fn("ReleaseStory.xcodeArchive")(function* (world: World, call: ToolCall) {
	const { made } = world;
	const project = yield* projectText(world, "ios/App/App.xcodeproj/project.pbxproj");
	const { purposes } = yield* iosClaims(world.root);
	const explanations = [
		...remaining(
			purposes.map(([name]) => name),
			made,
		),
		...(made.explanations ?? []),
	];
	const app = `${argument(call, "-archivePath")}/Products/Applications/App.app`;
	yield* xcodeExtensions(world, call, app);
	yield* writeFiles(app, {
		"capacitor.config.json": yield* bundledConfig(world, "ios/App/App/capacitor.config.json"),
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
	yield* writeFiles(call.args.at(-1) ?? "", { [SIGNATURE]: JSON.stringify(plistEntries(text)) });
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
	const { extension, signature: changed } = world.made;
	const plugIns = path.join(app, "PlugIns");
	const inside = (yield* fs.exists(plugIns)) ? yield* fs.readDirectory(plugIns) : [];
	const extensions = inside.map((name) => [path.join(plugIns, name), name === "Push.appex" ? extension?.signature : {}] as const);
	for (const [bundle, change] of [[app, changed], ...extensions] as const) {
		const carried = JSON.parse(yield* fs.readFileString(path.join(bundle, SIGNATURE)));
		const signature = { ...carried, "com.apple.developer.team-identifier": team, ...change };
		yield* writeFiles(bundle, { [SIGNATURE]: JSON.stringify(signature) });
	}
	const file = path.join(argument(call, "-exportPath"), "App.ipa");
	yield* fs.makeDirectory(path.dirname(file), { recursive: true });
	world.produced = { build: 0, content: yield* zipped(folder, file) };
}, Effect.scoped);

export const signatureOf = Effect.fn("ReleaseStory.signatureOf")(function* (app: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	return yield* fs.readFileString(path.join(app, SIGNATURE));
});
