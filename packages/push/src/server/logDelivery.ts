import { Console, Effect, Redacted } from "effect";
import type { PushDelivery } from "#server/PushTransport.ts";
import { unseal, unsealWithdrawal } from "#server/seal.ts";

// A developer without provider keys reads each notification in the terminal, opened with the device key the way the phone would open it.
export const logDelivery = Effect.fn("PushTransport.logDelivery")(function* ({ device, does, sealed }: PushDelivery) {
	if (does === "withdraws") {
		const { k } = yield* unsealWithdrawal(Redacted.value(device.key), sealed).pipe(Effect.orDie);
		yield* Console.log(`Push to ${device.platform} device of ${device.owner} takes back: ${k}`);
		return "delivered" as const;
	}
	const message = yield* unseal(Redacted.value(device.key), sealed).pipe(Effect.orDie);
	const lines = [`Push to ${device.platform} device of ${device.owner}${does === "updates" ? " changes" : ""}: ${message.t}`, message.b];
	if (message.r !== undefined) {
		lines.push(`Opens ${message.r}`);
	}
	if (message.m !== undefined) {
		lines.push(`Buttons: ${message.m.map(({ t }) => t).join(", ")}`);
	}
	yield* Console.log(lines.join("\n"));
	return "delivered" as const;
});
