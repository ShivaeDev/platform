import type { PermissionStatus, PushNotificationsPlugin } from "@capacitor/push-notifications";
import { Effect, Latch, Layer } from "effect";
import { type KeptPush, PushPlugins } from "@shivaedev/native/client/parts/PushPlugins.ts";
import { withLive } from "@shivaedev/test-story/server/withLive.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import { fakePhoneSettings } from "#native/fakePhoneSettings.ts";

type Permission = "denied" | "granted" | "unasked";

export interface FakePushOptions {
	// Android 12 and older let every app send and ask the person nothing.
	readonly asksPerson?: boolean;
	readonly opensSettings?: boolean | undefined;
	readonly permission?: Permission;
}

const KEY = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";

interface Phone {
	allowed: Permission;
	key: boolean;
	refusal: string;
	starts?: string | null;
	token: string;
}

interface Waiting {
	readonly answer: (status: PermissionStatus) => void;
}

function statusOf(permission: Permission): PermissionStatus {
	return { receive: permission === "unasked" ? "prompt" : permission };
}

// The phone's notifications as far as the page sees them: what the person allows, the phone's address and the key. Give it to installedPhone as
// one of its parts. A permission that is granted or denied from the start is one that the person gave the app at an earlier start.
export function fakePush({ asksPerson = true, opensSettings = true, permission = "unasked" }: FakePushOptions = {}) {
	const listeners = new Map<string, Set<(event: never) => void>>();
	const phone: Phone = { allowed: permission, key: permission === "granted", refusal: "", token: "phone-token-1" };
	const addresses: string[] = [];
	const settings = fakePhoneSettings(opensSettings);
	const questions: ("allows" | "refuses" | "waits")[] = [];
	const asked = Latch.makeUnsafe();
	let waiting: Waiting | undefined;
	function tell(name: string, event: object) {
		for (const listener of listeners.get(name) ?? []) {
			Reflect.apply(listener, undefined, [event]);
		}
	}
	const addListener: PushNotificationsPlugin["addListener"] = (name: string, listener: (event: never) => void) => {
		const heard = listeners.get(name) ?? new Set();
		heard.add(listener);
		listeners.set(name, heard);
		return Promise.resolve({
			remove: () => {
				heard.delete(listener);
				return Promise.resolve();
			},
		});
	};
	function permissionNow() {
		return statusOf(asksPerson ? phone.allowed : "granted");
	}
	const notifications = {
		addListener,
		checkPermissions: () => Promise.resolve(permissionNow()),
		register: () => {
			if (phone.refusal === "") {
				addresses.push(phone.token);
				tell("registration", { value: phone.token });
			} else {
				tell("registrationError", { error: phone.refusal });
			}
			return Promise.resolve();
		},
		requestPermissions: () => {
			if (!asksPerson || phone.allowed !== "unasked") {
				return Promise.resolve(permissionNow());
			}
			questions.push("waits");
			return new Promise<PermissionStatus>((resolve) => {
				waiting = { answer: resolve };
				asked.openUnsafe();
			});
		},
	};
	function kept(system: PhoneSystem): KeptPush {
		return {
			allowed: system === "iOS" || phone.allowed !== "denied",
			...(phone.key ? { key: KEY } : {}),
			...(system === "iOS" ? { apns: "production", ...(phone.starts === undefined ? {} : { starts: phone.starts }) } : {}),
		};
	}
	return {
		...settings.seen,
		addresses: (): readonly string[] => [...addresses],
		changesToken: (token: string) =>
			Effect.sync(() => {
				phone.token = token;
				tell("registration", { value: token });
			}),
		givesNoToken: (reason: string) =>
			Effect.sync(() => {
				phone.refusal = reason;
			}),
		knowsStarts: (starts: string | null) =>
			Effect.sync(() => {
				phone.starts = starts;
				tell("registration", { value: phone.token });
			}),
		layer: (system: PhoneSystem) =>
			Layer.succeed(PushPlugins, {
				kept: {
					...settings.calls,
					make: () => {
						phone.key = true;
						return Promise.resolve(kept(system));
					},
					read: () => Promise.resolve(kept(system)),
				},
				notifications,
			}),
		personAnswers: (answer: "allows" | "refuses") =>
			Effect.gen(function* () {
				yield* withLive(
					Effect.timeoutOrElse(asked.await, {
						duration: "3 seconds",
						orElse: () => Effect.die(new Error("The phone asks the person nothing.\nhelp: Let the app ask for notifications first.")),
					}),
				);
				asked.closeUnsafe();
				phone.allowed = answer === "allows" ? "granted" : "denied";
				questions[questions.length - 1] = answer;
				waiting?.answer(statusOf(phone.allowed));
				waiting = undefined;
			}),
		personSets: (allowed: Permission) =>
			Effect.sync(() => {
				phone.allowed = allowed;
				phone.key = phone.key && allowed !== "unasked";
			}),
		questions: (): readonly string[] => [...questions],
		reopens: () => listeners.clear(),
	};
}
