import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { transact } from "@shivaedev/sql/transact.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushDevices } from "#server/PushDevices.ts";

// A phone that was off for longer must not lose the next day's message to an old withdrawal.
const WITHDRAWAL_LIFETIME = "12 hours";

// It asks nobody's choice, because a person may turn a kind off while its notification still stands on their phone.
export const withdraw = Effect.fn("Push.withdraw")(function* (owner: string, kind: string) {
	const devices = yield* (yield* PushDevices).ofOwner(owner);
	yield* enqueueSealed(
		devices.filter(({ platform }) => platform === "android"),
		{
			collapseId: yield* (yield* SecureRandom.SecureRandom).uuidV4(),
			expiresAt: DateTime.addDuration(yield* DateTime.now, WITHDRAWAL_LIFETIME),
			owner,
			plaintext: new TextEncoder().encode(kind),
			withdraws: true,
		},
	).pipe(transact());
});
