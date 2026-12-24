import { describe, expect, it } from "vitest";
import { samplePhoto } from "@shivaedev/test-kits/photos/sample.ts";
import { jpegSize } from "#server/jpegSize.ts";
import { strippedJpeg } from "#server/strippedJpeg.ts";
import { gradientWithExif, hasGps, PROGRESSIVE_BYTES, scanStarts, withApp, withExif } from "#test/withExif.ts";

const EXIF = [0x45, 0x78, 0x69, 0x66];
const APP2 = 0xe2;

function contains(bytes: Uint8Array, part: readonly number[]) {
	return bytes.some((_, at) => part.every((value, offset) => bytes[at + offset] === value));
}
function concat(...parts: readonly Uint8Array[]) {
	return Uint8Array.from(parts.flatMap((part) => [...part]));
}

describe("strippedJpeg", () => {
	it("drops a camera's Exif block with its GPS position and keeps the picture as it was", () => {
		const tagged = gradientWithExif();
		expect(hasGps(tagged)).toBe(true);
		expect(strippedJpeg(tagged)).toStrictEqual({ bytes: samplePhoto, turned: false });
	});

	it("keeps only the orientation of a turned photo, so it still shows the right way up", () => {
		const result = strippedJpeg(gradientWithExif(6));
		const stripped = result?.bytes ?? new Uint8Array();

		expect([
			hasGps(stripped),
			contains(stripped, EXIF),
			contains(stripped, [0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, 0x06]),
		]).toStrictEqual([false, true, true]);
		expect([result?.turned, jpegSize(stripped)]).toStrictEqual([true, jpegSize(samplePhoto)]);
	});

	it("leaves behind a second picture after the first one ends, with the GPS position it carries", () => {
		const trailing = concat(samplePhoto, gradientWithExif());
		expect(hasGps(trailing)).toBe(true);

		expect(strippedJpeg(trailing)).toStrictEqual({ bytes: samplePhoto, turned: false });
	});

	it("drops the MPF index that points at a second picture", () => {
		const indexed = withApp(samplePhoto, APP2, "MPF", [0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08]);

		expect(strippedJpeg(indexed)).toStrictEqual({ bytes: samplePhoto, turned: false });
	});

	it("keeps an ICC colour profile, so the colours show as taken", () => {
		const profiled = withApp(samplePhoto, APP2, "ICC_PROFILE", [0x01, 0x01, 0x00, 0x00, 0x02, 0x0c]);

		expect(strippedJpeg(profiled)).toStrictEqual({ bytes: profiled, turned: false });
	});

	it("keeps every scan of a progressive photo byte for byte and drops metadata between its scans", () => {
		const [, second = 0] = scanStarts(PROGRESSIVE_BYTES);
		const between = withExif(PROGRESSIVE_BYTES, 1, second);

		expect([scanStarts(PROGRESSIVE_BYTES).length, hasGps(between)]).toStrictEqual([10, true]);
		expect([strippedJpeg(PROGRESSIVE_BYTES), strippedJpeg(between)]).toStrictEqual([
			{ bytes: PROGRESSIVE_BYTES, turned: false },
			{ bytes: PROGRESSIVE_BYTES, turned: false },
		]);
	});

	it("refuses bytes that are not a whole JPEG", () => {
		expect([strippedJpeg(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), strippedJpeg(PROGRESSIVE_BYTES.subarray(0, 1000))]).toStrictEqual([null, null]);
	});
});
