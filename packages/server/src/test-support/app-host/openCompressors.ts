import zlib, { type DeflateRaw } from "node:zlib";
import { Effect } from "effect";
import { vi } from "vitest";

// ws takes its compressors from Node's module object, so all that a story opens pass here.
export const openCompressors = Effect.gen(function* () {
	const made: DeflateRaw[] = [];
	const create = zlib.createDeflateRaw;
	yield* Effect.acquireRelease(
		Effect.sync(() =>
			vi.spyOn(zlib, "createDeflateRaw").mockImplementation((options) => {
				const compressor = create(options);
				made.push(compressor);
				return compressor;
			}),
		),
		(spy) => Effect.sync(() => spy.mockRestore()),
	);
	return () => made.filter(({ destroyed }) => !destroyed).length;
});
