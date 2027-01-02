import { Effect, FileSystem, Path, Redacted } from "effect";
import { PASSWORD, type UploadKey } from "#server/release/android/uploadKey.ts";
import { buildTool } from "#server/release/buildTool.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";

// Gradle's daemon and its configuration cache would keep the password after the release, so it runs with neither.
const GRADLE = ["bundleRelease", "--no-daemon", "--no-configuration-cache", "--max-workers=2"];

export const buildBundle = Effect.fn("Native.buildBundle")(function* ({ build, root, version }: ReleaseRequest, key: UploadKey, folder: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const project = path.join(root, "android");
	yield* buildTool("The Android build", "./gradlew", [...GRADLE, `-PappBuild=${build}`, `-PappVersion=${version}`], {
		cwd: project,
		env: { "ANDROID_SIGNING_KEY_ALIAS": key.alias, "ANDROID_SIGNING_STORE_FILE": key.store, [PASSWORD]: Redacted.value(key.password) },
		secrets: [key.password],
	});
	const file = path.join(folder, "app.aab");
	yield* fs.copyFile(path.join(project, "app/build/outputs/bundle/release/app-release.aab"), file);
	return file;
});
