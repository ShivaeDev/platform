import { Effect } from "effect";
import { attributes, textOf } from "#test/projectText.ts";

function androidHosts(rules: string): readonly string[] {
	const permitted = rules.split("<domain-config").filter((each) => each.includes('cleartextTrafficPermitted="true"'));
	const everyHost = !/<base-config cleartextTrafficPermitted="false" \/>/u.test(rules) || /<base-config[^>]*"true"/u.test(rules);
	return [
		...(everyHost ? ["any"] : []),
		...permitted.flatMap((each) => attributes(each, /<domain includeSubdomains="false">(?<value>[^<]+)</gu)),
		...permitted.flatMap((each) => attributes(each, /<domain(?! includeSubdomains="false")[^>]*>(?<value>[^<]+)</gu)).map((host) => `*.${host}`),
	];
}

function iosHosts(info: string): readonly string[] {
	const [security = ""] = attributes(info, /<key>NSAppTransportSecurity<\/key>(?<value>[\s\S]*?<\/dict>\s*<\/dict>\s*<\/dict>)/gu);
	const named = attributes(security, /<key>(?<value>[^<]+)<\/key>\s*<dict>/gu).filter((name) => name !== "NSExceptionDomains");
	return [
		...attributes(security, /<key>(?<value>NSAllows\w+)<\/key>/gu),
		...(security.includes("NSIncludesSubdomains") ? ["subdomains"] : []),
		...named,
	];
}

// Which hosts a build may reach without encryption, where the project says so.
export const unencryptedHosts = Effect.fn("NativeStory.unencryptedHosts")(function* (root: string) {
	const released = (yield* textOf(root, "android/app/src/main/AndroidManifest.xml")) ?? "";
	const debugged = (yield* textOf(root, "android/app/src/debug/AndroidManifest.xml")) ?? "";
	const [rulesFile = ""] = attributes(debugged, /android:networkSecurityConfig="@(?<value>[^"]+)"/gu);
	const rules = (yield* textOf(root, `android/app/src/debug/res/${rulesFile}.xml`)) ?? "";
	const info = (yield* textOf(root, "ios/App/App/Info.plist")) ?? "";
	return {
		"Android debug": rulesFile === "" ? [] : androidHosts(rules),
		"Android release": released.includes('android:usesCleartextTraffic="false"') && !released.includes("networkSecurityConfig") ? [] : ["any"],
		"iOS": iosHosts(info),
		"iOS widgets": iosHosts((yield* textOf(root, "ios/App/Widgets/Info.plist")) ?? ""),
	};
});
