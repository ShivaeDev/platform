import type { AppExtension } from "#projects/Part.ts";
import { type PlistDict, plist } from "#projects/plist.ts";

export function extensionFiles(
	app: string,
	{ entitlements, name, point, principal }: AppExtension,
	info: PlistDict,
): Readonly<Record<string, string>> {
	return {
		[`App/${name}/${name}.entitlements`]: plist(entitlements),
		[`App/${name}/Info.plist`]: plist({
			"CFBundleDevelopmentRegion": "en",
			"CFBundleDisplayName": app,
			"CFBundleExecutable": "$(EXECUTABLE_NAME)",
			"CFBundleIdentifier": "$(PRODUCT_BUNDLE_IDENTIFIER)",
			"CFBundleInfoDictionaryVersion": "6.0",
			"CFBundleName": "$(PRODUCT_NAME)",
			"CFBundlePackageType": "$(PRODUCT_BUNDLE_PACKAGE_TYPE)",
			"CFBundleShortVersionString": "$(MARKETING_VERSION)",
			"CFBundleVersion": "$(CURRENT_PROJECT_VERSION)",
			"NSExtension": {
				"NSExtensionPointIdentifier": point,
				...(principal === undefined ? {} : { "NSExtensionPrincipalClass": `$(PRODUCT_MODULE_NAME).${principal}` }),
			},
			...info,
		}),
	};
}
