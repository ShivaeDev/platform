import { CapacitorHttp } from "@capacitor/core";
import { AppUpdate, type AppUpdatePlugin } from "@capawesome/capacitor-app-update";
import { Context } from "effect";

export interface StorePlugins {
	readonly http: Pick<typeof CapacitorHttp, "get">;
	readonly updates: Pick<AppUpdatePlugin, "addListener" | "completeFlexibleUpdate" | "getAppUpdateInfo" | "openAppStore" | "startFlexibleUpdate">;
}

export const StorePlugins = Context.Reference<StorePlugins>("@shivaedev/native/StorePlugins", {
	defaultValue: () => ({ http: CapacitorHttp, updates: AppUpdate }),
});
