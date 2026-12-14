import { Effect, FileSystem, Option, Path, Result } from "effect";
import { readIfPresent } from "#files.ts";
import { javaTool } from "#server/release/android/javaTool.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { refuse } from "#server/release/Refused.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { setting } from "#server/release/setting.ts";

// Capacitor's Android project compiles for Java 21, and the Gradle it comes with, 8.14.3, runs on none above 24.
const OLDEST_JAVA = 21;
const NEWEST_JAVA = 24;
const PLATFORM = "android-36";

const checkJava = Effect.fn("Native.checkJava")(function* () {
	const wanted = `Install a JDK from ${OLDEST_JAVA} to ${NEWEST_JAVA} and set JAVA_HOME to it`;
	const { stderr } = yield* buildTool("Reading Java's version", yield* javaTool("java"), ["-version"]).pipe(
		Effect.catchTag("ReleaseFailed", () => refuse(`${wanted}; no Java runs here`)),
	);
	const version = /version "(?<major>\d+)/u.exec(stderr)?.groups?.major;
	if (version === undefined || Number(version) < OLDEST_JAVA || Number(version) > NEWEST_JAVA) {
		return yield* refuse(`${wanted}; this one is ${version ?? "of an unknown version"}`);
	}
});

// Gradle reads this file of Android Studio's before the variables.
const sdkOfProject = Effect.fn("Native.sdkOfProject")(function* (root: string) {
	const path = yield* Path.Path;
	const local = yield* readIfPresent(path.join(root, "android/local.properties"));
	const named = Option.flatMap(local, (content) =>
		Option.fromNullishOr(/^sdk\.dir=(?<folder>.+)$/mu.exec(new TextDecoder().decode(content))?.groups?.folder),
	);
	return Option.map(named, (folder) => folder.trim().replaceAll(/\\(?<character>.)/gu, "$<character>"));
});

const checkSdk = Effect.fn("Native.checkSdk")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = Option.firstSomeOf([yield* sdkOfProject(root), yield* setting("ANDROID_HOME"), yield* setting("ANDROID_SDK_ROOT")]);
	if (Option.isNone(folder)) {
		return yield* refuse("Install the Android SDK, for example with Android Studio, and set ANDROID_HOME to its folder");
	}
	if (!(yield* fs.exists(path.join(folder.value, "platforms", PLATFORM)))) {
		return yield* refuse(`Run sdkmanager "platforms;${PLATFORM}"; the Android SDK at ${folder.value} does not have it`);
	}
});

export const checkTools = Effect.fn("Native.checkTools")(function* (root: string) {
	const checks = yield* Effect.all({ java: checkJava(), sdk: checkSdk(root) }, { mode: "result" });
	yield* refuseProblems(checks);
	yield* Effect.fromResult(Result.all(checks));
});
