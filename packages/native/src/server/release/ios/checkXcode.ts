import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { refuse } from "#server/release/Refused.ts";

// App Store Connect takes no app built with an older one.
const OLDEST = 26;

export const checkXcode = Effect.fn("Native.checkXcode")(function* ({ parts }: NativeApp) {
	const { stdout } = yield* buildTool("Asking for Xcode's version", "xcodebuild", ["-version"]).pipe(
		Effect.catchTag("ReleaseFailed", ({ message }) =>
			refuse(`Install Xcode ${OLDEST} or newer from the App Store, open it once and select it with xcode-select. ${message.replaceAll("\n", " ")}`),
		),
	);
	const version = /^Xcode (?<version>\d+(?:\.\d+)*)/mu.exec(stdout)?.groups?.version ?? "0";
	if (Number.parseInt(version, 10) < OLDEST) {
		return yield* refuse(`Update Xcode to ${OLDEST} or newer; App Store Connect takes no app built with ${version}`);
	}
	if (parts?.tabBar !== undefined && /^27\.0(?:\.|$)/u.test(version)) {
		return yield* refuse(`Update Xcode to 27.1 or newer; ${version} cannot compile the plugin of the tabBar part`);
	}
});
