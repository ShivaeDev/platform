import { Effect } from "effect";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { jpegSize } from "#server/jpegSize.ts";
import { strippedJpeg } from "#server/strippedJpeg.ts";
import { LONGEST_EDGE } from "#shrunkSize.ts";

// The page's own photos carry no metadata, but one that is sent straight to the address can say where it was taken.
export const checkedPhoto = Effect.fn("Photos.checkedPhoto")(function* (sent: Uint8Array) {
	const stripped = strippedJpeg(sent);
	const size = stripped === null ? null : jpegSize(stripped.bytes);
	if (stripped === null || size === null || Math.max(size.width, size.height) > LONGEST_EDGE) {
		return yield* new BadRequest({ message: "That photo could not be read. Try another one." });
	}
	return stripped.turned ? { bytes: stripped.bytes, height: size.width, width: size.height } : { bytes: stripped.bytes, ...size };
});
