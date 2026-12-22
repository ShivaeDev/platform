import { WebPlugin } from "@capacitor/core";
import { AppUpdateResultCode, FlexibleUpdateInstallStatus, type FlexibleUpdateState } from "@capawesome/capacitor-app-update";
import { Effect, Layer } from "effect";
import { StorePlugins } from "@shivaedev/native/client/parts/StorePlugins.ts";
import type { NativeApp } from "@shivaedev/native/NativeApp.ts";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";
import { playAnswers } from "#native/adapters/playAnswers.ts";
import { reached } from "#native/adapters/reached.ts";
import { appStoreAnswers } from "#native/appStoreAnswers.ts";
import { type BrokenPlugin, brokenCall } from "#native/brokenCall.ts";
import type { StoreState } from "#native/StoreState.ts";

export interface FakeStoreOptions {
	readonly app: NativeApp;
	readonly broken?: BrokenPlugin | undefined;
	readonly inApp?: boolean;
	readonly installedFrom?: "elsewhere" | "store";
	readonly newerVersion?: boolean;
}

const APP_STORE_ID = 1_234_567_890;
const DOWNLOAD_SIZE = 1000;

class StoreEvents extends WebPlugin {
	tell(state: FlexibleUpdateState) {
		this.notifyListeners("onFlexibleUpdateStateChange", state);
	}
}

// Google Play or the App Store as @capawesome/capacitor-app-update shows it. Give it to installedPhone as one of its parts.
export function fakeStore({ app, broken, inApp = true, installedFrom = "store", newerVersion = false }: FakeStoreOptions) {
	const events = new StoreEvents();
	const store: StoreState = {
		asked: false,
		dialog: undefined,
		full: false,
		holdsNext: false,
		id: app.id,
		inApp,
		install: FlexibleUpdateInstallStatus.UNKNOWN,
		installedFrom,
		late: undefined,
		listening: false,
		newer: newerVersion,
		offline: false,
		page: undefined,
		running: "old",
	};
	function reports(installStatus: FlexibleUpdateInstallStatus, bytesDownloaded?: number) {
		store.install = installStatus;
		if (store.listening) {
			events.tell({ bytesDownloaded, installStatus, totalBytesToDownload: bytesDownloaded === undefined ? undefined : DOWNLOAD_SIZE });
		}
		store.listening &&= installStatus !== FlexibleUpdateInstallStatus.FAILED;
	}
	function answersDialog(code: AppUpdateResultCode) {
		const { dialog } = store;
		if (dialog === undefined) {
			return Effect.die(new Error("Play asks the person nothing now"));
		}
		return Effect.sync(() => {
			store.asked = false;
			store.dialog = undefined;
			store.listening = code === AppUpdateResultCode.OK;
			dialog(code);
			if (store.listening) {
				reports(FlexibleUpdateInstallStatus.PENDING);
			}
		});
	}
	function lookup(url: string, responseType: string | undefined) {
		const results = url === `https://itunes.apple.com/lookup?bundleId=${app.id}` ? [{ bundleId: app.id, trackId: APP_STORE_ID }] : [];
		const answer = { resultCount: results.length, results };
		// Apple labels its answer as JavaScript, which Capacitor reads as text unless the call asks for JSON.
		return { data: responseType === "json" ? answer : JSON.stringify(answer), headers: {}, status: 200, url };
	}
	function updatesOn(system: PhoneSystem): StorePlugins["updates"] {
		if (broken !== undefined) {
			const call = brokenCall("AppUpdate", broken);
			return { addListener: call, completeFlexibleUpdate: call, getAppUpdateInfo: call, openAppStore: call, startFlexibleUpdate: call };
		}
		const answers = system === "iOS" ? appStoreAnswers(store) : playAnswers(store);
		return { ...answers, addListener: (event, listener) => events.addListener(event, listener) };
	}
	return {
		answersLate: () =>
			Effect.suspend(() => (store.late === undefined ? Effect.die(new Error("The store holds no answer")) : Effect.sync(store.late))),
		downloads: (share: number) => Effect.sync(() => reports(FlexibleUpdateInstallStatus.DOWNLOADING, share * DOWNLOAD_SIZE)),
		failsDownload: () => Effect.sync(() => reports(FlexibleUpdateInstallStatus.FAILED)),
		fillsStorage: () =>
			Effect.sync(() => {
				store.full = true;
			}),
		finishesDownload: () => Effect.sync(() => reports(FlexibleUpdateInstallStatus.DOWNLOADED)),
		goesOffline: (offline: boolean) =>
			Effect.sync(() => {
				store.offline = offline;
			}),
		holdsNextAnswer: () =>
			Effect.sync(() => {
				store.holdsNext = true;
			}),
		layer: (system: PhoneSystem) =>
			Layer.succeed(StorePlugins, {
				http: { get: ({ responseType, url }) => reached(store, () => lookup(url, responseType)) },
				updates: updatesOn(system),
			}),
		page: () => store.page,
		personAccepts: () => Effect.suspend(() => answersDialog(AppUpdateResultCode.OK)),
		personDeclines: () => Effect.suspend(() => answersDialog(AppUpdateResultCode.CANCELED)),
		publishes: () =>
			Effect.sync(() => {
				store.newer = true;
			}),
		reopens: () => Object.assign(store, { asked: false, dialog: undefined, listening: false }),
		runningVersion: () => store.running,
	};
}
