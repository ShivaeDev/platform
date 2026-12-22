import { Effect, Stream } from "effect";
import { zipEntries } from "#adapters/zipEntries.ts";
import {
	GitHubArtifactCompressionRatio,
	GitHubArtifactExtractedTooLarge,
	GitHubArtifactSymlink,
	GitHubArtifactTooManyEntries,
} from "#artifactErrors.ts";
import { artifactPaths } from "#artifactPaths.ts";

const COMPRESSION_RATIO_LIMIT = 100;
const ENTRY_LIMIT = 10_000;

export interface ArtifactExtractionOptions {
	readonly totalSizeLimit?: number;
}

export interface ArtifactFile {
	readonly bytes: Uint8Array;
	readonly path: string;
}

export const extractArtifactArchive = Effect.fn("GitHub.extractArtifactArchive")(function* (
	bytes: Uint8Array,
	{ totalSizeLimit = 100 * 1024 * 1024 }: ArtifactExtractionOptions,
) {
	const entries = yield* Effect.flatMap(zipEntries(bytes), (listed) => Stream.runCollect(Stream.take(listed, ENTRY_LIMIT + 1)));
	if (entries.length > ENTRY_LIMIT) {
		return yield* new GitHubArtifactTooManyEntries({ limit: ENTRY_LIMIT });
	}
	const pathOf = artifactPaths();
	let total = 0;
	const accepted = yield* Effect.forEach(
		entries,
		Effect.fnUntraced(function* (entry) {
			const path = yield* pathOf(entry.path, entry.directory);
			if (entry.symlink) {
				return yield* new GitHubArtifactSymlink({ path: entry.path });
			}
			total += entry.uncompressedSize;
			if (total > totalSizeLimit) {
				return yield* new GitHubArtifactExtractedTooLarge({ limit: totalSizeLimit });
			}
			if (entry.uncompressedSize > entry.compressedSize * COMPRESSION_RATIO_LIMIT) {
				return yield* new GitHubArtifactCompressionRatio({ limit: COMPRESSION_RATIO_LIMIT, path: entry.path });
			}
			return { entry, path };
		}),
	);
	return yield* Effect.forEach(
		accepted.filter(({ entry }) => !entry.directory),
		({ entry, path }) => Effect.map(entry.read, (content): ArtifactFile => ({ bytes: content, path })),
	);
});
