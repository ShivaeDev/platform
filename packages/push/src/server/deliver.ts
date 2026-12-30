import { DateTime, Effect, Option, Redacted, type Schema } from "effect";
import { keyFingerprint } from "#server/keyFingerprint.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushTransport } from "#server/PushTransport.ts";
import type { Placeholder } from "#server/payloads.ts";
import type { pushDeliveries } from "#server/pushDeliveries.ts";

type Delivery = Schema.Schema.Type<(typeof pushDeliveries)["schema"]>;

export const deliver = Effect.fn("Push.deliver")(function* (placeholder: Placeholder, delivery: Delivery) {
	const now = yield* DateTime.now;
	if (delivery.expiresAt !== undefined && DateTime.isGreaterThanOrEqualTo(now, delivery.expiresAt)) {
		yield* Effect.logInfo("The push message's lifetime passed before it was delivered, so it is dropped");
		return;
	}
	const devices = yield* PushDevices;
	const found = yield* devices.find(Redacted.value(delivery.token));
	if (Option.isNone(found)) {
		return;
	}
	const device = found.value;
	if (device.owner !== delivery.owner || (yield* keyFingerprint(Redacted.value(device.key))) !== delivery.keyFingerprint) {
		yield* Effect.logInfo("The phone was registered again after the message was queued, so the message is dropped");
		return;
	}
	const transport = yield* PushTransport;
	const outcome = yield* transport.deliver({
		collapseId: delivery.collapseId,
		device,
		expiresAt: delivery.expiresAt,
		placeholder,
		sealed: delivery.sealed,
		withdraws: delivery.withdraws ?? false,
	});
	if (outcome === "gone") {
		yield* Effect.logInfo("The push provider no longer knows this device, so it is forgotten");
		yield* devices.forget(device.token);
	}
});
