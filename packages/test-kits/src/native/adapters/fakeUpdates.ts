import { Effect, Layer } from "effect";
import { UpdatePlugins } from "@shivaedev/native/client/parts/UpdatePlugins.ts";
import type { DeclaredApp } from "@shivaedev/native/DeclaredApp.ts";
import { archivePath, FEED_PATH } from "@shivaedev/native/feed/PageRelease.ts";
import { versionText } from "@shivaedev/native/feed/PageVersion.ts";
import type { NativeApp, PartName } from "@shivaedev/native/NativeApp.ts";
import { phoneAnswers } from "#native/adapters/phoneAnswers.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import { updaterPlugin } from "#native/adapters/updaterPlugin.ts";
import { type BrokenPlugin, brokenCall } from "#native/brokenCall.ts";
import { BUILTIN, bundleOf } from "#native/bundleOf.ts";
import { altered, releaseKey } from "#native/signedRelease.ts";
import type { UpdaterState } from "#native/UpdaterState.ts";

export interface FakeUpdatesOptions<TPart extends PartName> {
	readonly app: DeclaredApp<TPart>;
	readonly broken?: BrokenPlugin | undefined;
	readonly build?: number;
}

export type Forgery = "altered" | "for another app" | "for another channel" | "for another host" | "signed with another key";

interface Publication {
	readonly forged?: Forgery;
	readonly minimumBuild?: { readonly android: number; readonly ios: number };
}

const FIRST_BUILD = 1_800_000_000;
const AN_HOUR = 3600;

// The updater's plugin of an installed app and the pages of its host. Give it to fakePhone as one of its parts and start its `app`, which
// is the given one with a key that this fake signs with. The document cannot load another page, so a story that sees a restart ends the
// app and opens it again. `build` is the number of the installed store build.
export const fakeUpdates = Effect.fn("NativeStory.fakeUpdates")(function* <TPart extends PartName>({
	app,
	broken,
	build = 1,
}: FakeUpdatesOptions<TPart>) {
	const key = yield* releaseKey;
	const strangersKey = yield* releaseKey;
	const phone = yield* phoneAnswers;
	const { parts }: NativeApp = app;
	const declared = parts?.updates?.minimumBuild ?? { android: 1, ios: 1 };
	const keyed = { parts: { ...parts, updates: { minimumBuild: declared, publicKey: key.publicKey } } };
	const signedApp: DeclaredApp<TPart> = Object.assign(structuredClone(app), keyed);
	let made = 0;
	function nextPage(name: string) {
		made += 1;
		const page = made.toString(16).padStart(64, "0");
		const builtAt = FIRST_BUILD + made * AN_HOUR;
		return { archive: page, builtAt, name, page, version: versionText({ builtAt, page }) };
	}
	const state: UpdaterState = {
		current: BUILTIN,
		damaged: false,
		downloads: 0,
		failed: undefined,
		fallback: BUILTIN,
		held: new Map(),
		installed: nextPage("the installed page"),
		installedBuild: build,
		offline: false,
		published: new Map(),
		restarts: [],
		storeOpened: false,
	};
	let feed: { readonly refusable: boolean; readonly release: string | null } = { refusable: false, release: null };
	const refuse = broken === undefined ? undefined : brokenCall("CapacitorUpdater", broken);
	const updater = updaterPlugin(
		state,
		(call) => (refuse === undefined ? phone.answers(call) : refuse()),
		() => phone.decides(false),
	);
	function answerFeed(url: string) {
		return phone.answers(() => {
			if (state.offline || url !== new URL(FEED_PATH, app.origin).href) {
				throw new TypeError("Failed to fetch");
			}
			phone.decides(!feed.refusable);
			return Response.json({ release: feed.release });
		});
	}

	return {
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
		installsStoreBuild: (number: number, name: string) =>
			Effect.sync(() => {
				if (number !== state.installedBuild) {
					state.held.clear();
					state.current = BUILTIN;
					state.fallback = BUILTIN;
				}
				state.installedBuild = number;
				state.installed = nextPage(name);
			}),
		layer: (_system: PhoneSystem) =>
			Layer.succeed(UpdatePlugins, {
				app: { getInfo: () => phone.answers(() => ({ build: String(state.installedBuild), id: app.id, name: app.name, version: "1.0.0" })) },
				fetch: answerFeed,
				updater,
			}),
		pending: phone.pending,
		phoneWaitsForPage: () =>
			Effect.sync(() => {
				const bundle = bundleOf(state, state.current);
				if (bundle.status === "success") {
					return false;
				}
				state.failed = bundle;
				state.held.delete(state.current);
				state.current = state.fallback;
				return true;
			}),
		publishes: Effect.fnUntraced(function* (name: string, { forged, minimumBuild = declared }: Publication = {}) {
			const { archive, builtAt, page, version } = nextPage(name);
			const signer = forged === "signed with another key" ? strangersKey : key;
			const release = yield* signer.sign({
				archive,
				aud: forged === "for another app" ? `${app.id}.other` : app.id,
				channel: forged === "for another channel" ? "beta" : "stable",
				iat: builtAt,
				iss: forged === "for another host" ? "https://other.example" : app.origin,
				minimumBuild,
				page,
			});
			state.published.set(new URL(archivePath(archive), app.origin).href, { archive, name, version });
			const before = feed;
			feed = { refusable: forged !== undefined, release: forged === "altered" ? altered(release) : release };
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
