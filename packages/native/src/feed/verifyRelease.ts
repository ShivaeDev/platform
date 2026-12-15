import { Effect, Layer } from "effect";
import { SecureRandom, Signature } from "effect/crypto";
import { Base64 } from "effect/encoding";
import { Jwk, Jwt } from "effect/jose";
import { PageRelease, RELEASE_TYPE } from "#feed/PageRelease.ts";
import type { NativeApp } from "#NativeApp.ts";

// Web Crypto is in Node and in the WebView of both systems, so a phone checks a signature with the code that made it.
export const signatures = Signature.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto));

export const importPublicKey = Effect.fn("Native.importPublicKey")(function* (publicKey: string) {
	return yield* Jwk.importSpki(yield* Effect.fromResult(Base64.decode(publicKey)), "ES256");
});

// Fails unless the key signed this release for this app and this host.
export const verifyRelease = Effect.fn("Native.verifyRelease")(function* (
	{ id, origin }: Pick<NativeApp, "id" | "origin">,
	publicKey: string,
	token: string,
) {
	const key = yield* importPublicKey(publicKey);
	const { claims } = yield* Jwt.verify(PageRelease, token, key, { audience: id, issuer: origin, typ: RELEASE_TYPE });
	return claims;
}, Effect.provide(signatures));
