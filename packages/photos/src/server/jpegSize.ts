import { word } from "#server/exifOrientation.ts";

// SOF0–SOF15 carry the frame size; C4, C8 and CC share the range but are tables and an extension.
function isFrame(marker: number) {
	return marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
}

export function jpegSize(bytes: Uint8Array): { readonly height: number; readonly width: number } | null {
	let at = 2;
	while (at + 9 < bytes.length && bytes[at] === 0xff) {
		if (isFrame(bytes[at + 1] ?? 0)) {
			const [height, width] = [word(bytes, at + 5), word(bytes, at + 7)];
			return width > 0 && height > 0 ? { height, width } : null;
		}
		at += 2 + word(bytes, at + 2);
	}
	return null;
}
