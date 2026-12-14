import { Effect, FileSystem, Path } from "effect";
import { Digest } from "effect/crypto";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { filesUnder } from "#files.ts";
import type { Installed } from "#installed.ts";
import type { Platform } from "#projects/platform.ts";
import { templateDigests } from "#projects/templateDigests.ts";
import { SyncFailed } from "#SyncFailed.ts";

interface TemplateShape {
	readonly archive: string;
	readonly edited: string;
	// What the project takes as it is, whatever it says.
	readonly kept: readonly string[];
}

const SHAPES: Readonly<Record<Platform, TemplateShape>> = {
	android: {
		archive: "android-template.tar.gz",
		edited: "variables.gradle",
		kept: [
			".gitignore",
			"app/.gitignore",
			"app/proguard-rules.pro",
			"app/src/main/res/xml/file_paths.xml",
			"build.gradle",
			"gradle.properties",
			"gradle/wrapper/gradle-wrapper.jar",
			"gradle/wrapper/gradle-wrapper.properties",
			"gradlew",
			"gradlew.bat",
			"settings.gradle",
		],
	},
	ios: {
		archive: "ios-spm-template.tar.gz",
		edited: "App/App.xcodeproj/project.pbxproj",
		kept: [
			".gitignore",
			"App/App.xcodeproj/project.xcworkspace/xcshareddata/IDEWorkspaceChecks.plist",
			"App/App/AppDelegate.swift",
			"App/App/Assets.xcassets/AppIcon.appiconset/Contents.json",
			"App/App/Assets.xcassets/Contents.json",
			"App/App/Base.lproj/Main.storyboard",
			"App/App/SceneDelegate.swift",
			"App/CapApp-SPM/.gitignore",
			"App/CapApp-SPM/README.md",
			"App/CapApp-SPM/Sources/CapApp-SPM/CapApp-SPM.swift",
			"debug.xcconfig",
		],
	},
};

const changesOf = Effect.fn("Native.changesOf")(function* (platform: Platform, files: ReadonlyMap<string, Uint8Array>) {
	const digest = yield* Digest.Digest;
	const digests = templateDigests[platform];
	const known = [...SHAPES[platform].kept, ...digests.keys()];
	const different = yield* Effect.filter([...digests], ([file, expected]) => {
		const content = files.get(file);
		return content === undefined ? Effect.succeed(false) : Effect.map(digest.digestHex(Digest.sha256, content), (actual) => actual !== expected);
	});
	return [
		...known.filter((file) => !files.has(file)).map((file) => `${file} is gone`),
		...[...files.keys()].filter((file) => !known.includes(file)).map((file) => `${file} is new`),
		...different.map(([file]) => `${file} is different`),
	];
});

// What the projects take from the template of the installed Capacitor. It is refused when it lost or gained a file, or changed
// one the projects do not take as it is, because such a change would be lost without a word.
export const readTemplate = Effect.fn("Native.readTemplate")(function* (platform: Platform, capacitor: Installed) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const { archive, edited, kept } = SHAPES[platform];
	const folder = yield* fs.makeTempDirectoryScoped({ prefix: "shivaedev-native-" });
	yield* commandOutput("tar", ["-xzf", path.join(capacitor.folder, "assets", archive), "-C", folder]);
	const found = yield* filesUnder(folder);
	const contents = yield* Effect.forEach(found, (file) => Effect.map(fs.readFile(path.join(folder, file)), (content) => [file, content] as const));
	const changes = yield* changesOf(platform, new Map(contents));
	if (changes.length > 0) {
		return yield* new SyncFailed({
			message: `The ${platform} project template of Capacitor ${capacitor.version} has changed: ${changes.join(", ")}, so this version of @shivaedev/native cannot generate projects from it`,
		});
	}
	return { edited, files: new Map<string, Uint8Array>(contents.filter(([file]) => file === edited || kept.includes(file))) };
}, Effect.scoped);
