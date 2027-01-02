import { Effect, Option } from "effect";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { type PushDevice, PushDevices } from "#server/PushDevices.ts";
import { PushStanding } from "#server/PushStanding.ts";
import { type PushDelivery, PushTransport } from "#server/PushTransport.ts";
import type { standingEnds } from "#server/standingEnds.ts";
import type { standingUpdates } from "#server/standingUpdates.ts";

interface StandingDelivery extends Pick<PushDelivery, "expiresAt" | "placeholder" | "sealed"> {
	readonly device: PushDevice;
	readonly id: string;
	readonly quiet: boolean;
}

const standingAt = Effect.fnUntraced(function* (id: string) {
	return yield* (yield* PushStanding).findOne({ where: { id, owner: anyone } });
});

// Answers the sealed text to show as a notification, or none when the phone needs nothing more: a Live Activity stands there, or the app took it
// back before it could. What came while it started may have reached nothing yet, so it looks again.
export const deliverStanding = Effect.fn("Push.deliverStanding")(function* ({ device, id, ...message }: StandingDelivery) {
	const { standing } = yield* PushTransport;
	const found = yield* standingAt(id);
	if (Option.isNone(found) || found.value.withdrawn) {
		return Option.none();
	}
	const { apns, channel: known, owner, sealed } = found.value;
	const text = Option.some(sealed ?? message.sealed);
	if (apns === null || device.starts === null) {
		return text;
	}
	const channel = known === null ? yield* standing.open(apns) : Option.some(known);
	if (Option.isNone(channel)) {
		return text;
	}
	yield* (yield* PushStanding).updateVoid({ channel: channel.value, id, owner }, { columns: ["channel"] });
	if (
		(yield* standing.start({ ...message, apns, channel: channel.value, starts: device.starts, ...(sealed === null ? {} : { sealed }) })) === "refused"
	) {
		yield* (yield* PushDevices).updateVoid({ owner: device.owner, starts: null, token: device.token }, { columns: ["starts"] });
		return text;
	}
	const now = Option.getOrUndefined(yield* standingAt(id));
	if (now?.withdrawn === true) {
		yield* standing.end({ apns, channel: channel.value });
	} else if (now?.sealed !== undefined && now.sealed !== null && now.sealed !== sealed) {
		yield* standing.change({ apns, channel: channel.value, sealed: now.sealed });
	}
	return Option.none();
});

// Without a channel it has not started yet, and then starts with this text.
export const changeStanding = Effect.fn("Push.changeStanding")(function* ({ id }: (typeof standingUpdates)["schema"]["Type"]) {
	const { standing } = yield* PushTransport;
	const found = Option.getOrUndefined(yield* standingAt(id));
	if (found === undefined || found.withdrawn || found.apns === null || found.channel === null || found.sealed === null) {
		return;
	}
	yield* standing.change({ apns: found.apns, channel: found.channel, sealed: found.sealed });
});

export const endStanding = Effect.fn("Push.endStanding")(function* ({ forgets, id }: (typeof standingEnds)["schema"]["Type"]) {
	const { standing } = yield* PushTransport;
	const found = yield* standingAt(id);
	if (Option.isNone(found)) {
		return;
	}
	const { apns, channel, owner, withdrawn } = found.value;
	if (apns !== null && channel !== null && !(withdrawn && forgets)) {
		yield* standing.end({ apns, channel });
	}
	if (forgets) {
		if (apns !== null && channel !== null) {
			yield* standing.close({ apns, channel });
		}
		yield* (yield* PushStanding).delete({ id, owner });
	}
});
