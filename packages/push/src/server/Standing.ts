import type { DateTime, Effect, Option } from "effect";
import type { DeliveryFailure } from "#server/PushTransport.ts";
import type { Placeholder } from "#server/payloads.ts";

type ApnsEnvironment = "development" | "production";

export interface StandingStart {
	readonly apns: ApnsEnvironment;
	readonly channel: string;
	readonly expiresAt?: DateTime.Utc | undefined;
	readonly placeholder: Placeholder;
	readonly quiet: boolean;
	readonly sealed: string;
	readonly starts: string;
}

export interface StandingChannel {
	readonly apns: ApnsEnvironment;
	readonly channel: string;
}

export interface StandingChange extends StandingChannel {
	readonly sealed: string;
}

// What an iPhone keeps in sight until the server ends it. Apple gives the server an address for ending one only through the app, which may not
// run then. A channel of its own for each needs no answer from the phone: the phone listens to it from the start.
export interface Standing {
	readonly change: (change: StandingChange) => Effect.Effect<void, DeliveryFailure>;
	readonly close: (channel: StandingChannel) => Effect.Effect<void, DeliveryFailure>;
	readonly end: (channel: StandingChannel) => Effect.Effect<void, DeliveryFailure>;
	// None when Apple gives the app no channel, and "refused" when it starts nothing on this phone. A notification takes its place then.
	readonly open: (apns: ApnsEnvironment) => Effect.Effect<Option.Option<string>, DeliveryFailure>;
	readonly start: (start: StandingStart) => Effect.Effect<"refused" | "started", DeliveryFailure>;
}
