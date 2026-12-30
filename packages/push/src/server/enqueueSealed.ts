import { type DateTime, Effect, Redacted } from "effect";
import { keyFingerprint } from "#server/keyFingerprint.ts";
import type { PushDevice } from "#server/PushDevices.ts";
import { PushJobs, pushDeliveries } from "#server/pushDeliveries.ts";
import { seal } from "#server/seal.ts";

interface Sealed {
	readonly collapseId: string;
	readonly expiresAt: DateTime.Utc | undefined;
	readonly owner: string;
	readonly plaintext: Uint8Array;
	readonly withdraws?: true;
}

export const enqueueSealed = Effect.fn("Push.enqueueSealed")(function* (devices: readonly PushDevice[], { expiresAt, plaintext, ...sealed }: Sealed) {
	const jobs = yield* PushJobs;
	for (const device of devices) {
		const key = Redacted.value(device.key);
		yield* jobs.enqueue(pushDeliveries, {
			...sealed,
			...(expiresAt === undefined ? {} : { expiresAt }),
			keyFingerprint: yield* keyFingerprint(key),
			sealed: yield* seal(key, plaintext),
			token: Redacted.make(device.token),
		});
	}
});
