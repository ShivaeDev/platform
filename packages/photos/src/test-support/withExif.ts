import { Result } from "effect";
import * as Base64 from "effect/encoding/Base64";

const GRADIENT_JPEG =
	"/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCABQADwDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAAIDBf/EABUQAQEAAAAAAAAAAAAAAAAAAAAR/8QAFwEBAQEBAAAAAAAAAAAAAAAAAAEDBP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AOrCLhHQxRCLhARCLhARCLhAXCLhEEQi4QEQi4QEQi4QFwi4RFRCLhARCLhARCLhAXCNIRFZwjSEBnCNIQGcI0hAXCLhEEQi4QEQi4QEQi4QH//Z";

const GPS_INFO_TAG = [0x88, 0x25];

// An Exif block as a phone camera writes it: IFD0 with the orientation and a pointer to a GPS IFD holding a latitude reference.
function exifSegment(orientation: number) {
	const tiff = [
		0x4d,
		0x4d,
		0x00,
		0x2a,
		0x00,
		0x00,
		0x00,
		0x08,
		0x00,
		0x02,
		0x01,
		0x12,
		0x00,
		0x03,
		0x00,
		0x00,
		0x00,
		0x01,
		0x00,
		orientation,
		0x00,
		0x00,
		...GPS_INFO_TAG,
		0x00,
		0x04,
		0x00,
		0x00,
		0x00,
		0x01,
		0x00,
		0x00,
		0x00,
		0x26,
		0x00,
		0x00,
		0x00,
		0x00,
		0x00,
		0x01,
		0x00,
		0x01,
		0x00,
		0x02,
		0x00,
		0x00,
		0x00,
		0x02,
		0x4e,
		0x00,
		0x00,
		0x00,
		0x00,
		0x00,
		0x00,
		0x00,
	];
	const payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff];
	const length = payload.length + 2;
	return [0xff, 0xe1, length >> 8, length & 0xff, ...payload];
}

export const GRADIENT_BYTES = Uint8Array.from(Result.getOrThrow(Base64.decode(GRADIENT_JPEG)));

// A progressive JPEG from cjpeg (-progressive -restart 1): ten scans, with restart markers and stuffed 0xFF bytes and no metadata.
export const PROGRESSIVE_BYTES = Result.getOrThrow(
	Base64.decode(
		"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",
	),
);

export function withExif(image: Uint8Array, orientation = 1, at = 2) {
	return Uint8Array.from([...image.subarray(0, at), ...exifSegment(orientation), ...image.subarray(at)]);
}

export function gradientWithExif(orientation = 1) {
	return withExif(GRADIENT_BYTES, orientation);
}

export function withApp(image: Uint8Array, marker: number, header: string, body: readonly number[]) {
	const payload = [...new TextEncoder().encode(header), 0x00, ...body];
	const length = payload.length + 2;
	return Uint8Array.from([...image.subarray(0, 2), 0xff, marker, length >> 8, length & 0xff, ...payload, ...image.subarray(2)]);
}

export function scanStarts(image: Uint8Array) {
	return [...image.keys()].filter((at) => image[at] === 0xff && image[at + 1] === 0xda);
}

export function hasGps(bytes: Uint8Array) {
	return bytes.some((value, index) => value === GPS_INFO_TAG[0] && bytes[index + 1] === GPS_INFO_TAG[1]);
}
