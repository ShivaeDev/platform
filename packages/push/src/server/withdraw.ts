import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { transact } from "@shivaedev/sql/transact.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { withdrawalPlaintext } from "#server/seal.ts";

// It asks nobody's choice, because a person may turn a kind off while its notification still stands on their phone.
export const withdraw = Effect.fn("Push.withdraw")(function* (owner: string, kind: string) {
	const devices = yield* (yield* PushDevices).ofOwner(owner);
	yield* enqueueSealed(
		devices.filter(({ platform }) => platform === "android"),
		{
			collapseId: yield* (yield* SecureRandom.SecureRandom).uuidV4(),
			expiresAt: undefined,
			owner,
			plaintext: withdrawalPlaintext({ k: kind, s: yield* DateTime.now }),
			withdraws: true,
		},
	).pipe(transact());
});
