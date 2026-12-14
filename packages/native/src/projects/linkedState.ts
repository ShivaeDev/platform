import { Effect, Option, Path } from "effect";
import { Digest } from "effect/crypto";
import { filesUnder, readIfPresent } from "#files.ts";
import type { readInstalled } from "#installed.ts";
import { CONFIG_FILE, WEB_FOLDER } from "#projects/capacitorConfig.ts";
import type { Platform } from "#projects/platform.ts";

// What Gradle, Xcode and a package manager leave inside a plugin's own folder or the Cordova project, which Capacitor never reads.
const BUILD_OUTPUT = [".build", ".cxx", ".gradle", ".swiftpm", "build", "node_modules"];

interface CapacitorFiles {
	readonly cordova: string;
	readonly files: readonly string[];
	readonly folders: readonly string[];
}

const WRITTEN_BY_CAPACITOR: Readonly<Record<Platform, CapacitorFiles>> = {
	android: {
		cordova: "android/capacitor-cordova-android-plugins",
		files: ["android/app/capacitor.build.gradle", "android/app/src/main/res/xml/config.xml", "android/capacitor.settings.gradle"],
		folders: ["android/app/src/main/assets"],
	},
	ios: {
		cordova: "ios/capacitor-cordova-ios-plugins",
		files: ["ios/App/App/capacitor.config.json", "ios/App/App/config.xml", "ios/App/CapApp-SPM/Package.swift"],
		folders: ["ios/App/App/public"],
	},
};

const digestOf = Effect.fn("Native.digestOf")(function* (files: readonly string[], packages: readonly string[]) {
	const digest = yield* Digest.Digest;
	const lines = yield* Effect.forEach(files, (file) =>
		Effect.gen(function* () {
			const content = yield* readIfPresent(file);
			return `${file}\u0000${Option.isNone(content) ? "missing" : yield* digest.digestHex(Digest.sha256, content.value)}`;
		}),
	);
	return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode([...packages, ...lines].join("\n")));
});

const filesIn = Effect.fn("Native.filesIn")(function* (folder: string, skipped?: readonly string[]) {
	const path = yield* Path.Path;
	return (yield* filesUnder(folder, skipped)).map((name) => path.join(folder, name));
});

// `cap sync` rewrites everything it writes on every run. This names all it reads and all it wrote, so it runs again only when
// one of them changed, and an unchanged project is left untouched.
export const linkedState = Effect.fn("Native.linkedState")(function* (
	root: string,
	platform: Platform,
	{ plugins, runtimes }: Effect.Success<ReturnType<typeof readInstalled>>,
) {
	const path = yield* Path.Path;
	const { cordova, files, folders } = WRITTEN_BY_CAPACITOR[platform];
	const linked = yield* Effect.forEach(folders, (folder) => filesIn(path.join(root, folder)));
	const native = yield* Effect.forEach(plugins, ({ folder }) => filesIn(folder, BUILD_OUTPUT));
	return yield* digestOf(
		[
			...[CONFIG_FILE, "package.json", ...files].map((name) => path.join(root, name)),
			...(yield* filesIn(path.join(root, WEB_FOLDER))),
			...(yield* filesIn(path.join(root, cordova), BUILD_OUTPUT)),
			...linked.flat(),
			...native.flat(),
		],
		runtimes.map(({ folder, version }) => `${folder}@${version}`),
	);
});
