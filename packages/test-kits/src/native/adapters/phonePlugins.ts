import { KeychainAccess, type SecureStoragePlugin } from "@aparajita/capacitor-secure-storage";
import { SystemBarsStyle, WebPlugin } from "@capacitor/core";
import type { PhonePlugins } from "@shivaedev/native/client/PhonePlugins.ts";
import type { PageHistory } from "@shivaedev/native/client/pageHistory.ts";
import type { NativeApp } from "@shivaedev/native/NativeApp.ts";
import { NATIVE_PAGE } from "@shivaedev/native/nativePage.ts";
import { generatedPage } from "#native/adapters/generatedPage.ts";
import { answers, type Silence } from "#native/adapters/silences.ts";
import type { FakePart } from "#native/FakePart.ts";

export type PhoneSystem = "Android" | "iOS";

interface SignInPage {
	readonly leaves: (link: string | undefined) => void;
	readonly url: string;
}

interface Stored {
	readonly leavesPhone: boolean;
	readonly value: Parameters<SecureStoragePlugin["set"]>[1];
}

export interface Phone {
	readonly app: Pick<NativeApp, "id" | "name">;
	background: string | undefined;
	bars: "dark" | "light" | undefined;
	readonly build: () => number;
	readonly hasShareSheet: boolean;
	inFront: boolean;
	link: string | undefined;
	locked: boolean;
	readonly shared: string[];
	signInPage: SignInPage | undefined;
	readonly silent: Map<keyof PhonePlugins, Silence>;
	spoiled: boolean;
	// Waits as long as the storage takes to answer.
	storageAnswers: (() => Promise<void>) | undefined;
	readonly stored: Map<string, Stored>;
	readonly system: PhoneSystem;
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
	getInfo() {
		const { app, build } = this.#phone;
		return answers(this.#phone, "app", () => Promise.resolve({ ...app, build: String(build()), version: "1.0.0" }));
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

export function phonePlugins(phone: Phone, events: AppEvents, history: PageHistory, parts: readonly FakePart[]): PhonePlugins {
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
		page: generatedPage(phone, parts),
		platform: {
			getPlatform: () => (phone.system === "iOS" ? "ios" : "android"),
			isNativePlatform: () => true,
			PluginHeaders: [
				{ methods: phone.hasShareSheet && phone.system === "Android" ? [{ name: "share" }, { name: "shareFile" }] : [], name: NATIVE_PAGE },
				...parts.flatMap(({ plugin }) => (plugin === undefined ? [] : [{ methods: plugin.methods.map((name) => ({ name })), name: plugin.name }])),
			],
		},
		storage: secureStorage(phone),
	};
}
