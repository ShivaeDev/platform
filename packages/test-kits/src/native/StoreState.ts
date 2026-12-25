import type { AppUpdateResultCode, FlexibleUpdateInstallStatus } from "@capawesome/capacitor-app-update";
import type { StorePlugins } from "@shivaedev/native/client/parts/StorePlugins.ts";

// What a fake store knows. The plugin hears of a download only from the app run that started it, which is when it listens.
export interface StoreState {
	asked: boolean;
	readonly country: string;
	dialog: ((code: AppUpdateResultCode) => void) | undefined;
	full: boolean;
	holdsNext: boolean;
	readonly id: string;
	readonly inApp: boolean;
	install: FlexibleUpdateInstallStatus;
	readonly installedFrom: "elsewhere" | "store";
	late: (() => void) | undefined;
	listening: boolean;
	newer: boolean;
	offline: boolean;
	page: string | undefined;
	running: "new" | "old";
}

export type StoreAnswers = Omit<StorePlugins["updates"], "addListener">;
