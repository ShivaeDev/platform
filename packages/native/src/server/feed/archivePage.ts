import { Effect, Stream } from "effect";
import { Zip } from "effect/encoding";
import { PAGE_FOLDER } from "#projects/capacitorConfig.ts";

// The archive holds the page at its root, as the updater unpacks it. Every entry has the earliest time a zip can hold, so the same page makes the same archive.
export const archivePage = Effect.fn("Native.archivePage")(function* (files: ReadonlyMap<string, Uint8Array>) {
	const entries = [...files]
		.toSorted(([left], [right]) => (left < right ? -1 : 1))
		.map(([file, content]) => Zip.file(file.slice(`${PAGE_FOLDER}/`.length), content));
	const chunks = yield* Stream.fromIterable(entries).pipe(Stream.pipeThroughChannel(Zip.encode()), Stream.runCollect);
	return new Uint8Array(Buffer.concat(chunks));
});
