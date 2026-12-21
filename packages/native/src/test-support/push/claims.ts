import { Effect } from "effect";
import { attributes, plistEntries, textOf } from "#test/projectText.ts";

// What both generated projects say of notifications, as each phone's system reads it.
export const pushClaims = Effect.fn("NativeStory.pushClaims")(function* (root: string, id: string) {
	const code = `android/app/src/main/java/${id.replaceAll(".", "/")}`;
	const notices = (yield* textOf(root, `${code}/PushNotices.java`)) ?? "";
	const answer = (yield* textOf(root, `${code}/PushAnswer.java`)) ?? "";
	const message = (yield* textOf(root, `${code}/PushMessage.java`)) ?? "";
	const deviceKey = (yield* textOf(root, "ios/App/Push/PushKey.swift")) ?? "";
	const center = (yield* textOf(root, "ios/App/App/PushNotifications.swift")) ?? "";
	const project = (yield* textOf(root, "ios/App/App.xcodeproj/project.pbxproj")) ?? "";
	const extension = plistEntries((yield* textOf(root, "ios/App/Push/Info.plist")) ?? "");
	return {
		android: {
			answersAt: attributes(answer, /new URL\("(?<value>[^"]+)"\)/gu),
			buttons: attributes(notices, /addButton\(context, notice, message, (?<value>.+)\);/gu),
			channel: attributes(notices, /NotificationChannel\(CHANNEL, (?<value>.+), NotificationManager/gu),
			replaces: attributes(message, /tag = message\.optString\((?<value>[^)]+)\)/gu),
			settings: yield* textOf(root, "android/app/google-services.json"),
		},
		ios: {
			answersAt: attributes(center, /URL\(string: "(?<value>http[^"]+)"\)/gu),
			buttons: attributes(center, /UNNotificationAction\(identifier: (?<value>.+)\)/gu),
			environments: attributes(project, /APS_ENVIRONMENT = (?<value>\w+);/gu),
			extensionGroups: plistEntries((yield* textOf(root, "ios/App/Push/Push.entitlements")) ?? "")["keychain-access-groups"],
			extensionVersion: [extension.CFBundleShortVersionString, extension.CFBundleVersion],
			keyReadable: [...new Set(attributes(deviceKey, /kSecAttrAccessible: (?<value>\w+)/gu))],
		},
	};
});
