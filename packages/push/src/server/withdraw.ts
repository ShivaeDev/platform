import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { transact } from "@shivaedev/sql/transact.ts";
import { devicesOf } from "#server/devicesOf.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { withdrawalPlaintext } from "#server/seal.ts";
import { standingEnds } from "#server/standingEnds.ts";
import { withdrawStanding } from "#server/withdrawStanding.ts";

// It asks nobody's choice, because a person may turn a kind off while its notification still stands on their phone.
export const withdraw = Effect.fn("Push.withdraw")(function* (owner: string, kind: string) {
	const devices = yield* devicesOf(owner);
	yield* Effect.gen(function* () {
		for (const { id } of yield* withdrawStanding(owner, kind)) {
			yield* standingEnds.enqueue({ id });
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
