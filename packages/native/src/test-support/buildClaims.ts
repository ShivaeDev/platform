import { Effect } from "effect";
import { attributes, textOf } from "#test/projectText.ts";

// What the projects tell someone who builds a release of them, or nothing when they let him.
export const releaseRefusals = Effect.fn("NativeStory.releaseRefusals")(function* (root: string) {
	const gradle = (yield* textOf(root, "android/app/build.gradle")) ?? "";
	const swift = (yield* textOf(root, "ios/App/App/CapacitorView.swift")) ?? "";
	return [
		...attributes(gradle, /if \(releaseRequested\) \{\s*throw new GradleException\('(?<value>[^']+)'\)/gu),
		...attributes(swift, /#if !DEBUG\s*#error\("(?<value>[^"]+)"\)/gu),
	];
});

// Gradle can also build every variant at once, without a task that names the release.
export const androidRelease = Effect.fn("NativeStory.androidRelease")(function* (root: string) {
	const gradle = (yield* textOf(root, "android/app/build.gradle")) ?? "";
	return /beforeVariants\(selector\(\)\.withBuildType\('release'\)\) \{ it\.enable = false \}/u.test(gradle) ? "left out" : "possible";
});

const CONFIGS = ["android/app/src/main/assets/capacitor.config.json", "ios/App/App/capacitor.config.json"];

export const configs = Effect.fn("NativeStory.configs")(function* (root: string) {
	const texts = yield* Effect.forEach(CONFIGS, (file) => textOf(root, file));
	return texts.map((text = "") => ({
		hostname: attributes(text, /"hostname": "(?<value>[^"]+)"/gu).join(""),
		logs: attributes(text, /"loggingBehavior": "(?<value>[^"]+)"/gu).join(""),
	}));
});

export const updaterSettings = Effect.fn("NativeStory.updaterSettings")(function* (root: string) {
	const texts = yield* Effect.forEach(CONFIGS, (file) => textOf(root, file));
	return texts.map((text = "{}") => {
		const { plugins }: { readonly plugins?: { readonly CapacitorUpdater?: unknown } } = JSON.parse(text);
		return plugins?.CapacitorUpdater;
	});
});
