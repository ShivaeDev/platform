import { Layer } from "effect";
import { Aead, Digest, SecureRandom, Signature } from "effect/crypto";

// Every runtime this package supports has WebCrypto, so the package brings its own crypto services instead of asking each app for them.
export const pushCrypto = Layer.mergeAll(Aead.layerWebCrypto, Digest.layerWebCrypto, Signature.layerWebCrypto).pipe(
	Layer.provideMerge(SecureRandom.layerWebCrypto),
);
