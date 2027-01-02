import { DateTime, Effect, Option, Redacted, type Schema } from "effect";
import { OpenSessions } from "@shivaedev/identity/server/OpenSessions.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { deliverStanding } from "#server/deliverStanding.ts";
import { keyFingerprint } from "#server/keyFingerprint.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { type PushDeed, PushTransport } from "#server/PushTransport.ts";
import type { Placeholder } from "#server/payloads.ts";
import type { pushDeliveries } from "#server/pushDeliveries.ts";

type Delivery = Schema.Schema.Type<(typeof pushDeliveries)["schema"]>;

function deedOf({ updates, withdraws }: Delivery): PushDeed {
	if (withdraws) {
		return "withdraws";
	}
	return updates ? "updates" : "shows";
}

export const deliver = Effect.fn("Push.deliver")(function* (placeholder: Placeholder, delivery: Delivery) {
	const now = yield* DateTime.now;
	if (delivery.expiresAt !== undefined && DateTime.isGreaterThanOrEqualTo(now, delivery.expiresAt)) {
		yield* Effect.logInfo("The push message's lifetime passed before it was delivered, so it is dropped");
		return;
	}
	const devices = yield* PushDevices;
	const found = yield* devices.findOne({ where: { owner: anyone, token: Redacted.value(delivery.token) } });
	if (Option.isNone(found)) {
		return;
	}
	const device = found.value;
	if (device.owner !== delivery.owner || (yield* keyFingerprint(Redacted.value(device.key))) !== delivery.keyFingerprint) {
		yield* Effect.logInfo("The phone was registered again after the message was queued, so the message is dropped");
		return;
	}
	// A phone that is lost or lent stays silent once its session has ended, wherever somebody ended it.
	if (device.session !== null && !(yield* (yield* OpenSessions).isOpen(device.session))) {
		yield* Effect.logInfo("Nobody is signed in on this device any more, so it is forgotten");
		yield* devices.delete({ owner: device.owner, token: device.token });
		return;
	}
	const message = { expiresAt: delivery.expiresAt, placeholder, sealed: delivery.sealed };
	const sealed =
		delivery.standing === undefined
			? Option.some(delivery.sealed)
			: yield* deliverStanding({ ...message, device, id: delivery.standing, quiet: delivery.quiet ?? false });
	if (Option.isNone(sealed)) {
		return;
	}
	const transport = yield* PushTransport;
	const outcome = yield* transport.deliver({
		...message,
		collapseId: delivery.collapseId,
		device,
		does: deedOf(delivery),
		sealed: sealed.value,
	});
	if (outcome === "gone") {
		yield* Effect.logInfo("The push provider no longer knows this device, so it is forgotten");
		yield* devices.delete({ owner: device.owner, token: device.token });
	}
});
