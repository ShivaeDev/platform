import { Effect, Stream } from "effect";
import { Zip } from "effect/encoding";
import { tooLarge } from "#ui/sheet/Unreadable.ts";

export const MOST_UNPACKED = 64 * 1024 * 1024;
const PARTS = /^(?:xl\/(?:workbook|styles|sharedStrings)\.xml|xl\/_rels\/workbook\.xml\.rels|xl\/worksheets\/[^/]+\.xml)$/u;

// A small archive can hold far more than its size says, so what it unpacks to is counted while it arrives.
export function unpacked(bytes: Uint8Array) {
	let size = 0;
	return Stream.make(bytes).pipe(
		Stream.pipeThroughChannel(Zip.decode()),
		Stream.mapEffect(({ body, header }) => {
			const path = header.path.replace(/^\//u, "");
			const counted = Stream.tap(body, (chunk) => {
				size += chunk.length;
				return size > MOST_UNPACKED ? Effect.fail(tooLarge) : Effect.void;
			});
			return PARTS.test(path)
				? Effect.map(Stream.mkUint8Array(counted), (part) => [path, part] as const)
				: Effect.as(Stream.runDrain(counted), [path, new Uint8Array()] as const);
		}),
		Stream.runCollect,
		Effect.map((parts) => new Map(parts)),
	);
}
