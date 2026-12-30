import { versionText } from "#feed/PageVersion.ts";
import { pluginPublicKey } from "#feed/pluginPublicKey.ts";
import { UPDATER_SETTINGS } from "#feed/updaterSettings.ts";
import type { NativeApp, PartName } from "#NativeApp.ts";
import packageInfo from "#package.json" with { type: "json" };
import type { ProjectPart } from "#projects/Part.ts";
import { pushPart } from "#projects/push/part.ts";
import { tabBarPlacement } from "#projects/tabBarPlacement.ts";

// Declared is how the declaration names the part, for the message that asks for it, and adds what depends on how it sets the part up.
interface OptionalPart extends ProjectPart {
	readonly adds?: (app: NativeApp, host: string) => ProjectPart;
	readonly declared: string;
	readonly plugins: readonly string[];
}

const { companions } = packageInfo;

// What each key of parts adds. A plugin's manifest brings its own permissions, so only those of a library behind it stand here, and
// package.json names the plugin for Quality too.
const OPTIONAL: Readonly<Record<PartName, OptionalPart>> = {
	haptics: { declared: "haptics: true", plugins: companions["./client/parts/haptics.ts"] },
	push: {
		adds: (app, host) => (app.parts?.push === undefined ? {} : pushPart(app, app.parts.push, host)),
		declared: "push with its channel",
		plugins: companions["./client/parts/push.ts"],
	},
	storeUpdates: { declared: "storeUpdates: true", plugins: companions["./client/parts/storeUpdates.ts"] },
	tabBar: {
		declared: "tabBar with its dark and light colors",
		ios: { pageController: tabBarPlacement },
		plugins: companions["./client/parts/tabBar.ts"],
	},
	updates: {
		android: {
			broughtPermissions: [
				"android.permission.ACCESS_NETWORK_STATE",
				"android.permission.FOREGROUND_SERVICE",
				"android.permission.RECEIVE_BOOT_COMPLETED",
				"android.permission.WAKE_LOCK",
			],
		},
		capacitor: (page, { parts }) => ({
			"CapacitorUpdater": {
				...UPDATER_SETTINGS,
				publicKey: pluginPublicKey(parts?.updates?.publicKey ?? ""),
				version: versionText(page),
			},
		}),
		declared: "updates with its publicKey and minimumBuild",
		ios: {
			accessReasons: {
				"NSPrivacyAccessedAPICategoryDiskSpace": "E174.1",
				"NSPrivacyAccessedAPICategoryFileTimestamp": "C617.1",
				"NSPrivacyAccessedAPICategoryUserDefaults": "CA92.1",
			},
		},
		plugins: companions["./client/parts/updates.ts"],
	},
};

const NAMES: readonly PartName[] = ["haptics", "push", "storeUpdates", "tabBar", "updates"];

export function chosenParts(app: NativeApp, host: string): readonly ProjectPart[] {
	return NAMES.filter((name) => app.parts?.[name] !== undefined).map((name) => ({ ...OPTIONAL[name], ...OPTIONAL[name].adds?.(app, host) }));
}

export function omittedParts({ parts = {} }: NativeApp): readonly Pick<OptionalPart, "declared" | "plugins">[] {
	return NAMES.filter((name) => parts[name] === undefined).map((name) => OPTIONAL[name]);
}
