import { AppUpdateAvailability, FlexibleUpdateInstallStatus } from "@capawesome/capacitor-app-update";
import type { StoreState } from "#native/StoreState.ts";

export const versions = { currentVersionCode: "1", currentVersionName: "1.0.0" };

export function availability({ install, newer }: StoreState) {
	const { DOWNLOADED, DOWNLOADING, PENDING } = FlexibleUpdateInstallStatus;
	if ([DOWNLOADED, DOWNLOADING, PENDING].includes(install)) {
		return AppUpdateAvailability.UPDATE_IN_PROGRESS;
	}
	return newer ? AppUpdateAvailability.UPDATE_AVAILABLE : AppUpdateAvailability.UPDATE_NOT_AVAILABLE;
}
