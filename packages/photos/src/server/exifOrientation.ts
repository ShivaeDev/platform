export const APP1 = 0xe1;
const ORIENTATION_TAG = 0x01_12;
const EXIF_HEADER = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
const ORIENTATION_ONLY = [0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01, 0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00];

export function word(bytes: Uint8Array, at: number, little = false) {
	const [first = 0, second = 0] = [bytes[at], bytes[at + 1]];
	return little ? first | (second << 8) : (first << 8) | second;
}
function long(bytes: Uint8Array, at: number, little: boolean) {
	const high = word(bytes, little ? at + 2 : at, little);
	const low = word(bytes, little ? at : at + 2, little);
	return high * 0x1_00_00 + low;
}

export function hasHeader(segment: Uint8Array, header: readonly number[]) {
	return header.every((value, index) => segment[4 + index] === value);
}

export function exifOrientation(segment: Uint8Array) {
	if (!hasHeader(segment, EXIF_HEADER)) {
		return undefined;
	}
	const tiff = segment.subarray(10);
	const little = tiff[0] === 0x49;
	const ifd = long(tiff, 4, little);
	const entries = word(tiff, ifd, little);
	for (let index = 0; index < entries; index += 1) {
		const entry = ifd + 2 + index * 12;
		if (word(tiff, entry, little) === ORIENTATION_TAG) {
			const value = word(tiff, entry + 8, little);
			return value >= 2 && value <= 8 ? value : undefined;
		}
	}
	return undefined;
}

export function orientationSegment(orientation: number) {
	const payload = [...EXIF_HEADER, ...ORIENTATION_ONLY, orientation, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];
	const length = payload.length + 2;
	return Uint8Array.from([0xff, APP1, length >> 8, length & 0xff, ...payload]);
}
