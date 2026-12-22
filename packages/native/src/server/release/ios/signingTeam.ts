import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting } from "#server/release/setting.ts";

// The team that signs the app, which has to own a distribution certificate in this Mac's Keychain.
export const signingTeam = Effect.fn("Native.signingTeam")(function* (app: NativeApp) {
	const team =
		app.association?.appleTeam
		?? (yield* requiredSetting("APPLE_TEAM_ID", "your ten-character team id from developer.apple.com/account > Membership details"));
	const { stdout } = yield* buildTool("Reading the Keychain's certificates", "security", ["find-identity", "-v", "-p", "codesigning"]).pipe(
		Effect.catchTag("ReleaseFailed", ({ message }) => refuse(`Release an iOS app from a Mac. ${message}`)),
	);
	if (!stdout.split("\n").some((line) => /"(?:Apple|iPhone) Distribution: /u.test(line) && line.includes(`(${team})"`))) {
		return yield* refuse(
			`Create an Apple Distribution certificate in Xcode > Settings > Accounts > Manage Certificates, or import its .p12; the Keychain has none for team ${team}`,
		);
	}
	return team;
});
