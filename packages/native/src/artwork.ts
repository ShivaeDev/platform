import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { type Looks, readLooks } from "#readLooks.ts";
import { OPAQUE, readPng, TRANSPARENT } from "#readPng.ts";
import { readSounds } from "#readSounds.ts";
import { SyncFailed } from "#SyncFailed.ts";

const SIZE = 1024;

const readArt = Effect.fn("Native.readArt")(function* (root: string, file: string, colorTypes: readonly number[], color: string) {
	const { colorType, content, height, width } = yield* readPng(root, file);
	if (width !== SIZE || height !== SIZE) {
		return yield* new SyncFailed({ message: `${file} is ${width}x${height} pixels and has to be ${SIZE}x${SIZE}` });
	}
	return colorTypes.includes(colorType) ? content : yield* new SyncFailed({ message: `${file} ${color}` });
});

export interface Artwork {
	readonly icon: Uint8Array;
	readonly looks: Looks;
	readonly mark: Uint8Array;
	readonly sounds: Readonly<Record<string, Uint8Array>>;
}

export const readArtwork = Effect.fn("Native.readArtwork")(function* (root: string, app: NativeApp) {
	const { icon, mark } = app;
	const artwork: Artwork = {
		icon: yield* readArt(root, icon, OPAQUE, "has an alpha channel, which the App Store refuses in an icon; save it without one"),
		looks: yield* readLooks(root, app),
		mark: yield* readArt(
			root,
			mark,
			TRANSPARENT,
			"has no alpha channel, so its background would cover the app's color; save the artwork on a transparent one",
		),
		sounds: yield* readSounds(root, app),
	};
	return artwork;
});
