import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { NATIVE_PUSH } from "#nativePush.ts";
import type { Push } from "#Push.ts";
import type { ProjectPart } from "#projects/Part.ts";
import { plist } from "#projects/plist.ts";
import { EXTENSION, extensionId } from "#projects/push/extensionId.ts";
import { googleServices } from "#projects/push/googleServices.ts";
import { javaAnswer } from "#projects/push/java/answer.ts";
import { PLUGIN_SERVICE, PUSH_COMPONENTS, PUSH_GRADLE, PUSH_ICON } from "#projects/push/java/gradle.ts";
import { javaKey } from "#projects/push/java/key.ts";
import { javaMessage } from "#projects/push/java/message.ts";
import { javaNotices } from "#projects/push/java/notices.ts";
import { javaPlugin } from "#projects/push/java/plugin.ts";
import { javaSeal } from "#projects/push/java/seal.ts";
import { javaService } from "#projects/push/java/service.ts";
import { swiftAnswer } from "#projects/push/swift/answer.ts";
import { swiftCenter } from "#projects/push/swift/center.ts";
import { swiftKey } from "#projects/push/swift/key.ts";
import { swiftPlugin } from "#projects/push/swift/plugin.ts";
import { SWIFT_SEAL } from "#projects/push/swift/seal.ts";
import { SWIFT_SERVICE } from "#projects/push/swift/service.ts";
import { xcodeEdits } from "#projects/push/xcode/edits.ts";

const SERVICE_POINT = "com.apple.usernotifications.service";

const DELEGATE = "        // Override point for customization after application launch.\n";

function extensionFiles(app: NativeApp): Readonly<Record<string, string>> {
	return {
		"Info.plist": plist({
			"CFBundleDevelopmentRegion": "en",
			"CFBundleDisplayName": app.name,
			"CFBundleExecutable": "$(EXECUTABLE_NAME)",
			"CFBundleIdentifier": "$(PRODUCT_BUNDLE_IDENTIFIER)",
			"CFBundleInfoDictionaryVersion": "6.0",
			"CFBundleName": "$(PRODUCT_NAME)",
			"CFBundlePackageType": "$(PRODUCT_BUNDLE_PACKAGE_TYPE)",
			"CFBundleShortVersionString": "$(MARKETING_VERSION)",
			"CFBundleVersion": "$(CURRENT_PROJECT_VERSION)",
			"NSExtension": {
				"NSExtensionPointIdentifier": SERVICE_POINT,
				"NSExtensionPrincipalClass": "$(PRODUCT_MODULE_NAME).NotificationService",
			},
		}),
		"NotificationService.swift": SWIFT_SERVICE,
		"Push.entitlements": plist(extensionEntitlements(app.id)),
		"PushKey.swift": swiftKey(app.id),
		"PushSeal.swift": SWIFT_SEAL,
	};
}

function group(id: string): string {
	return `$(AppIdentifierPrefix)${id}`;
}

function extensionEntitlements(id: string) {
	return { "keychain-access-groups": [group(`${id}.push`)] };
}

// Everything the push key adds beside its plugin: the native code that opens a notification and answers from its buttons without a page.
export function pushPart(app: NativeApp, push: Push, host: string): ProjectPart {
	return {
		android: {
			broughtPermissions: ["android.permission.ACCESS_NETWORK_STATE", "android.permission.WAKE_LOCK", "com.google.android.c2dm.permission.RECEIVE"],
			classes: { needed: [`${app.id}.PushService`, `${app.id}.PushAnswer`], removed: [PLUGIN_SERVICE] },
			code: {
				[NATIVE_PUSH]: javaPlugin(app.id),
				PushAnswer: javaAnswer(app.id, host),
				PushKey: javaKey(app.id),
				PushMessage: javaMessage(app.id),
				PushNotices: javaNotices(app, push),
				PushSeal: javaSeal(app.id),
				PushService: javaService(app.id),
			},
			components: PUSH_COMPONENTS,
			gradle: PUSH_GRADLE,
			pagePlugins: [NATIVE_PUSH],
			permissions: ["android.permission.POST_NOTIFICATIONS"],
			resources: { "drawable/push_mark.xml": PUSH_ICON },
			supplied: (root) =>
				Effect.map(googleServices(root, app), ({ appId, content }) => ({
					files: { "app/google-services.json": content },
					strings: { "google_app_id": appId },
				})),
		},
		capacitor: () => ({ PushNotifications: { presentationOptions: ["banner", "list", "sound"] } }),
		ios: {
			edits: {
				"App/App.xcodeproj/project.pbxproj": xcodeEdits(app.id),
				"App/App/AppDelegate.swift": [{ anchor: DELEGATE, count: 1, replacement: "        PushCenter.shared.start()\n" }],
			},
			entitlements: {
				"aps-environment": "$(APS_ENVIRONMENT)",
				"keychain-access-groups": [group(app.id), group(`${app.id}.push`)],
			},
			extension: { entitlements: extensionEntitlements(app.id), id: extensionId(app.id), name: EXTENSION, point: SERVICE_POINT },
			files: {
				"App/App/PushNotifications.swift": [
					"import Capacitor\nimport UIKit\nimport UserNotifications\n",
					swiftCenter(app, push),
					swiftAnswer(host),
					swiftPlugin(),
				].join("\n"),
				...Object.fromEntries(Object.entries(extensionFiles(app)).map(([file, text]) => [`App/${EXTENSION}/${file}`, text])),
			},
			pagePlugins: [NATIVE_PUSH],
		},
	};
}
