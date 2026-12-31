import { Effect, Redacted } from "effect";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { PushJobs } from "#server/pushDeliveries.ts";
import { seal } from "#server/seal.ts";
import { standingUpdates } from "#server/standingUpdates.ts";

interface Update {
	readonly collapseId: string;
	readonly kind: string;
	readonly owner: string;
	readonly plaintext: Uint8Array;
}

// An Android phone knows by itself what stands there. For an iPhone the table knows it.
export const updateStanding = Effect.fn("Push.updateStanding")(function* ({ collapseId, kind, owner, plaintext }: Update) {
	const devices = yield* (yield* PushDevices).ofOwner(owner);
	const kept = yield* PushStanding;
	const jobs = yield* PushJobs;
	for (const { id, token } of yield* kept.standing(owner, kind)) {
		const device = devices.find((each) => each.token === token);
		if (device !== undefined) {
			yield* kept.changed(id, yield* seal(Redacted.value(device.key), plaintext));
			yield* jobs.enqueue(standingUpdates, { id });
		}
	}
	yield* enqueueSealed(
		devices.filter(({ platform }) => platform === "android"),
		{ collapseId, does: "updates", expiresAt: undefined, owner, plaintext },
	);
});
