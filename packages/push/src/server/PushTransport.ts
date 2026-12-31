import { Context, type DateTime, type Effect } from "effect";
import type { RetryAt } from "@shivaedev/jobs/server/definition.ts";
import type { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import type { PushDevice } from "#server/PushDevices.ts";
import type { PushRefused } from "#server/PushRefused.ts";
import type { PushUnavailable } from "#server/PushUnavailable.ts";
import type { Placeholder } from "#server/payloads.ts";
import type { Standing } from "#server/Standing.ts";

export interface PushDelivery {
	readonly collapseId: string;
	readonly device: PushDevice;
	readonly expiresAt?: DateTime.Utc | undefined;
	readonly placeholder: Placeholder;
	readonly sealed: string;
	// The sealed text is then a SealedWithdrawal, and only an Android phone gets it.
	readonly withdraws: boolean;
}

// "gone" means the provider says the token will never reach the app again, so the device is forgotten.
export type DeliveryOutcome = "delivered" | "gone";

export type DeliveryFailure = PermanentFailure | PushRefused | PushUnavailable | RetryAt;

export class PushTransport extends Context.Service<
	PushTransport,
	{ readonly deliver: (delivery: PushDelivery) => Effect.Effect<DeliveryOutcome, DeliveryFailure>; readonly standing: Standing }
>()("@shivaedev/push/PushTransport") {}
