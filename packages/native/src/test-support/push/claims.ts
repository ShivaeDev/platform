import { Effect } from "effect";
import { attributes, plistEntries, textOf } from "#test/projectText.ts";

// What both generated projects say of notifications, as each phone's system reads it.
export const pushClaims = Effect.fn("NativeStory.pushClaims")(function* (root: string, id: string) {
	const code = `android/app/src/main/java/${id.replaceAll(".", "/")}`;
	const channels = (yield* textOf(root, `${code}/PushChannels.java`)) ?? "";
	const notices = (yield* textOf(root, `${code}/PushNotices.java`)) ?? "";
	const answer = (yield* textOf(root, `${code}/PushAnswer.java`)) ?? "";
	const deviceKey = (yield* textOf(root, "ios/App/Push/Code/PushKey.swift")) ?? "";
	const center = (yield* textOf(root, "ios/App/App/PushNotifications.swift")) ?? "";
	const project = (yield* textOf(root, "ios/App/App.xcodeproj/project.pbxproj")) ?? "";
	const extension = plistEntries((yield* textOf(root, "ios/App/Push/Info.plist")) ?? "");
	const service = (yield* textOf(root, "ios/App/Push/Code/NotificationService.swift")) ?? "";
	const standingNotice = (yield* textOf(root, "ios/App/Standing/Code/StandingNotice.swift")) ?? "";
	const standingWidgets = (yield* textOf(root, "ios/App/Standing/Code/StandingWidgets.swift")) ?? "";
	const appInfo = (yield* textOf(root, "ios/App/App/Info.plist")) ?? "";
	return {
		android: {
			answersAt: attributes(answer, /new URL\("(?<value>[^"]+)"\)/gu),
			buttons: attributes(notices, /addButton\(context, notice, message, (?<value>.+)\);/gu),
			channel: attributes(channels, /NotificationChannel\("push", (?<value>.+), Not/gu),
			replaces: attributes(notices, /draw\(context, (?<value>[^,]+), whole\(context, message\)\);/gu),
			settings: yield* textOf(root, "android/app/google-services.json"),
			sounds: attributes(channels, /case "(?<value>\w+)":/gu),
		},
		ios: {
			answersAt: attributes(center, /URL\(string: "(?<value>http[^"]+)"\)/gu),
			buttons: attributes(center, /UNNotificationAction\(identifier: (?<value>.+)\)/gu),
			environments: attributes(project, /APS_ENVIRONMENT = (?<value>\w+);/gu),
			extensionGroups: plistEntries((yield* textOf(root, "ios/App/Push/Push.entitlements")) ?? "")["keychain-access-groups"],
			extensionVersion: [extension.CFBundleShortVersionString, extension.CFBundleVersion],
			groups: attributes(service, /threadIdentifier = (?<value>[\w.]+)/gu),
			keyReadable: [...new Set(attributes(deviceKey, /kSecAttrAccessible: (?<value>\w+)/gu))],
			replies: attributes(center, /UNTextInputNotificationAction\(identifier: (?<value>.+)\)/gu),
			sounds: attributes(project, /\/\* (?<value>\w+\.wav) in Resources \*\/,/gu),
			standing: {
				allowed: appInfo.includes("<key>NSSupportsLiveActivities</key>\n\t<true/>"),
				answersAt: attributes(standingNotice, /URL\(string: "(?<value>http[^"]+)"\)/gu),
				buttons: attributes(standingWidgets, /StandingButton\(id: (?<value>.+?)\)/gu),
			},
		},
	};
});
