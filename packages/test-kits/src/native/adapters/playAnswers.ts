import {
	AppUpdateAvailability,
	type AppUpdateInfo,
	type AppUpdateResult,
	AppUpdateResultCode,
	FlexibleUpdateInstallStatus,
} from "@capawesome/capacitor-app-update";
import { reached } from "#native/adapters/reached.ts";
import { availability, versions } from "#native/availability.ts";
import type { StoreAnswers, StoreState } from "#native/StoreState.ts";

function refusal(store: StoreState) {
	if (!store.asked) {
		return AppUpdateResultCode.INFO_MISSING;
	}
	if (availability(store) !== AppUpdateAvailability.UPDATE_AVAILABLE) {
		return AppUpdateResultCode.NOT_AVAILABLE;
	}
	return store.inApp ? undefined : AppUpdateResultCode.NOT_ALLOWED;
}

// The Android half of @capawesome/capacitor-app-update, which asks Google Play.
export function playAnswers(store: StoreState): StoreAnswers {
	return {
		completeFlexibleUpdate: () => {
			if (store.install !== FlexibleUpdateInstallStatus.DOWNLOADED || store.full) {
				return Promise.reject(new Error("Install Error(-6): The install is not allowed, for example because the phone's storage is full"));
			}
			store.install = FlexibleUpdateInstallStatus.UNKNOWN;
			store.newer = false;
			store.running = "new";
			return Promise.resolve();
		},
		getAppUpdateInfo: () =>
			store.installedFrom === "elsewhere"
				? Promise.reject(new Error("Install Error(-10): The app is not owned by any user on this device"))
				: reached(store, (): AppUpdateInfo => {
						store.asked = true;
						return { ...versions, flexibleUpdateAllowed: store.inApp, installStatus: store.install, updateAvailability: availability(store) };
					}),
		openAppStore: () => {
			store.page = `market://details?id=${store.id}`;
			return Promise.resolve();
		},
		startFlexibleUpdate: () => {
			const refused = refusal(store);
			if (refused !== undefined) {
				return Promise.resolve({ code: refused });
			}
			return new Promise<AppUpdateResult>((resolve) => {
				store.dialog = (code) => resolve({ code });
			});
		},
	};
}
