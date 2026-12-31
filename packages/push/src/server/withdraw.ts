import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { transact } from "@shivaedev/sql/transact.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { PushJobs } from "#server/pushDeliveries.ts";
import { withdrawalPlaintext } from "#server/seal.ts";
import { standingEnds } from "#server/standingEnds.ts";

// It asks nobody's choice, because a person may turn a kind off while its notification still stands on their phone.
export const withdraw = Effect.fn("Push.withdraw")(function* (owner: string, kind: string) {
	const devices = yield* (yield* PushDevices).ofOwner(owner);
	yield* Effect.gen(function* () {
		const jobs = yield* PushJobs;
		for (const { id } of yield* (yield* PushStanding).withdraw(owner, kind)) {
			yield* jobs.enqueue(standingEnds, { id });
		}
		yield* enqueueSealed(
			devices.filter(({ platform }) => platform === "android"),
			{
				collapseId: yield* (yield* SecureRandom.SecureRandom).uuidV4(),
				does: "withdraws",
				expiresAt: undefined,
				owner,
				plaintext: withdrawalPlaintext({ k: kind, s: yield* DateTime.now }),
			},
		);
	}).pipe(transact());
});
