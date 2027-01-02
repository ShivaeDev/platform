import { Effect, Option, Path } from "effect";
import { readIfPresent } from "#files.ts";
import { SyncFailed } from "#SyncFailed.ts";

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
// PNG's color types. A palette may or may not hold transparent colors, which the header does not say, so it is taken for both.
export const OPAQUE = [0, 2, 3];
export const TRANSPARENT = [3, 4, 6];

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

export const readPng = Effect.fn("Native.readPng")(function* (root: string, file: string) {
	const path = yield* Path.Path;
	const content = yield* readIfPresent(path.join(root, file));
	if (Option.isNone(content)) {
		return yield* new SyncFailed({ message: `${file} does not exist` });
	}
	const header = pngHeader(content.value);
	return header === undefined ? yield* new SyncFailed({ message: `${file} is not a PNG file` }) : { ...header, content: content.value };
});
