import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { Digest } from "effect/crypto";

export const cacheConfig = Effect.fn("Biome.cacheConfig")(function* (root: string, text: string, extension: "grit" | "json") {
	const fs = yield* FileSystem.FileSystem;
	const directory = join(root, "node_modules", ".cache", "quality", "biome");
	const digest = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
	const path = join(directory, `${yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(text))}.${extension}`);
	if (!(yield* fs.exists(path))) {
		yield* fs.makeDirectory(directory, { recursive: true });
		yield* Effect.scoped(
			Effect.gen(function* () {
				const pending = yield* fs.makeTempFileScoped({ directory, prefix: ".write-" });
				yield* fs.writeFileString(pending, text);
				yield* fs.rename(pending, path);
			}),
		);
	}
	return path;
});
