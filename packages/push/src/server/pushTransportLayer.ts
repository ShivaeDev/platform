import { Config, Effect, Layer, Option } from "effect";
import { Aead } from "effect/crypto";
import { isDeployment } from "@shivaedev/environment/deployment.ts";
import { PermanentFailure } from "@shivaedev/jobs/server/PermanentFailure.ts";
import { apnsTransport } from "#server/apnsTransport.ts";
import { fcmTransport } from "#server/fcmTransport.ts";
import { logDelivery } from "#server/logDelivery.ts";
import { type PushDelivery, PushTransport } from "#server/PushTransport.ts";
import { pushCrypto } from "#server/pushCrypto.ts";
import type { Standing } from "#server/Standing.ts";

const apnsSettings = Config.option(Config.Redacted("APNS_KEY")).pipe(
	Config.mapEffect((key) =>
		Option.isNone(key)
			? Effect.succeed(Option.none())
			: Config.all({ keyId: Config.String("APNS_KEY_ID"), teamId: Config.String("APNS_TEAM_ID"), topic: Config.String("APNS_TOPIC") }).pipe(
					Effect.map((settings) => Option.some({ ...settings, key: key.value })),
				),
	),
);

const NOT_CONFIGURED = { android: "FCM is not configured: set FCM_SERVICE_ACCOUNT", ios: "APNs is not configured: set APNS_KEY" } as const;

// Without Apple's key nothing can stand, and the notification that takes its place says what is missing.
const NO_STANDING: Standing = {
	change: () => Effect.void,
	close: () => Effect.void,
	end: () => Effect.void,
	open: () => Effect.succeedNone,
	start: () => Effect.succeed("refused"),
};

// Each platform sends through its provider once its variables are set. Without them a development process prints what it would send,
// and a deployment fails the delivery and names the missing variable.
export function pushTransportLayer() {
	return Layer.effect(
		PushTransport,
		Effect.gen(function* () {
			const apns = yield* apnsSettings;
			const fcm = yield* Config.option(Config.Redacted("FCM_SERVICE_ACCOUNT"));
			const deployed = yield* isDeployment;
			const aead = yield* Aead.Aead;
			function unconfigured(delivery: PushDelivery) {
				return deployed
					? Effect.fail(new PermanentFailure({ reason: NOT_CONFIGURED[delivery.device.platform] }))
					: logDelivery(delivery).pipe(Effect.provideService(Aead.Aead, aead));
			}
			const ios = Option.isSome(apns) ? yield* apnsTransport(apns.value) : { deliver: unconfigured, standing: NO_STANDING };
			const android = Option.isSome(fcm) ? yield* fcmTransport(fcm.value) : unconfigured;
			return {
				deliver: (delivery: PushDelivery) => (delivery.device.platform === "ios" ? ios.deliver(delivery) : android(delivery)),
				standing: ios.standing,
			};
		}),
	).pipe(Layer.provide(pushCrypto));
}
