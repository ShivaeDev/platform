import { Clock, Data, Effect, Layer } from "effect";
import { SecureRandom, Signature } from "effect/crypto";
import { Base64 } from "effect/encoding";
import { Jwk, Jwt } from "effect/jose";
import { PageRelease, RELEASE_TYPE } from "#feed/PageRelease.ts";
import type { NativeApp } from "#NativeApp.ts";

// Web Crypto is in Node and in the WebView of both systems, so a phone checks a signature with the code that made it.
export const signatures = Signature.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto));

export class ReleaseFromTheFuture extends Data.TaggedError("ReleaseFromTheFuture") {
	override get message() {
		return "The release is dated more than a day ahead of this clock";
	}
}

// A phone's clock may be wrong by hours, never by days. A release dated later would outrank every honest one for as long.
const LATEST_SECONDS_AHEAD = 24 * 60 * 60;

export const importPublicKey = Effect.fn("Native.importPublicKey")(function* (publicKey: string) {
	return yield* Jwk.importSpki(yield* Effect.fromResult(Base64.decode(publicKey)), "RS256");
});

export const verifyRelease = Effect.fn("Native.verifyRelease")(function* (
	{ id, origin }: Pick<NativeApp, "id" | "origin">,
	publicKey: string,
	token: string,
) {
	const key = yield* importPublicKey(publicKey);
	const { claims } = yield* Jwt.verify(PageRelease, token, key, { audience: id, issuer: origin, typ: RELEASE_TYPE });
	if (claims.iat > (yield* Clock.currentTimeMillis) / 1000 + LATEST_SECONDS_AHEAD) {
		return yield* new ReleaseFromTheFuture();
	}
	return claims;
}, Effect.provide(signatures));
