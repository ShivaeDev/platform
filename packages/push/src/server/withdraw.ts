import { DateTime, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { transact } from "@shivaedev/sql/transact.ts";
import { devicesOf } from "#server/devicesOf.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushAnswers } from "#server/PushAnswers.ts";
import { withdrawalPlaintext } from "#server/seal.ts";
import { standingEnds } from "#server/standingEnds.ts";
import { withdrawStanding } from "#server/withdrawStanding.ts";

// What stood there asks nothing any more. An Android phone takes the earlier one of a key away by itself when the next one arrives.
export const endEarlier = Effect.fn("Push.endEarlier")(function* (owner: string, kind: string, key?: string) {
	yield* (yield* PushAnswers).delete({ kind, owner, ...(key === undefined ? {} : { key }) });
	for (const { id } of yield* withdrawStanding(owner, kind, key)) {
		yield* standingEnds.enqueue({ id });
	}
});

// It asks nobody's choice, because a person may turn a kind off while its notification still stands on their phone.
export const withdraw = Effect.fn("Push.withdraw")(function* (owner: string, kind: string, key?: string) {
	const devices = yield* devicesOf(owner);
	yield* Effect.gen(function* () {
		yield* endEarlier(owner, kind, key);
		yield* enqueueSealed(
			devices.filter(({ platform }) => platform === "android"),
			{
				collapseId: yield* (yield* SecureRandom.SecureRandom).uuidV4(),
				does: "withdraws",
				expiresAt: undefined,
				owner,
				plaintext: withdrawalPlaintext({ k: kind, s: yield* DateTime.now, ...(key === undefined ? {} : { x: key }) }),
			},
		);
	}).pipe(transact());
});
