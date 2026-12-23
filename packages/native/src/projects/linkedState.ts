import { Effect, Option, Path } from "effect";
import { Digest } from "effect/crypto";
import { linkTarget, readIfPresent } from "#files.ts";
import type { readInstalled } from "#installed.ts";
import { CONFIG_FILE, PAGE_FOLDER, WEB_FOLDER } from "#projects/capacitorConfig.ts";
import type { Platform } from "#projects/platform.ts";
import { BUILD_OUTPUT, filesIn, pluginFiles } from "#projects/pluginFiles.ts";

interface CapacitorFiles {
	readonly cordova: string;
	readonly files: readonly string[];
	readonly folders: readonly string[];
}

const WRITTEN_BY_CAPACITOR: Readonly<Record<Platform, CapacitorFiles>> = {
	android: {
		cordova: "android/capacitor-cordova-android-plugins",
		files: [
			"android/app/capacitor.build.gradle",
			"android/app/src/main/assets/capacitor.config.json",
			"android/app/src/main/assets/capacitor.plugins.json",
			"android/app/src/main/res/xml/config.xml",
			"android/capacitor.settings.gradle",
		],
		folders: ["android/app/src/main/assets"],
	},
	ios: {
		cordova: "ios/capacitor-cordova-ios-plugins",
		files: ["ios/App/App/capacitor.config.json", "ios/App/App/config.xml", "ios/App/CapApp-SPM/Package.swift"],
		folders: ["ios/App/App/public", "ios/App/CapApp-SPM/symlinks"],
	},
};

export function linkedPaths(platform: Platform): readonly string[] {
	const { cordova, files, folders } = WRITTEN_BY_CAPACITOR[platform];
	return [cordova, ...files, ...folders];
}

const contentDigest = Effect.fn("Native.contentDigest")(function* (file: string) {
	const digest = yield* Digest.Digest;
	const target = yield* linkTarget(file);
	if (Option.isSome(target)) {
		return `link to ${target.value}`;
	}
	const content = yield* readIfPresent(file);
	return Option.isNone(content) ? "missing" : yield* digest.digestHex(Digest.sha256, content.value);
});

const digestOf = Effect.fn("Native.digestOf")(function* (files: readonly string[], others: readonly string[]) {
	const digest = yield* Digest.Digest;
	const lines = yield* Effect.forEach(files, (file) => Effect.map(contentDigest(file), (content) => `${file}\u0000${content}`));
	return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode([...others, ...lines].join("\n")));
});

export const linkedPackages = Effect.fn("Native.linkedPackages")(function* (
	root: string,
	{ plugins, runtimes }: Effect.Success<ReturnType<typeof readInstalled>>,
) {
	const path = yield* Path.Path;
	const native = yield* Effect.forEach(plugins, ({ folder, name }) => pluginFiles(name, folder, new Set()));
	return yield* digestOf(
		[path.join(root, "package.json"), ...native.flat()],
		runtimes.map(({ folder, version }) => `${folder}@${version}`),
	);
});

// `cap sync` rewrites everything it writes on every run. This names all it reads and all it wrote, so it runs again only when
// one of them changed, and an unchanged project is left untouched.
export const linkedState = Effect.fn("Native.linkedState")(function* (root: string, platform: Platform, packages: string) {
	const path = yield* Path.Path;
	const { cordova, files, folders } = WRITTEN_BY_CAPACITOR[platform];
	const linked = yield* Effect.forEach([path.join(WEB_FOLDER, PAGE_FOLDER), ...folders], (folder) => filesIn(path.join(root, folder)));
	return yield* digestOf(
		[...[CONFIG_FILE, ...files].map((name) => path.join(root, name)), ...(yield* filesIn(path.join(root, cordova), BUILD_OUTPUT)), ...linked.flat()],
		[packages],
	);
});
