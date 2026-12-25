import { AppUpdateAvailability, type AppUpdateInfo, FlexibleUpdateInstallStatus, type FlexibleUpdateState } from "@capawesome/capacitor-app-update";

export type StoreOffer = "downloading" | { readonly by: "download" | "install" | "store"; readonly version: string } | undefined;

// Play installs only the one build that it has downloaded, so that offer needs no version of its own.
export const DOWNLOADED = { by: "install", version: "downloaded" } as const;

// A download outlives the page and the app that started it, so what the store already holds comes before what it offers.
export function offerOf(info: AppUpdateInfo): StoreOffer {
	if (info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
		return DOWNLOADED;
	}
	if (info.installStatus === FlexibleUpdateInstallStatus.PENDING || info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADING) {
		return "downloading";
	}
	return info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE
		? { by: info.flexibleUpdateAllowed === true ? "download" : "store", version: info.availableVersionCode ?? info.availableVersionName ?? "" }
		: undefined;
}

export type DownloadNews = "downloading" | "failed" | "ready";

export function newsOf({ installStatus }: FlexibleUpdateState): DownloadNews | undefined {
	switch (installStatus) {
		case FlexibleUpdateInstallStatus.PENDING:
		case FlexibleUpdateInstallStatus.DOWNLOADING:
			return "downloading";
		case FlexibleUpdateInstallStatus.DOWNLOADED:
			return "ready";
		case FlexibleUpdateInstallStatus.FAILED:
		case FlexibleUpdateInstallStatus.CANCELED:
			return "failed";
		default:
			return undefined;
	}
}
