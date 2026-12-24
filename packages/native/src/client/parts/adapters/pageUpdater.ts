import type { BundleInfo } from "@capgo/capacitor-updater";
import { Effect, Schema } from "effect";
import { answer, call } from "#client/adapters/phoneCalls.ts";
import { NativeFailed } from "#client/NativeFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { UpdatePlugins } from "#client/parts/UpdatePlugins.ts";
import { archivePath, FEED_PATH, Feed, type PageRelease } from "#feed/PageRelease.ts";
import { PAGE_META, pageVersion, versionText } from "#feed/PageVersion.ts";

const DOWNLOAD_LIMIT = "10 minutes";

const decodeFeed = Schema.decodeUnknownEffect(Feed);

export const pageUpdater = Effect.fnUntraced(function* (origin: string) {
	const { platform } = yield* PhonePlugins;
	const { app, fetch, leaveFor, updater } = yield* UpdatePlugins;
	const system = platform.getPlatform() === "ios" ? "ios" : "android";

	const store = { by: "store", take: call("The store's page did not open", () => updater.openAppStore()) } as const;
	const testFlight = { by: "testFlight", take: Effect.sync(() => leaveFor("itms-beta://")) } as const;
	const embedded = Effect.map(
		answer("The phone did not say which page the app was installed with", () => updater.getBuiltinVersion()),
		({ version }) => pageVersion(version),
	);
	return {
		askHost: Effect.gen(function* () {
			const response = yield* answer("The host did not answer whether it has an update", () =>
				fetch(new URL(FEED_PATH, origin).href, { cache: "no-store", credentials: "omit" }),
			);
			const message = `The host answered ${response.status} and no update feed`;
			const { release } = yield* Effect.flatMap(
				answer(message, () => response.json()),
				(body) => Effect.mapError(decodeFeed(body), (cause) => new NativeFailed({ cause, message })),
			);
			return release;
		}),
		build: Effect.map(
			answer("The phone did not say which build of the app it runs", () => app.getInfo()),
			({ build }) => ({ number: Number(build), system }) as const,
		),
		confirm: answer("The phone did not take the sign that this page works", () => updater.notifyAppReady()),
		discard: ({ id }: BundleInfo) => answer("The phone did not delete an update that it no longer needs", () => updater.delete({ id })),
		download: (release: PageRelease) =>
			answer(
				"The update did not arrive whole",
				() =>
					updater.download({
						checksum: release.checksum,
						sessionKey: release.sessionKey,
						url: new URL(archivePath(release.archive), origin).href,
						version: versionText({ builtAt: release.iat, page: release.page }),
					}),
				DOWNLOAD_LIMIT,
			),
		embedded,
		// The phone tells of a page that it rolled back once, and Android's plugin answers with nothing where there is none.
		failed: Effect.map(
			answer("The phone did not say whether an update failed", () => updater.getFailedUpdate()),
			(failed) => failed?.bundle ?? undefined,
		),
		held: Effect.map(
			answer("The phone did not say which updates it holds", () => updater.list()),
			({ bundles }) => bundles,
		),
		// Where the person gets a newer build. Apple's lookup finds an app only once it is public in that country, and until then each build
		// came from TestFlight. Without an answer it is the store.
		outlet: Effect.gen(function* () {
			if (system === "android") {
				return store;
			}
			const country = new Intl.Locale(navigator.language).region ?? "US";
			const { availableVersionName } = yield* answer("The App Store did not say whether it has the app", () => updater.getAppUpdateInfo({ country }));
			return availableVersionName === undefined ? testFlight : store;
		}).pipe(Effect.orElseSucceed(() => store)),
		// The page tells its own version. The label the plugin keeps is whatever the caller of its download chose.
		running: Effect.gen(function* () {
			const { bundle } = yield* answer("The phone did not say which page runs", () => updater.current());
			const stamp = document.head.querySelector(`meta[name="${PAGE_META}"]`)?.getAttribute("content") ?? "";
			return {
				...pageVersion(stamp),
				archive: bundle.checksum,
				confirmed: bundle.status === "success",
				id: bundle.id,
				installed: bundle.id === "builtin",
			};
		}),
		startEmbedded: call("The phone did not go back to the page the app was installed with", () => updater.reset()),
		startLastPage: call("The phone did not go back to the page before this one", () => updater.reset({ toLastSuccessful: true })),
		startPage: ({ id }: BundleInfo) => call("The phone did not start the update", () => updater.set({ id })),
	};
});

export type PageUpdater = Effect.Success<ReturnType<typeof pageUpdater>>;
