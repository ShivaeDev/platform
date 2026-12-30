import { Effect, Result, Schema } from "effect";
import { Aead, SecureRandom } from "effect/crypto";
import * as Base64 from "effect/encoding/Base64";
import { SealedMessage, SealedWithdrawal } from "#wire.ts";

const NONCE_BYTES = 12;
const TAG_BYTES = 16;

export class UnreadableSeal extends Schema.TaggedError<UnreadableSeal>()("UnreadableSeal", {}) {
	override get message() {
		return "The sealed text does not open with this device key";
	}
}

const encodeMessage = Schema.encodeSync(Schema.fromJsonString(SealedMessage));
const encodeWithdrawal = Schema.encodeSync(Schema.fromJsonString(SealedWithdrawal));
const decodeMessage = Schema.decodeUnknownEffect(Schema.fromJsonString(SealedMessage));
const decodeWithdrawal = Schema.decodeUnknownEffect(Schema.fromJsonString(SealedWithdrawal));

export function sealedPlaintext(message: SealedMessage): Uint8Array {
	return new TextEncoder().encode(encodeMessage(message));
}

export function withdrawalPlaintext(withdrawal: SealedWithdrawal): Uint8Array {
	return new TextEncoder().encode(encodeWithdrawal(withdrawal));
}

// base64(nonce || ciphertext || tag) grows with the plaintext alone, so the sender can measure a payload before it seals anything.
export function sealedLength(plaintextBytes: number): number {
	return 4 * Math.ceil((NONCE_BYTES + plaintextBytes + TAG_BYTES) / 3);
}

function deviceKey(key: string) {
	return Effect.fromResult(Base64.decode(key)).pipe(
		Effect.flatMap((bytes) => Aead.key(Aead.aes256Gcm, bytes)),
		Effect.mapError(() => new UnreadableSeal()),
	);
}

export const sealWith = Effect.fn("Push.sealWith")(function* (key: string, nonce: Uint8Array, plaintext: Uint8Array) {
	const aead = yield* Aead.Aead;
	const sealed = yield* aead.encrypt(yield* Effect.orDie(deviceKey(key)), plaintext, { nonce }).pipe(Effect.orDie);
	const combined = new Uint8Array(nonce.length + sealed.length);
	combined.set(nonce);
	combined.set(sealed, nonce.length);
	return Base64.encode(combined);
});

export const seal = Effect.fn("Push.seal")(function* (key: string, plaintext: Uint8Array) {
	const random = yield* SecureRandom.SecureRandom;
	return yield* sealWith(key, yield* random.randomBytes(NONCE_BYTES), plaintext);
});

const unsealText = Effect.fn("Push.unsealText")(function* (key: string, sealed: string) {
	const aead = yield* Aead.Aead;
	const combined = Base64.decode(sealed);
	if (Result.isFailure(combined) || combined.success.length < NONCE_BYTES + TAG_BYTES) {
		return yield* new UnreadableSeal();
	}
	const bytes = combined.success;
	const opened = yield* aead
		.decrypt(yield* deviceKey(key), bytes.subarray(NONCE_BYTES), { nonce: bytes.subarray(0, NONCE_BYTES) })
		.pipe(Effect.mapError(() => new UnreadableSeal()));
	return new TextDecoder().decode(opened);
});

export const unseal = Effect.fn("Push.unseal")(function* (key: string, sealed: string) {
	return yield* decodeMessage(yield* unsealText(key, sealed)).pipe(Effect.catchTag("SchemaError", () => Effect.fail(new UnreadableSeal())));
});

export const unsealWithdrawal = Effect.fn("Push.unsealWithdrawal")(function* (key: string, sealed: string) {
	return yield* decodeWithdrawal(yield* unsealText(key, sealed)).pipe(Effect.catchTag("SchemaError", () => Effect.fail(new UnreadableSeal())));
});
