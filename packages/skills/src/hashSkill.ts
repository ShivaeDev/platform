import { Bytes, Effect, FileSystem, Path } from "effect";
import { Digest } from "effect/crypto";

export const hashSkill = Effect.fn("Skills.hashSkill")(function* (folder: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const encoder = new TextEncoder();
	const parts: Uint8Array[] = [];
	const entries = (yield* fs.readDirectory(folder, { recursive: true })).sort();
	for (const entry of entries) {
		const file = path.join(folder, entry);
		if ((yield* fs.stat(file)).type === "File") {
			parts.push(encoder.encode(`${entry.split(path.sep).join("/")}\0`), yield* fs.readFile(file), encoder.encode("\0"));
		}
	}
	const digest = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
	return yield* digest.digestHex(Digest.sha256, Bytes.concat(parts));
});
