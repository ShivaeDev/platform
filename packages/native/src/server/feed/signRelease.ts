import { Effect, Redacted, Schema } from "effect";
import { Jwk, Jwt } from "effect/jose";
import { PageRelease, RELEASE_TYPE } from "#feed/PageRelease.ts";
import { PublishFailed } from "#feed/PublishFailed.ts";
import { signatures, verifyRelease } from "#feed/verifyRelease.ts";
import type { NativeApp } from "#NativeApp.ts";
import { SIGNING_KEY } from "#server/feed/signingKey.ts";

const Claims = Schema.Struct({ ...PageRelease.fields, aud: Schema.String, iss: Schema.String });

// Signs the release and then checks it as a phone does, so a key that is not the declared one's other half never reaches the host.
export const signRelease = Effect.fn("Native.signRelease")(function* (
	{ id, origin }: NativeApp,
	publicKey: string,
	release: PageRelease,
	pem: Redacted.Redacted,
) {
	const key = yield* Jwk.importPkcs8(pem, "ES256").pipe(
		Effect.mapError(() => new PublishFailed({ message: `${SIGNING_KEY} is no key that shivaedev-native updates keys wrote` })),
	);
	const token = Redacted.value(yield* Jwt.sign(Claims, { ...release, aud: id, iss: origin }, key, { typ: RELEASE_TYPE }));
	yield* verifyRelease({ id, origin }, publicKey, token).pipe(
		Effect.mapError(
			() =>
				new PublishFailed({
					message: `${SIGNING_KEY} does not belong to the publicKey that src/nativeApp.ts declares, so every phone would refuse this update`,
				}),
		),
	);
	return token;
}, Effect.provide(signatures));
