import { Effect, Option, Path } from "effect";
import { readIfPresent } from "#files.ts";
import type { NativeApp } from "#NativeApp.ts";
import { readSounds } from "#readSounds.ts";
import { SyncFailed } from "#SyncFailed.ts";

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const SIZE = 1024;
// PNG's color types. A palette may or may not hold transparent colors, which the header does not say, so it is taken for both.
const OPAQUE = [0, 2, 3];
const TRANSPARENT = [3, 4, 6];

interface PngHeader {
	readonly colorType: number;
	readonly height: number;
	readonly width: number;
}

// The first chunk of a PNG is its header, so its size and color type are at fixed places.
function pngHeader(content: Uint8Array): PngHeader | undefined {
	if (content.length < 26 || SIGNATURE.some((byte, index) => content[index] !== byte)) {
		return undefined;
	}
	const view = new DataView(content.buffer, content.byteOffset, content.byteLength);
	return { colorType: view.getUint8(25), height: view.getUint32(20), width: view.getUint32(16) };
}

const readPng = Effect.fn("Native.readPng")(function* (root: string, file: string, colorTypes: readonly number[], color: string) {
	const path = yield* Path.Path;
	const content = yield* readIfPresent(path.join(root, file));
	if (Option.isNone(content)) {
		return yield* new SyncFailed({ message: `${file} does not exist` });
	}
	const header = pngHeader(content.value);
	if (header === undefined) {
		return yield* new SyncFailed({ message: `${file} is not a PNG file` });
	}
	if (header.width !== SIZE || header.height !== SIZE) {
		return yield* new SyncFailed({ message: `${file} is ${header.width}x${header.height} pixels and has to be ${SIZE}x${SIZE}` });
	}
	if (!colorTypes.includes(header.colorType)) {
		return yield* new SyncFailed({ message: `${file} ${color}` });
	}
	return content.value;
});

export interface Artwork {
	readonly icon: Uint8Array;
	readonly mark: Uint8Array;
	readonly sounds: Readonly<Record<string, Uint8Array>>;
}

export const readArtwork = Effect.fn("Native.readArtwork")(function* (root: string, app: NativeApp) {
	const { icon, mark } = app;
	const artwork: Artwork = {
		icon: yield* readPng(root, icon, OPAQUE, "has an alpha channel, which the App Store refuses in an icon; save it without one"),
		mark: yield* readPng(
			root,
			mark,
			TRANSPARENT,
			"has no alpha channel, so its background would cover the app's color; save the artwork on a transparent one",
		),
		sounds: yield* readSounds(root, app),
	};
	return artwork;
});
