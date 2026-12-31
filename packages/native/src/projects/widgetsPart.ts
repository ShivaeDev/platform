import { keychainGroup } from "#projects/keychainGroup.ts";
import type { ProjectPart } from "#projects/Part.ts";

// The widgets read what the app keeps in its Keychain, such as the login, because both name the app's own group.
export function widgetsPart(id: string, folder: string): ProjectPart {
	const entitlements = { "keychain-access-groups": [keychainGroup(id)] };
	return {
		ios: {
			entitlements,
			extensions: [{ code: `../../${folder}`, entitlements, id: `${id}.widgets`, name: "Widgets", point: "com.apple.widgetkit-extension" }],
		},
	};
}
