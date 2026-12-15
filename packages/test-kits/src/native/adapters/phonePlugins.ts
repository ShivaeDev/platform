import { KeychainAccess, type SecureStoragePlugin } from "@aparajita/capacitor-secure-storage";
import { SystemBarsStyle, WebPlugin } from "@capacitor/core";
import { Deferred, Effect } from "effect";
import type { PhonePlugins } from "@shivaedev/native/client/PhonePlugins.ts";
import type { PageHistory } from "@shivaedev/native/client/pageHistory.ts";
import { iphoneBottom } from "#native/pageBottom.ts";

export type PhoneSystem = "Android" | "iOS";

interface Stored {
	readonly leavesPhone: boolean;
	readonly value: Parameters<SecureStoragePlugin["set"]>[1];
}

export interface Silence {
	readonly asked: Deferred.Deferred<void>;
	readonly over: Deferred.Deferred<void>;
}

export interface Phone {
	background: string | undefined;
	bars: "dark" | "light" | undefined;
	inFront: boolean;
	link: string | undefined;
	locked: boolean;
	readonly silent: Map<keyof PhonePlugins, Silence>;
	spoiled: boolean;
	// Waits as long as the storage takes to answer.
	storageAnswers: (() => Promise<void>) | undefined;
	readonly stored: Map<string, Stored>;
	readonly system: PhoneSystem;
}

function answers<A>({ silent }: Phone, plugin: keyof PhonePlugins, answer: () => Promise<A>): Promise<A> {
	const silence = silent.get(plugin);
	return silence === undefined
		? answer()
		: Effect.runPromise(Effect.andThen(Deferred.succeed(silence.asked, undefined), Deferred.await(silence.over))).then(answer);
}

export function silences(phone: Phone, plugin: keyof PhonePlugins) {
	return Effect.sync(() => {
		const silence = { asked: Deferred.makeUnsafe<void>(), over: Deferred.makeUnsafe<void>() };
		phone.silent.set(plugin, silence);
		return {
			asked: Deferred.await(silence.asked),
			ends: Effect.suspend(() => {
				phone.silent.delete(plugin);
				return Effect.asVoid(Deferred.succeed(silence.over, undefined));
			}),
		};
	});
}

export class AppEvents extends WebPlugin {
	readonly #phone: Phone;
	constructor(phone: Phone) {
		super();
		this.#phone = phone;
	}
	override addListener(event: string, listener: Parameters<WebPlugin["addListener"]>[1]) {
		return answers(this.#phone, "app", () => super.addListener(event, listener));
	}
	getLaunchUrl() {
		const { link } = this.#phone;
		return answers(this.#phone, "app", () => Promise.resolve(link === undefined ? undefined : { url: link }));
	}
	listening() {
		return Object.entries(this.listeners).flatMap(([event, listeners]) => listeners.map(() => event));
	}
	minimizeApp() {
		this.#phone.inFront = false;
		return Promise.resolve();
	}
	tell(event: "appUrlOpen" | "backButton" | "resume", detail: object, retained = false) {
		this.notifyListeners(event, detail, retained);
	}
}

// While an iPhone is locked, the plugin reads a login as missing. Android refuses the read, as it does when the login's key is lost.
function secureStorage(phone: Phone): PhonePlugins["storage"] {
	const { stored, system } = phone;
	function inStorage<A>(answer: () => Promise<A>) {
		const { storageAnswers } = phone;
		return answers(phone, "storage", storageAnswers === undefined ? answer : () => storageAnswers().then(answer));
	}
	function unlocked<A>(answer: () => A) {
		return inStorage(() => (phone.locked ? Promise.reject(new Error("The secure storage is locked")) : Promise.resolve(answer())));
	}
	return {
		get: (key) => {
			if (phone.locked && system === "iOS") {
				return inStorage(() => Promise.resolve(null));
			}
			return unlocked(() => {
				if (phone.spoiled && stored.has(key)) {
					throw new Error("The key of the stored value is lost");
				}
				return stored.get(key)?.value ?? null;
			});
		},
		remove: (key) => {
			function deleted() {
				phone.spoiled = false;
				return stored.delete(key);
			}
			return system === "iOS" ? inStorage(() => Promise.resolve(deleted())) : unlocked(deleted);
		},
		set: (key, value, _convertDate, sync, access) =>
			unlocked(() => {
				phone.spoiled = false;
				stored.set(key, { leavesPhone: sync !== false || access !== KeychainAccess.whenUnlockedThisDeviceOnly, value });
			}),
	};
}

export function phonePlugins(phone: Phone, events: AppEvents, history: PageHistory, themesTabBars: (dark: boolean) => void): PhonePlugins {
	return {
		app: events,
		bars: {
			setStyle: ({ style }) =>
				answers(phone, "bars", () => {
					phone.bars = style === SystemBarsStyle.Dark ? "dark" : "light";
					return Promise.resolve();
				}),
		},
		history,
		page: {
			safeArea: () =>
				phone.system === "iOS"
					? answers(phone, "page", () => Promise.resolve({ bottom: iphoneBottom() }))
					: Promise.reject(new Error('"NativePage.safeArea()" is not implemented on android')),
			show: ({ background, dark }) =>
				answers(phone, "bars", () => {
					phone.background = background;
					phone.bars = dark ? "dark" : "light";
					return Promise.resolve();
				}),
			tabBarTheme: ({ dark }) =>
				phone.system === "iOS"
					? answers(phone, "page", () => {
							themesTabBars(dark);
							return Promise.resolve();
						})
					: Promise.reject(new Error('"NativePage.tabBarTheme()" is not implemented on android')),
		},
		platform: { getPlatform: () => (phone.system === "iOS" ? "ios" : "android"), isNativePlatform: () => true },
		storage: secureStorage(phone),
	};
}
