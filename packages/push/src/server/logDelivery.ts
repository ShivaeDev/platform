import { Console, Effect, Redacted } from "effect";
import type { PushDelivery } from "#server/PushTransport.ts";
import { unseal } from "#server/seal.ts";

// A developer without provider keys reads each notification in the terminal, opened with the device key the way the phone would open it.
export const logDelivery = Effect.fn("PushTransport.logDelivery")(function* ({ device, sealed }: PushDelivery) {
	const message = yield* unseal(Redacted.value(device.key), sealed).pipe(Effect.orDie);
	const lines = [`Push to ${device.platform} device of ${device.owner}: ${message.t}`, message.b];
	if (message.r !== undefined) {
		lines.push(`Opens ${message.r}`);
	}
	if (message.c !== undefined) {
		lines.push(`Buttons: ${message.c}`);
	}
	yield* Console.log(lines.join("\n"));
	return "delivered" as const;
});
