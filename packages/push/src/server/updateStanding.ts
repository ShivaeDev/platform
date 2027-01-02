import { Effect, Redacted } from "effect";
import { devicesOf } from "#server/devicesOf.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { seal } from "#server/seal.ts";
import { standingUpdates } from "#server/standingUpdates.ts";

interface Update {
	readonly collapseId: string;
	readonly key: string;
	readonly kind: string;
	readonly owner: string;
	readonly plaintext: Uint8Array;
}

// The table keeps the newest text for what has not come yet. An Android phone also changes by itself what stands there.
export const updateStanding = Effect.fn("Push.updateStanding")(function* ({ collapseId, key, kind, owner, plaintext }: Update) {
	const devices = yield* devicesOf(owner);
	const kept = yield* PushStanding;
	for (const { id, token } of yield* kept.findMany({ where: { key, kind, owner, withdrawn: false } })) {
		const device = devices.find((each) => each.token === token);
		if (device === undefined) {
			continue;
		}
		const sealed = yield* seal(Redacted.value(device.key), plaintext);
		yield* kept.updateVoid({ id, owner, sealed }, { columns: ["sealed"] });
		if (device.platform === "ios") {
			yield* standingUpdates.enqueue({ id });
		}
	}
	yield* enqueueSealed(
		devices.filter(({ platform }) => platform === "android"),
		{ collapseId, does: "updates", expiresAt: undefined, owner, plaintext },
	);
});
