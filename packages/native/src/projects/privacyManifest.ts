import type { NativeApp } from "#NativeApp.ts";
import { plist } from "#projects/plist.ts";

// Everything an app collects belongs to the account that is signed in and serves the app itself.
export function privacyManifest({ collects }: NativeApp): string {
	return plist({
		"NSPrivacyAccessedAPITypes": [],
		"NSPrivacyCollectedDataTypes": collects.map((data) => ({
			"NSPrivacyCollectedDataType": `NSPrivacyCollectedDataType${data}`,
			"NSPrivacyCollectedDataTypeLinked": true,
			"NSPrivacyCollectedDataTypePurposes": ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
			"NSPrivacyCollectedDataTypeTracking": false,
		})),
		"NSPrivacyTracking": false,
		"NSPrivacyTrackingDomains": [],
	});
}
