import { Clock, Effect, Layer } from "effect";
import { UpdatePlugins } from "@shivaedev/native/client/parts/UpdatePlugins.ts";
import type { DeclaredApp } from "@shivaedev/native/DeclaredApp.ts";
import { CAPACITOR, NO_BUILD } from "@shivaedev/native/feed/capacitorShell.ts";
import { archivePath, FEED_PATH } from "@shivaedev/native/feed/PageRelease.ts";
import { versionText } from "@shivaedev/native/feed/PageVersion.ts";
import type { NativeApp, PartName } from "@shivaedev/native/NativeApp.ts";
import { phoneAnswers } from "#native/adapters/phoneAnswers.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import { updaterPlugin } from "#native/adapters/updaterPlugin.ts";
import { type BrokenPlugin, brokenCall } from "#native/brokenCall.ts";
import { BUILTIN, bundleOf } from "#native/bundleOf.ts";
import type { Forgery } from "#native/Forgery.ts";
import { phoneEvents } from "#native/phoneEvents.ts";
import { nativeSeal, releaseKey } from "#native/signedRelease.ts";
import { stampRunningPage } from "#native/stampRunningPage.ts";
import type { UpdaterState } from "#native/UpdaterState.ts";
import type { WebViewHistory } from "#native/webViewHistory.ts";

export interface FakeUpdatesOptions<TPart extends PartName> {
	readonly app: DeclaredApp<TPart>;
	readonly broken?: BrokenPlugin | undefined;
	readonly build?: number;
	readonly public?: boolean;
}

interface Publication {
	readonly capacitor?: number;
	readonly forged?: Forgery;
	readonly minimumBuild?: { readonly android: number; readonly ios: number };
}

const A_MINUTE = 60;
const ERRORS_PATH = "/_platform/errors";

// The updater's plugin of an installed app and the pages of its host. Give it to installedPhone as its `updates` and start its `app`, which
// is the given one with a key that this fake signs with. The document cannot load another page, so installedPhone starts the app again when
// the phone has switched to one; each start writes the version of the page that runs into the document. `build` is the number of the
// installed store build, `public` says whether the App Store shows the app, and the pages are built a minute apart from the story's clock on.
export const fakeUpdates = Effect.fn("NativeStory.fakeUpdates")(function* <TPart extends PartName>({
	app,
	broken,
	build = 1,
	public: isPublic = true,
}: FakeUpdatesOptions<TPart>) {
	const key = yield* releaseKey;
	const strangersKey = yield* releaseKey;
	const phone = yield* phoneAnswers;
	const firstBuild = Math.floor((yield* Clock.currentTimeMillis) / 1000);
	const { parts }: NativeApp = app;
	const declared = parts?.updates?.minimumBuild ?? { android: 1, ios: 1 };
	const keyed = { parts: { ...parts, updates: { minimumBuild: declared, publicKey: key.publicKey } } };
	const signedApp: DeclaredApp<TPart> = Object.assign(structuredClone(app), keyed);
	let made = 0;
	function nextPage(name: string) {
		made += 1;
		const page = made.toString(16).padStart(64, "0");
		const builtAt = firstBuild + made * A_MINUTE;
		return { archive: page, builtAt, name, page, version: versionText({ builtAt, page }), ...nativeSeal(page) };
	}
	const state: UpdaterState = {
		current: BUILTIN,
		damaged: false,
		downloads: 0,
		failed: undefined,
		fallback: BUILTIN,
		held: new Map(),
		history: undefined,
		installed: nextPage("the installed page"),
		installedBuild: build,
		leftFor: undefined,
		offline: false,
		public: isPublic,
		published: new Map(),
		refusesRestarts: false,
		restarts: [],
		storeOpened: false,
	};
	let feed: string | null = null;
	const refuse = broken === undefined ? undefined : brokenCall("CapacitorUpdater", broken);
	const updater = updaterPlugin(state, (call) => (refuse === undefined ? phone.answers(call) : refuse()));
	function answerFeed(url: string) {
		return phone.answers(() => {
			if (state.offline || url !== new URL(FEED_PATH, app.origin).href) {
				throw new TypeError("Failed to fetch");
			}
			phone.decides(true);
			return Response.json({ release: feed });
		});
	}

	return {
		...phoneEvents(state, nextPage),
		app: signedApp,
		damagesDownloads: (damages: boolean) =>
			Effect.sync(() => {
				state.damaged = damages;
			}),
		goesOffline: (offline: boolean) =>
			Effect.sync(() => {
				state.offline = offline;
			}),
		holds: () => [...state.held.values()].map(({ name, status }) => `${name}, ${status}`),
		// A release that the app refuses leads to no call of the phone, only to a report.
		hostRequested: (path: string) => {
			if (path === ERRORS_PATH) {
				phone.decides(false);
			}
		},
		layer: (_system: PhoneSystem, history: WebViewHistory) =>
			Layer.effect(
				UpdatePlugins,
				Effect.sync(() => {
					state.history = history;
					stampRunningPage(state);
					return {
						app: { getInfo: () => phone.answers(() => ({ build: String(state.installedBuild), id: app.id, name: app.name, version: "1.0.0" })) },
						fetch: answerFeed,
						leaveFor: (url: string) => {
							state.leftFor = url;
						},
						updater,
					};
				}),
			),
		leftFor: () => state.leftFor,
		pending: phone.pending,
		publishes: Effect.fnUntraced(function* (name: string, { capacitor = CAPACITOR, forged, minimumBuild = declared }: Publication = {}) {
			const { archive, builtAt, checksum, page, sessionKey } = nextPage(name);
			const signer = forged === "signed with another key" ? strangersKey : key;
			const before = feed;
			feed = yield* signer.sign({
				archive,
				aud: forged === "for another app" ? `${app.id}.other` : app.id,
				channel: forged === "for another channel" ? "beta" : "stable",
				checksum,
				iat: builtAt,
				iss: forged === "for another host" ? "https://other.example" : app.origin,
				minimumBuild: capacitor === 8 ? minimumBuild : NO_BUILD,
				page,
				sessionKey,
				...(capacitor === 8 ? {} : { shell: { capacitor, minimumBuild } }),
			});
			state.published.set(new URL(archivePath(archive), app.origin).href, { archive, checksum, name, sessionKey });
			return {
				withdrawn: Effect.sync(() => {
					feed = before;
				}),
			};
		}),
		restarts: (): readonly string[] => [...state.restarts],
		running: () => bundleOf(state, state.current).name,
		storeOpened: () => state.storeOpened,
	};
});
