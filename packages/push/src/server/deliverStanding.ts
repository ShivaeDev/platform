import { Effect, Option } from "effect";
import type { PushDevice } from "#server/PushDevices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { type PushDelivery, PushTransport } from "#server/PushTransport.ts";
import type { standingEnds } from "#server/standingEnds.ts";

interface StandingDelivery extends Pick<PushDelivery, "expiresAt" | "placeholder" | "sealed"> {
	readonly device: PushDevice;
	readonly id: string;
	readonly quiet: boolean;
}

// Answers whether the phone needs nothing more: it stands there, or the app took it back before it could.
export const deliverStanding = Effect.fn("Push.deliverStanding")(function* ({ device, id, ...message }: StandingDelivery) {
	const kept = yield* PushStanding;
	const { standing } = yield* PushTransport;
	const found = yield* kept.find(id);
	if (Option.isNone(found) || found.value.withdrawn) {
		return true;
	}
	const { apns, channel: known } = found.value;
	if (device.starts === null) {
		return false;
	}
	const channel = known === null ? yield* standing.open(apns) : Option.some(known);
	if (Option.isNone(channel)) {
		return false;
	}
	yield* kept.opened(id, channel.value);
	if ((yield* standing.start({ ...message, apns, channel: channel.value, starts: device.starts })) === "refused") {
		yield* (yield* PushDevices).startsNone(device.token);
		return false;
	}
	// A withdrawal that came while it started may have ended nothing yet.
	if (Option.exists(yield* kept.find(id), ({ withdrawn }) => withdrawn)) {
		yield* standing.end({ apns, channel: channel.value });
	}
	return true;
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
