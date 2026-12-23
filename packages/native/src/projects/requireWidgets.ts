import { Effect, Path } from "effect";
import { filesUnder } from "#files.ts";
import type { NativeApp } from "#NativeApp.ts";
import { SyncFailed } from "#SyncFailed.ts";

// Without Swift code Xcode puts an extension into the app that no phone can start.
export const requireWidgets = Effect.fn("Native.requireWidgets")(function* (root: string, { ios }: NativeApp) {
	const path = yield* Path.Path;
	const folder = ios?.widgets;
	if (folder !== undefined && !(yield* filesUnder(path.join(root, folder))).some((file) => file.endsWith(".swift"))) {
		return yield* new SyncFailed({ message: `${folder} holds no Swift file, and ios.widgets names it as the folder of the iPhone's widgets` });
	}
});
