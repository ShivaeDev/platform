import type { NativeApp } from "#NativeApp.ts";
import { partsOf } from "#projects/partsOf.ts";
import { plist } from "#projects/plist.ts";

// Everything an app collects belongs to the account that is signed in and serves the app itself.
export function privacyManifest(app: NativeApp): string {
	const reasons = partsOf(app).flatMap(({ ios }) => Object.entries(ios?.accessReasons ?? {}));
	return plist({
		"NSPrivacyAccessedAPITypes": reasons.map(([type, reason]) => ({
			"NSPrivacyAccessedAPIType": type,
			"NSPrivacyAccessedAPITypeReasons": [reason],
		})),
		"NSPrivacyCollectedDataTypes": app.collects.map((data) => ({
			"NSPrivacyCollectedDataType": `NSPrivacyCollectedDataType${data}`,
			"NSPrivacyCollectedDataTypeLinked": true,
			"NSPrivacyCollectedDataTypePurposes": ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
			"NSPrivacyCollectedDataTypeTracking": false,
		})),
		"NSPrivacyTracking": false,
		"NSPrivacyTrackingDomains": [],
	});
}
