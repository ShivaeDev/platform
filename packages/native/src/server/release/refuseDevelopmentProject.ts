import { Effect, Option, Path } from "effect";
import { readIfPresent } from "#files.ts";
import { CONFIG_FILE } from "#projects/capacitorConfig.ts";
import type { Platform } from "#projects/platform.ts";
import { developmentNote } from "#server/release/bundledConfig.ts";
import { refuse } from "#server/release/Refused.ts";

const PROJECT_CONFIG: Readonly<Record<Platform, string>> = {
	android: "android/app/src/main/assets/capacitor.config.json",
	ios: "ios/App/App/capacitor.config.json",
};

// The release generates the project again, but one left for development means that the person is not where they think they are.
export const refuseDevelopmentProject = Effect.fn("Native.refuseDevelopmentProject")(function* (root: string, platform: Platform) {
	const path = yield* Path.Path;
	for (const file of [CONFIG_FILE, PROJECT_CONFIG[platform]]) {
		const content = yield* readIfPresent(path.join(root, file));
		const note = Option.flatMap(content, (bytes) => developmentNote(new TextDecoder().decode(bytes)));
		if (Option.isSome(note)) {
			return yield* refuse(`Run shivaedev-native sync ${platform}; the project was made for development. ${note.value} (${file})`);
		}
	}
});
