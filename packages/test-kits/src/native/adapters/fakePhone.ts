import { type Context, Deferred, type Duration, Effect, Layer } from "effect";
import { INSTALLED } from "@shivaedev/native/client/adapters/onFirstStart.ts";
import { PhonePlugins } from "@shivaedev/native/client/PhonePlugins.ts";
import type { NativeApp } from "@shivaedev/native/NativeApp.ts";
import { nativeOrigins } from "@shivaedev/native/nativeOrigins.ts";
import { pageHost } from "@shivaedev/native/pageHost.ts";
import { pageWindow } from "#native/adapters/pageWindow.ts";
import { AppEvents, type Phone, type PhoneSystem, phonePlugins } from "#native/adapters/phonePlugins.ts";
import { webView } from "#native/adapters/webView.ts";
import { type FakePart, themesTabBars } from "#native/FakePart.ts";
import { iphoneBottom, phoneBottom } from "#native/pageBottom.ts";
import { webViewHistory } from "#native/webViewHistory.ts";

export interface FakePhoneOptions {
	readonly app: NativeApp;
	readonly host: string;
	readonly link?: string | undefined;
	readonly login?: string | undefined;
	readonly parts?: readonly FakePart[] | undefined;
	readonly system?: PhoneSystem | undefined;
}

// A phone that shows the app's page in this document. Only the plugins are fake: provide `layer` to the app's own start.
export const fakePhone = Effect.fn("NativeStory.fakePhone")(function* ({ app, host, link, login, parts = [], system = "Android" }: FakePhoneOptions) {
	const [ios, android] = nativeOrigins(app);
	const pageOrigin = system === "iOS" ? ios : android;
	const hostOrigin = pageHost() ?? app.origin;
	const page = yield* webView({ host, hostOrigin, pageOrigin });
	const size = yield* pageWindow(system);
	function safeAreaBottom() {
		return system === "iOS" ? parts.reduce((bottom, part) => bottom + (part.addsToBottom?.() ?? 0), iphoneBottom()) : 0;
	}
	if (system === "iOS") {
		yield* phoneBottom(safeAreaBottom);
	}
	const key = `${app.id}.session:${hostOrigin}`;
	const phone: Phone = {
		background: undefined,
		bars: undefined,
		inFront: true,
		link: undefined,
		locked: false,
		silent: new Map(),
		spoiled: false,
		storageAnswers: undefined,
		stored: new Map(login === undefined ? [] : [[key, { leavesPhone: false, value: login }]]),
		system,
	};
	const pageHistory = webViewHistory();
	let events = new AppEvents(phone);
	function launch(launchLink: string | undefined) {
		events = new AppEvents(phone);
		phone.inFront = true;
		phone.link = launchLink;
		// An iPhone also reports the link that started the app as an event, to the first listener.
		if (launchLink !== undefined && system === "iOS") {
			events.tell("appUrlOpen", { url: launchLink }, true);
		}
	}
	function reopen(launchLink: string | undefined) {
		for (const part of parts) {
			part.reopens?.();
		}
		window.sessionStorage.clear();
		window.history.pushState(null, "", "/");
		pageHistory.restart();
		launch(launchLink);
	}
	window.localStorage.clear();
	window.sessionStorage.clear();
	if (login !== undefined) {
		window.localStorage.setItem(INSTALLED, "true");
	}
	launch(link);
	return {
		...page,
		...size,
		bars: () => phone.bars,
		barsBackground: () => phone.background,
		closesAndReopens: (launchLink?: string) => Effect.sync(() => reopen(launchLink)),
		inFront: () => phone.inFront,
		layer: Layer.mergeAll(
			Layer.sync(PhonePlugins, () => phonePlugins(phone, events, pageHistory.page, themesTabBars(parts))),
			...parts.map(({ layer }) => layer(system)),
		),
		listening: () => events.listening(),
		locksStorage: (locked: boolean) =>
			Effect.sync(() => {
				phone.locked = locked;
			}),
		loginLeavesPhone: () => phone.stored.get(key)?.leavesPhone === true,
		opensLink: (url: string) =>
			Effect.sync(() => {
				if (system === "iOS") {
					phone.link = url;
				}
				pageHistory.withoutTap(() => events.tell("appUrlOpen", { url }));
			}),
		pageOrigin,
		pressesBack: () =>
			system === "iOS"
				? Effect.die(new Error("An iPhone has no back button"))
				: Effect.sync(() => events.tell("backButton", { canGoBack: pageHistory.backButtonCanGoBack() })),
		reinstalls: () =>
			Effect.sync(() => {
				window.localStorage.clear();
				if (system === "Android") {
					phone.stored.clear();
				}
				reopen(undefined);
			}),
		reloadsPage: () =>
			Effect.sync(() => {
				events = new AppEvents(phone);
			}),
		resumes: () =>
			Effect.sync(() => {
				phone.inFront = true;
				events.tell("resume", {});
			}),
		safeAreaBottom,
		savedLogin: () => phone.stored.get(key)?.value,
		silences: (plugin: "app" | "bars" | "page" | "storage") =>
			Effect.sync(() => {
				const silence = { asked: Deferred.makeUnsafe<void>(), over: Deferred.makeUnsafe<void>() };
				phone.silent.set(plugin, silence);
				return {
					asked: Deferred.await(silence.asked),
					ends: Effect.suspend(() => {
						phone.silent.delete(plugin);
						return Effect.asVoid(Deferred.succeed(silence.over, undefined));
					}),
				};
			}),
		slowsStorage: (answersAfter: Duration.Input | undefined) =>
			Effect.contextWith((context: Context.Context<never>) =>
				Effect.sync(() => {
					phone.storageAnswers = answersAfter === undefined ? undefined : () => Effect.runPromiseWith(context)(Effect.sleep(answersAfter));
				}),
			),
		spoilsLogin: () =>
			Effect.sync(() => {
				phone.spoiled = true;
			}),
		turns: () => parts.reduce((turn, part) => part.turns?.(turn) ?? turn, size.turns()),
	};
});

export type FakePhone = Effect.Success<ReturnType<typeof fakePhone>>;
