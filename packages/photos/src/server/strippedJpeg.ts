import { APP1, exifOrientation, hasHeader, orientationSegment } from "#server/exifOrientation.ts";
import { word } from "#word.ts";

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const RST0 = 0xd0;
const RST7 = 0xd7;
const APP0 = 0xe0;
const APP2 = 0xe2;
const APP14 = 0xee;
const APP15 = 0xef;
const COM = 0xfe;
const ICC_HEADER = [...new TextEncoder().encode("ICC_PROFILE"), 0x00];

// JFIF, the ICC colour profile (the only APP2 kept) and Adobe's colour transform change how the picture looks; every other APPn
// segment and comments carry only metadata (Exif with GPS, XMP, maker notes, the MPF index of a second picture), so they are dropped.
const KEPT_APPS = new Set([APP0, APP14]);

function concat(parts: readonly Uint8Array[]) {
	const joined = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
	let at = 0;
	for (const part of parts) {
		joined.set(part, at);
		at += part.length;
	}
	return joined;
}

interface Walked {
	readonly kept: readonly Uint8Array[];
	readonly orientation: number | undefined;
}

function isKept(marker: number, segment: Uint8Array) {
	if (marker === APP2) {
		return hasHeader(segment, ICC_HEADER);
	}
	return !((marker >= APP0 && marker <= APP15 && !KEPT_APPS.has(marker)) || marker === COM);
}

function continuesScan(next: number) {
	return next === 0x00 || (next >= RST0 && next <= RST7);
}

function scanEnd(bytes: Uint8Array, from: number) {
	let at = from;
	while (at + 1 < bytes.length) {
		const next = bytes[at + 1] ?? 0;
		if (bytes[at] !== 0xff || continuesScan(next)) {
			at += bytes[at] === 0xff ? 2 : 1;
		} else if (next === 0xff) {
			at += 1;
		} else {
			return at;
		}
	}
	return bytes.length;
}

function segmentEnd(bytes: Uint8Array, at: number, marker: number) {
	const end = at + 2 + word(bytes, at + 2);
	return marker === SOS ? scanEnd(bytes, end) : end;
}

function walk(bytes: Uint8Array): Walked | null {
	const kept: Uint8Array[] = [];
	let orientation: number | undefined;
	let at = 2;
	while (at + 2 <= bytes.length && bytes[at] === 0xff) {
		const marker = bytes[at + 1] ?? 0;
		if (marker === EOI) {
			kept.push(bytes.subarray(at, at + 2));
			return { kept, orientation };
		}
		if (marker === 0xff) {
			at += 1;
			continue;
		}
		const end = segmentEnd(bytes, at, marker);
		if (end > bytes.length) {
			return null;
		}
		const segment = bytes.subarray(at, end);
		orientation = marker === APP1 ? (exifOrientation(segment) ?? orientation) : orientation;
		if (isKept(marker, segment)) {
			kept.push(segment);
		}
		at = end;
	}
	return null;
}

// Null when the bytes are not a whole JPEG it can walk. It stops at the first EOI, leaving behind whatever follows, such as the second
// picture an MPF file carries with its own Exif. A photo turned a quarter (orientations 5 to 8) shows with its width and height swapped.
export function strippedJpeg(bytes: Uint8Array): { readonly bytes: Uint8Array; readonly turned: boolean } | null {
	const walked = bytes[0] === 0xff && bytes[1] === SOI ? walk(bytes) : null;
	if (walked === null) {
		return null;
	}
	const { kept, orientation } = walked;
	const lead = kept[0]?.[1] === APP0 ? 1 : 0;
	const header = orientation === undefined ? [] : [orientationSegment(orientation)];
	return {
		bytes: concat([bytes.subarray(0, 2), ...kept.slice(0, lead), ...header, ...kept.slice(lead)]),
		turned: orientation !== undefined && orientation >= 5,
	};
}
