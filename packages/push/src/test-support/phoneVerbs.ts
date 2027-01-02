import { Effect } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { PushDevices } from "#server/PushDevices.ts";
import type { ReceivedPush } from "#server/pushPhones.ts";
import { registerDevice } from "#server/registerDevice.ts";
import type { PushEngine } from "#test/pushEngine.ts";
import { ANSWER_PATH, type PushRegistration } from "#wire.ts";

interface PhoneKind {
	readonly apns?: "development" | "production";
	readonly platform?: "android" | "ios";
}

export const registerPhone = Effect.fnUntraced(function* (
	engine: PushEngine,
	owner: string,
	phone: string,
	{ apns = "development", platform = "ios" }: PhoneKind = {},
) {
	engine.phoneNames.push(phone);
	const registration = yield* engine.phones.askForPush(phone, platform, apns);
	yield* registerDevice(owner, registration, `the session on ${phone}`).pipe(Effect.provideContext(engine.producer));
	return registration;
});

export function phoneVerbs(engine: PushEngine, tell: (line: string) => void) {
	const register = Effect.fnUntraced(function* (owner: string, phone: string, registration: PushRegistration) {
		yield* registerDevice(owner, registration, `the session on ${phone}`).pipe(Effect.provideContext(engine.producer));
	});
	function answer(notification: ReceivedPush, button: string, text?: string) {
		return engine.phones.answer(engine.origin, notification, button, text).pipe(Effect.provide(FetchHttpClient.layer));
	}
	return {
		allowsNoLiveActivities: (owner: string, phone: string) =>
			Effect.gen(function* () {
				tell(`${owner} turns Live Activities off on ${phone}, and the app registers that`);
				yield* register(owner, phone, yield* engine.phones.allowsNoLiveActivities(phone));
			}),
		answer: (notification: ReceivedPush, button: string) => {
			tell(`the phone posts the ${button} button's answer`);
			return answer(notification, button);
		},
		answerFromTwoPhones: (notification: ReceivedPush, button: string) => {
			tell(`two phones post the ${button} button's answer at the same time`);
			return Effect.all([answer(notification, button), answer(notification, button)], { concurrency: "unbounded" });
		},
		forget: (phone: string) =>
			Effect.gen(function* () {
				tell(`the app forgets ${phone}`);
				const { token } = yield* engine.phones.registration(phone);
				yield* Effect.flatMap(PushDevices, (devices) => devices.delete({ owner: anyone, token })).pipe(Effect.provideContext(engine.producer));
			}),
		nextPush: (phone: string) => engine.phones.nextPush(phone),
		open: engine.phones.open,
		postAnswer: (body: string) =>
			Effect.gen(function* () {
				tell(`someone posts ${body.length} characters to the answer route`);
				const request = HttpClientRequest.post(new URL(ANSWER_PATH, engine.origin)).pipe(HttpClientRequest.bodyText(body, "application/json"));
				return (yield* (yield* HttpClient.HttpClient).execute(request)).status;
			}).pipe(Effect.provide(FetchHttpClient.layer)),
		received: engine.phones.received,
		register: (owner: string, phone: string, kind?: PhoneKind) => {
			tell(`${owner} allows notifications on ${phone}, and the app registers it`);
			return Effect.asVoid(registerPhone(engine, owner, phone, kind));
		},
		renewKey: (owner: string, phone: string) =>
			Effect.gen(function* () {
				tell(`${phone} makes a new device key, and the app registers it for ${owner}`);
				yield* register(owner, phone, yield* engine.phones.renewKey(phone));
			}),
		renewToken: (owner: string, phone: string) =>
			Effect.gen(function* () {
				tell(`${phone} gets a new token for the same device key, and the app registers it for ${owner}`);
				yield* register(owner, phone, yield* engine.phones.renewToken(phone));
			}),
		reply: (notification: ReceivedPush, button: string, text: string) => {
			tell(`the person types "${text}" into the ${button} button's field and sends it`);
			return answer(notification, button, text);
		},
		reRegister: (owner: string, phone: string) =>
			Effect.gen(function* () {
				tell(`${owner} signs in on ${phone}, and the app registers its token for ${owner}`);
				yield* register(owner, phone, yield* engine.phones.registration(phone));
			}),
		restartsWithoutKnowing: (owner: string, phone: string) =>
			Effect.gen(function* () {
				tell(`${phone} starts the app and does not yet say where a Live Activity starts, and the app registers it for ${owner}`);
				const registration = yield* engine.phones.registration(phone);
				const { starts: _, ...known } = registration.platform === "ios" ? registration : { ...registration, starts: undefined };
				yield* register(owner, phone, known);
			}),
		showing: engine.phones.showing,
		uninstall: (phone: string) => {
			tell(`the app is removed from ${phone}`);
			return engine.phones.uninstall(phone);
		},
	};
}
