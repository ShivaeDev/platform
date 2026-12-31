import { Effect, Option } from "effect";
import type { PushDevice } from "#server/PushDevices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { type PushDelivery, PushTransport } from "#server/PushTransport.ts";
import type { standingEnds } from "#server/standingEnds.ts";
import type { standingUpdates } from "#server/standingUpdates.ts";

interface StandingDelivery extends Pick<PushDelivery, "expiresAt" | "placeholder" | "sealed"> {
	readonly device: PushDevice;
	readonly id: string;
	readonly quiet: boolean;
}

// Answers whether the phone needs nothing more: it stands there, or the app took it back before it could. What came while it started may have
// reached nothing yet, so it looks again.
export const deliverStanding = Effect.fn("Push.deliverStanding")(function* ({ device, id, ...message }: StandingDelivery) {
	const kept = yield* PushStanding;
	const { standing } = yield* PushTransport;
	const found = yield* kept.find(id);
	if (Option.isNone(found) || found.value.withdrawn) {
		return true;
	}
	const { apns, channel: known, sealed } = found.value;
	if (device.starts === null) {
		return false;
	}
	const channel = known === null ? yield* standing.open(apns) : Option.some(known);
	if (Option.isNone(channel)) {
		return false;
	}
	yield* kept.opened(id, channel.value);
	if (
		(yield* standing.start({ ...message, apns, channel: channel.value, starts: device.starts, ...(sealed === null ? {} : { sealed }) })) === "refused"
	) {
		yield* (yield* PushDevices).startsNone(device.token);
		return false;
	}
	const now = Option.getOrUndefined(yield* kept.find(id));
	if (now?.withdrawn === true) {
		yield* standing.end({ apns, channel: channel.value });
	} else if (now?.sealed !== undefined && now.sealed !== null && now.sealed !== sealed) {
		yield* standing.change({ apns, channel: channel.value, sealed: now.sealed });
	}
	return true;
});

// Without a channel it has not started yet, and then starts with this text.
export const changeStanding = Effect.fn("Push.changeStanding")(function* ({ id }: (typeof standingUpdates)["schema"]["Type"]) {
	const { standing } = yield* PushTransport;
	const found = Option.getOrUndefined(yield* (yield* PushStanding).find(id));
	if (found === undefined || found.withdrawn || found.channel === null || found.sealed === null) {
		return;
	}
	yield* standing.change({ apns: found.apns, channel: found.channel, sealed: found.sealed });
});

export const endStanding = Effect.fn("Push.endStanding")(function* ({ forgets, id }: (typeof standingEnds)["schema"]["Type"]) {
	const kept = yield* PushStanding;
	const { standing } = yield* PushTransport;
	const found = yield* kept.find(id);
	if (Option.isNone(found)) {
		return;
	}
	const { apns, channel, withdrawn } = found.value;
	if (channel !== null && !(withdrawn && forgets)) {
		yield* standing.end({ apns, channel });
	}
	if (forgets) {
		if (channel !== null) {
			yield* standing.close({ apns, channel });
		}
		yield* kept.forget(id);
	}
});
