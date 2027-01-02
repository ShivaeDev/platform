import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { NATIVE_PUSH } from "#nativePush.ts";
import type { Push } from "#Push.ts";
import { keychainGroup } from "#projects/keychainGroup.ts";
import type { ProjectPart } from "#projects/Part.ts";
import { googleServices } from "#projects/push/googleServices.ts";
import { javaAnswer } from "#projects/push/java/answer.ts";
import { javaChannels } from "#projects/push/java/channels.ts";
import { PLUGIN_SERVICE, PUSH_COMPONENTS, PUSH_GRADLE, PUSH_ICON } from "#projects/push/java/gradle.ts";
import { javaKey } from "#projects/push/java/key.ts";
import { javaLooks } from "#projects/push/java/looks.ts";
import { javaMessage } from "#projects/push/java/message.ts";
import { javaNotices } from "#projects/push/java/notices.ts";
import { javaPicture } from "#projects/push/java/picture.ts";
import { javaPlugin } from "#projects/push/java/plugin.ts";
import { javaRoute } from "#projects/push/java/route.ts";
import { javaSeal } from "#projects/push/java/seal.ts";
import { javaService } from "#projects/push/java/service.ts";
import { javaStanding } from "#projects/push/java/standing.ts";
import { SWIFT_ANSWER } from "#projects/push/swift/answer.ts";
import { swiftCenter } from "#projects/push/swift/center.ts";
import { swiftHost } from "#projects/push/swift/host.ts";
import { swiftKey } from "#projects/push/swift/key.ts";
import { swiftPlugin } from "#projects/push/swift/plugin.ts";
import { SWIFT_SEAL } from "#projects/push/swift/seal.ts";
import { swiftService } from "#projects/push/swift/service.ts";
import { swiftStanding } from "#projects/push/swift/standing.ts";
import { STANDING_VIEWS } from "#projects/push/swift/standingViews.ts";
import { standingWidgets } from "#projects/push/swift/standingWidgets.ts";
import { xcodeEdits } from "#projects/push/xcodeEdits.ts";

const LAUNCHED = "        return true\n";

const CODE = "Push/Code";

const STANDING_CODE = "Standing/Code";

const STANDING_IMPORTS = "import ActivityKit\nimport AppIntents\n";

const KEYCHAIN = "keychain-access-groups";

// Everything the push key adds beside its plugin: the native code that opens a notification and answers from its buttons without a page.
export function pushPart(app: NativeApp, push: Push, host: string): ProjectPart {
	const own = `${app.id}.push`;
	return {
		android: {
			broughtPermissions: ["android.permission.ACCESS_NETWORK_STATE", "android.permission.WAKE_LOCK", "com.google.android.c2dm.permission.RECEIVE"],
			classes: { needed: [`${app.id}.PushService`, `${app.id}.PushAnswer`], removed: [PLUGIN_SERVICE] },
			code: {
				[NATIVE_PUSH]: javaPlugin(app.id),
				PushAnswer: javaAnswer(app.id, host),
				PushChannels: javaChannels(app.id, push),
				PushKey: javaKey(app.id),
				PushLooks: javaLooks(app.id, push),
				PushMessage: javaMessage(app.id),
				PushNotices: javaNotices(app.id),
				PushPicture: javaPicture(app.id, host),
				PushRoute: javaRoute(app),
				PushSeal: javaSeal(app.id),
				PushService: javaService(app.id),
				PushStanding: javaStanding(app.id),
			},
			components: PUSH_COMPONENTS,
			gradle: PUSH_GRADLE,
			pagePlugins: [NATIVE_PUSH],
			permissions: ["android.permission.POST_NOTIFICATIONS", "android.permission.POST_PROMOTED_NOTIFICATIONS"],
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
				"App/App.xcodeproj/project.pbxproj": xcodeEdits(push),
				"App/App/AppDelegate.swift": [{ anchor: LAUNCHED, count: 1, replacement: `        PushCenter.shared.start()\n${LAUNCHED}` }],
			},
			entitlements: {
				"aps-environment": "$(APS_ENVIRONMENT)",
				"com.apple.developer.usernotifications.time-sensitive": true,
				[KEYCHAIN]: [keychainGroup(app.id), keychainGroup(own)],
			},
			extensions: [
				{
					code: CODE,
					entitlements: { [KEYCHAIN]: [keychainGroup(own)] },
					id: own,
					name: "Push",
					point: "com.apple.usernotifications.service",
					principal: "NotificationService",
				},
				{
					code: STANDING_CODE,
					entitlements: { [KEYCHAIN]: [keychainGroup(own)] },
					id: `${app.id}.standing`,
					name: "Standing",
					point: "com.apple.widgetkit-extension",
				},
			],
			files: {
				"App/App/PushKey.swift": swiftKey(app.id),
				"App/App/PushNotifications.swift": [
					`${STANDING_IMPORTS}import Capacitor\nimport UIKit\nimport UserNotifications\n`,
					swiftCenter(),
					SWIFT_ANSWER,
					swiftHost(app, host),
					swiftStanding(),
					swiftPlugin(),
				].join("\n"),
				[`App/${CODE}/NotificationService.swift`]: swiftService(host),
				[`App/${CODE}/PushKey.swift`]: swiftKey(app.id),
				[`App/${CODE}/PushSeal.swift`]: SWIFT_SEAL,
				[`App/${STANDING_CODE}/PushKey.swift`]: swiftKey(app.id),
				[`App/${STANDING_CODE}/PushSeal.swift`]: SWIFT_SEAL,
				[`App/${STANDING_CODE}/StandingNotice.swift`]: [STANDING_IMPORTS, swiftHost(app, host), swiftStanding()].join("\n"),
				[`App/${STANDING_CODE}/StandingViews.swift`]: STANDING_VIEWS,
				[`App/${STANDING_CODE}/StandingWidgets.swift`]: standingWidgets(push),
			},
			info: { "NSSupportsLiveActivities": true },
			pagePlugins: [NATIVE_PUSH],
		},
	};
}
