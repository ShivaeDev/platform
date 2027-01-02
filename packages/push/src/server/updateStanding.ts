import { Effect, Redacted } from "effect";
import { devicesOf } from "#server/devicesOf.ts";
import { enqueueSealed } from "#server/enqueueSealed.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { seal } from "#server/seal.ts";
import { standingUpdates } from "#server/standingUpdates.ts";

interface Update {
	readonly collapseId: string;
	readonly key: string | undefined;
	readonly kind: string;
	readonly owner: string;
	readonly plaintext: Uint8Array;
}

// An Android phone knows by itself what stands there. For an iPhone the table knows it.
export const updateStanding = Effect.fn("Push.updateStanding")(function* ({ collapseId, key, kind, owner, plaintext }: Update) {
	const devices = yield* devicesOf(owner);
	const kept = yield* PushStanding;
	for (const { id, token } of yield* kept.findMany({ where: { kind, owner, withdrawn: false, ...(key === undefined ? {} : { key }) } })) {
		const device = devices.find((each) => each.token === token);
		if (device === undefined) {
			continue;
		}
		const sealed = yield* seal(Redacted.value(device.key), plaintext);
		yield* kept.updateVoid({ id, owner, sealed }, { columns: ["sealed"] });
		yield* standingUpdates.enqueue({ id });
	}
	yield* enqueueSealed(
		devices.filter(({ platform }) => platform === "android"),
		{ collapseId, does: "updates", expiresAt: undefined, owner, plaintext },
	);
});
