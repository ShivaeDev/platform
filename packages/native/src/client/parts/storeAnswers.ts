import { AppUpdateAvailability, type AppUpdateInfo, FlexibleUpdateInstallStatus, type FlexibleUpdateState } from "@capawesome/capacitor-app-update";
import type { StoreUpdate } from "#client/storeUpdate.ts";

// A download outlives the page and the app that started it, so what the store already holds comes before what it offers.
export function offerOf({ flexibleUpdateAllowed, installStatus, updateAvailability }: AppUpdateInfo): StoreUpdate {
	if (installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
		return { status: "ready" };
	}
	if (installStatus === FlexibleUpdateInstallStatus.PENDING || installStatus === FlexibleUpdateInstallStatus.DOWNLOADING) {
		return { status: "downloading" };
	}
	return updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE
		? { inApp: flexibleUpdateAllowed === true, status: "available" }
		: { status: "none" };
}

export type DownloadNews = "failed" | "ready" | { readonly progress?: number };

export function newsOf({ bytesDownloaded = 0, installStatus, totalBytesToDownload = 0 }: FlexibleUpdateState): DownloadNews | undefined {
	switch (installStatus) {
		case FlexibleUpdateInstallStatus.PENDING:
		case FlexibleUpdateInstallStatus.DOWNLOADING:
			return totalBytesToDownload > 0 ? { progress: bytesDownloaded / totalBytesToDownload } : {};
		case FlexibleUpdateInstallStatus.DOWNLOADED:
			return "ready";
		case FlexibleUpdateInstallStatus.FAILED:
		case FlexibleUpdateInstallStatus.CANCELED:
			return "failed";
		default:
			return undefined;
	}
}
