import { Effect, Stream } from "effect";
import { GitHubArtifactExtractionError } from "#artifactErrors.ts";

function invalidArchive() {
	return new GitHubArtifactExtractionError({ reason: "invalid-archive" });
}

export const zipEntries = Effect.fn("GitHub.zipEntries")(function* (bytes: Uint8Array) {
	const { Uint8ArrayReader, Uint8ArrayWriter, ZipReader } = yield* Effect.tryPromise({
		catch: () => new GitHubArtifactExtractionError({ reason: "reader-unavailable" }),
		try: () => import("@zip.js/zip.js"),
	});
	const reader = new ZipReader(new Uint8ArrayReader(bytes), {
		checkCrc32: true,
		// Core validates paths so refusals retain their dedicated typed error.
		filenameValidation: "tolerant",
		useWebWorkers: false,
	});
	return Stream.fromAsyncIterable(reader.getEntriesGenerator(), invalidArchive).pipe(
		Stream.map((entry) => ({
			compressedSize: entry.compressedSize,
			directory: entry.directory,
			path: entry.filename,
			// zip.js fails an entry once it unpacks to more than it declares, so checking the declared sizes first bounds the memory.
			read: Effect.tryPromise({
				catch: invalidArchive,
				try: async (signal) => (entry.directory ? new Uint8Array() : entry.getData(new Uint8ArrayWriter(), { signal })),
			}),
			symlink: entry.symlink,
			uncompressedSize: entry.uncompressedSize,
		})),
	);
});
