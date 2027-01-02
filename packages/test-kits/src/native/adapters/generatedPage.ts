import { WebPlugin } from "@capacitor/core";
import type { PhonePlugins } from "@shivaedev/native/client/PhonePlugins.ts";
import type { Phone, PhoneSystem } from "#native/adapters/phonePlugins.ts";
import { answers } from "#native/adapters/silences.ts";
import type { FakePart } from "#native/FakePart.ts";
import { iphoneBottom } from "#native/pageBottom.ts";

class PageEvents extends WebPlugin {
	tapped(index: number) {
		this.notifyListeners("selectedTabTap", { index });
	}
}

// The plugin in the generated projects, of which each system has its own calls.
export function generatedPage(phone: Phone, parts: readonly FakePart[]): PhonePlugins["page"] {
	const events = new PageEvents();
	function only<A>(system: PhoneSystem, name: "safeArea" | "share" | "shareFile" | "tabBarTheme" | "watchTabs", answer: () => A): Promise<A> {
		return phone.system === system
			? answers(phone, "page", () => Promise.resolve(answer()))
			: Promise.reject(new Error(`"NativePage.${name}()" is not implemented on ${phone.system === "iOS" ? "ios" : "android"}`));
	}
	return {
		addListener: (event, listener) => events.addListener(event, listener),
		// An iPhone answers once the page is gone, and Android as soon as its browser is in front.
		openSignIn: ({ url }) =>
			answers(phone, "page", () => {
				const left = Promise.withResolvers<{ readonly link?: string }>();
				phone.signInPage = { leaves: (link) => left.resolve(link === undefined ? {} : { link }), url };
				return phone.system === "iOS" ? left.promise : Promise.resolve({});
			}),
		safeArea: () => only("iOS", "safeArea", () => ({ bottom: iphoneBottom() })),
		share: ({ text }) =>
			only("Android", "share", () => {
				phone.shared.push(text);
			}),
		shareFile: ({ base64, name }) =>
			only("Android", "shareFile", () => {
				phone.shared.push(`${name}: ${atob(base64)}`);
			}),
		show: ({ background, dark }) =>
			answers(phone, "bars", () => {
				phone.background = background;
				phone.bars = dark ? "dark" : "light";
				return Promise.resolve();
			}),
		tabBarTheme: ({ dark }) =>
			only("iOS", "tabBarTheme", () => {
				for (const part of parts) {
					part.tabBarTheme?.(dark);
				}
			}),
		watchTabs: () =>
			only("Android", "watchTabs", () => {
				for (const part of parts) {
					part.watchTabs?.((index) => events.tapped(index));
				}
			}),
	};
}
