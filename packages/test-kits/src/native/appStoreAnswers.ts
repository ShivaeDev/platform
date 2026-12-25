import { reached } from "#native/adapters/reached.ts";
import { availability, versions } from "#native/availability.ts";
import type { StoreAnswers, StoreState } from "#native/StoreState.ts";

function onlyOnAndroid() {
	return Promise.reject(new Error("Not available on iOS"));
}

// The iOS half of @capawesome/capacitor-app-update, which compares versions with Apple's lookup and does not know who installed the app.
export function appStoreAnswers(store: StoreState): StoreAnswers {
	return {
		completeFlexibleUpdate: onlyOnAndroid,
		getAppUpdateInfo: ({ country = "US" } = {}) => {
			if (country !== store.country) {
				return Promise.reject(new Error("Required app information could not be fetched"));
			}
			return reached(store, () => ({ ...versions, updateAvailability: availability(store) }));
		},
		openAppStore: ({ appId } = {}) => {
			if (appId === undefined) {
				return Promise.reject(new Error("appId must be provided."));
			}
			store.page = `https://apps.apple.com/app/id${appId}`;
			return Promise.resolve();
		},
		startFlexibleUpdate: onlyOnAndroid,
	};
}
