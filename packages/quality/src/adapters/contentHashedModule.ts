import { pathToFileURL } from "node:url";
import { Effect } from "effect";
import { Digest } from "effect/crypto";

// Node caches a loaded module by URL, so an edited file only reloads under a URL its content changes.
export const contentHashedModule = Effect.fnUntraced(function* (path: string, text: string) {
	const digest = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
	const url = pathToFileURL(path);
	url.searchParams.set("content", yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(text)));
	return url.href;
});
