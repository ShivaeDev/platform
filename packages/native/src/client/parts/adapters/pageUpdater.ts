import type { BundleInfo } from "@capgo/capacitor-updater";
import { Effect, Schema } from "effect";
import { PageUpdateFailed } from "#client/PageUpdateFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { UpdatePlugins } from "#client/parts/UpdatePlugins.ts";
import { archivePath, FEED_PATH, Feed, type PageRelease } from "#feed/PageRelease.ts";
import { pageVersion, versionText } from "#feed/PageVersion.ts";

const ANSWER_LIMIT = "10 seconds";
const DOWNLOAD_LIMIT = "10 minutes";

const decodeFeed = Schema.decodeUnknownEffect(Feed);

function call<A>(message: string, run: () => Promise<A>) {
	return Effect.tryPromise({ catch: (cause) => new PageUpdateFailed({ cause, message }), try: run });
}

function answer<A>(message: string, run: () => Promise<A>, duration: "10 minutes" | "10 seconds" = ANSWER_LIMIT) {
	return call(message, run).pipe(Effect.timeoutOrElse({ duration, orElse: () => Effect.fail(new PageUpdateFailed({ message })) }));
}

// The phone's side of an update: which pages it holds, and what it can do with them.
export const pageUpdater = Effect.fnUntraced(function* (origin: string) {
	const { platform } = yield* PhonePlugins;
	const { app, fetch, updater } = yield* UpdatePlugins;
	const system = platform.getPlatform() === "ios" ? "ios" : "android";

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
				(body) => Effect.mapError(decodeFeed(body), (cause) => new PageUpdateFailed({ cause, message })),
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
						checksum: release.archive,
						url: new URL(archivePath(release.archive), origin).href,
						version: versionText({ builtAt: release.iat, page: release.page }),
					}),
				DOWNLOAD_LIMIT,
			),
		embedded,
		// The phone tells of a page that it rolled back once, and Android's plugin answers with nothing where there is none.
		failed: Effect.map(
			answer("The phone did not say whether an update failed", () => updater.getFailedUpdate()),
			(failed) => failed?.bundle?.version,
		),
		held: Effect.map(
			answer("The phone did not say which updates it holds", () => updater.list()),
			({ bundles }) => bundles,
		),
		openStore: call("The store's page did not open", () => updater.openAppStore()),
		running: Effect.gen(function* () {
			const { bundle } = yield* answer("The phone did not say which page runs", () => updater.current());
			const version = bundle.id === "builtin" ? yield* embedded : pageVersion(bundle.version);
			return { ...version, confirmed: bundle.status === "success" };
		}),
		startEmbedded: call("The phone did not go back to the page the app was installed with", () => updater.reset()),
		startLastPage: call("The phone did not go back to the page before this one", () => updater.reset({ toLastSuccessful: true })),
		startPage: ({ id }: BundleInfo) => call("The phone did not start the update", () => updater.set({ id })),
	};
});

export type PageUpdater = Effect.Success<ReturnType<typeof pageUpdater>>;
