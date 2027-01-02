import { DateTime, Effect, Redacted } from "effect";
import { Digest, SecureRandom } from "effect/crypto";
import { keyFingerprint } from "#server/keyFingerprint.ts";
import type { PushDevice } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import type { PushDeed } from "#server/PushTransport.ts";
import { pushDeliveries } from "#server/pushDeliveries.ts";
import { seal } from "#server/seal.ts";
import { standingEnds } from "#server/standingEnds.ts";

interface Sealed {
	readonly collapseId: string;
	readonly does?: Exclude<PushDeed, "shows">;
	readonly expiresAt: DateTime.Utc | undefined;
	readonly owner: string;
	readonly plaintext: Uint8Array;
	readonly stays?: { readonly key: string; readonly kind: string; readonly quiet: boolean } | undefined;
}

// iOS ends what stands by itself after eight hours and leaves it on the lock screen for four more, so the server ends it before.
const LONGEST = "8 hours";

// Where an iPhone shows it as a notification, the next one under the same key takes its place. Apple reads this id.
const placeOf = Effect.fnUntraced(function* (owner: string, { key, kind }: NonNullable<Sealed["stays"]>) {
	return yield* (yield* Digest.Digest).digestHex(Digest.sha256, new TextEncoder().encode(JSON.stringify([owner, kind, key])));
});

const standingOn = Effect.fnUntraced(function* (device: PushDevice, { key, kind, quiet }: NonNullable<Sealed["stays"]>, expiresAt: DateTime.Utc) {
	const id = yield* (yield* SecureRandom.SecureRandom).uuidV4();
	yield* (yield* PushStanding).insertVoid({
		apns: device.apns,
		channel: null,
		id,
		key,
		kind,
		owner: device.owner,
		sealed: null,
		token: device.token,
		withdrawn: false,
	});
	const ends = DateTime.min(expiresAt, DateTime.addDuration(yield* DateTime.now, LONGEST));
	yield* standingEnds.enqueue({ forgets: true, id }, { startAfter: DateTime.toDate(ends) });
	return { standing: id, ...(quiet ? { quiet } : {}) };
});

export const enqueueSealed = Effect.fn("Push.enqueueSealed")(function* (
	devices: readonly PushDevice[],
	{ does, expiresAt, plaintext, stays, ...sealed }: Sealed,
) {
	for (const device of devices) {
		const key = Redacted.value(device.key);
		yield* pushDeliveries.enqueue({
			...sealed,
			...(stays === undefined ? {} : { collapseId: yield* placeOf(sealed.owner, stays) }),
			...(does === undefined ? {} : { [does]: true }),
			...(expiresAt === undefined ? {} : { expiresAt }),
			keyFingerprint: yield* keyFingerprint(key),
			sealed: yield* seal(key, plaintext),
			token: Redacted.make(device.token),
			...(stays === undefined || expiresAt === undefined ? {} : yield* standingOn(device, stays, expiresAt)),
		});
	}
});
